"use client";

import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { BoardMember, BoardTask, ColumnState } from "@/lib/board-types";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/task-status";

function memberStorageKey(projectId: string) {
  return `board:member:${projectId}`;
}

function reorder<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [removed] = next.splice(from, 1);
  next.splice(to, 0, removed);
  return next;
}

type ProjectBoardProps = { projectId: string };

export function ProjectBoard({ projectId }: ProjectBoardProps) {
  const [projectName, setProjectName] = useState("");
  const [members, setMembers] = useState<BoardMember[]>([]);
  const [tasksById, setTasksById] = useState<Record<string, BoardTask>>({});
  const [columns, setColumns] = useState<ColumnState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [joinName, setJoinName] = useState("");
  const [joining, setJoining] = useState(false);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [taskModal, setTaskModal] = useState<
    | { mode: "create"; status: TaskStatus }
    | { mode: "edit"; task: BoardTask }
    | null
  >(null);

  const loadBoard = useCallback(async () => {
    setError(null);
    const res = await fetch(`/api/projects/${projectId}`);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(typeof j.error === "string" ? j.error : "読み込みに失敗しました");
      setLoading(false);
      return;
    }
    const data = await res.json();
    setProjectName(data.project.name);
    setMembers(data.members);
    const byId: Record<string, BoardTask> = {};
    for (const t of data.tasks as BoardTask[]) {
      byId[t.id] = t;
    }
    setTasksById(byId);
    setColumns({
      TODO: data.columns.TODO,
      DOING: data.columns.DOING,
      DONE: data.columns.DONE,
    });
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    const stored = localStorage.getItem(memberStorageKey(projectId));
    if (stored) setMemberId(stored);
  }, [projectId]);

  const persistReorder = async (nextColumns: ColumnState) => {
    const res = await fetch(`/api/projects/${projectId}/reorder`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ columns: nextColumns }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(
        typeof j.error === "string" ? j.error : "並び替えの保存に失敗しました",
      );
    }
  };

  const onDragEnd = async (result: DropResult) => {
    if (!columns) return;
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const fromCol = source.droppableId as TaskStatus;
    const toCol = destination.droppableId as TaskStatus;

    let nextColumns: ColumnState;

    if (fromCol === toCol) {
      const list = reorder(columns[fromCol], source.index, destination.index);
      nextColumns = { ...columns, [fromCol]: list };
    } else {
      const start = [...columns[fromCol]];
      const finish = [...columns[toCol]];
      const [moved] = start.splice(source.index, 1);
      finish.splice(destination.index, 0, moved);
      nextColumns = { ...columns, [fromCol]: start, [toCol]: finish };
    }

    setColumns(nextColumns);
    setTasksById((prev) => {
      const t = prev[draggableId];
      if (!t) return prev;
      return {
        ...prev,
        [draggableId]: { ...t, status: toCol },
      };
    });

    try {
      await persistReorder(nextColumns);
    } catch (e) {
      setError(e instanceof Error ? e.message : "並び替えに失敗しました");
      await loadBoard();
    }
  };

  const submitJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = joinName.trim();
    if (!name) return;
    setJoining(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "参加に失敗しました");
      localStorage.setItem(memberStorageKey(projectId), j.member.id);
      setMemberId(j.member.id);
      setJoinName("");
      await loadBoard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "参加に失敗しました");
    } finally {
      setJoining(false);
    }
  };

  const createInvite = async () => {
    setInviteBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/invites`, {
        method: "POST",
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "招待の作成に失敗しました");
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      setInviteUrl(`${origin}${j.invitePath}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "招待の作成に失敗しました");
    } finally {
      setInviteBusy(false);
    }
  };

  const columnList = useMemo(
    () =>
      TASK_STATUSES.map((status) => ({
        status,
        label: TASK_STATUS_LABELS[status],
        ids: columns?.[status] ?? [],
      })),
    [columns],
  );

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-zinc-500">
        読み込み中…
      </div>
    );
  }

  if (error && !projectName) {
    return (
      <div className="mx-auto max-w-md flex-1 px-4 py-16 text-center">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <Link
          href="/"
          className="mt-6 inline-block text-sm text-sky-600 underline dark:text-sky-400"
        >
          トップへ戻る
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              ← トップ
            </Link>
            <h1 className="text-lg font-semibold tracking-tight">
              {projectName}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={createInvite}
              disabled={inviteBusy}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 shadow-sm hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              {inviteBusy ? "作成中…" : "招待リンクを発行"}
            </button>
          </div>
        </div>
        {inviteUrl && (
          <div className="mx-auto mt-3 max-w-7xl rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
            <p className="font-medium text-emerald-900 dark:text-emerald-200">
              このURLをメンバーに共有してください
            </p>
            <div className="mt-1 flex gap-2">
              <input
                readOnly
                className="min-w-0 flex-1 rounded border border-emerald-200 bg-white px-2 py-1 font-mono text-xs dark:border-emerald-800 dark:bg-zinc-900"
                value={inviteUrl}
                onFocus={(e) => e.target.select()}
              />
              <button
                type="button"
                className="shrink-0 rounded bg-emerald-700 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                onClick={() => {
                  void navigator.clipboard.writeText(inviteUrl);
                }}
              >
                コピー
              </button>
              <button
                type="button"
                className="text-xs text-emerald-800 underline dark:text-emerald-300"
                onClick={() => setInviteUrl(null)}
              >
                閉じる
              </button>
            </div>
          </div>
        )}
      </header>

      {!memberId && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-4 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="mx-auto max-w-md">
            <p className="text-sm font-medium text-amber-950 dark:text-amber-100">
              ボードに参加するには表示名を登録してください（担当者として選ばれます）
            </p>
            <form onSubmit={submitJoin} className="mt-2 flex gap-2">
              <input
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                placeholder="山田 太郎"
                className="min-w-0 flex-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm dark:border-amber-800 dark:bg-zinc-900"
                maxLength={80}
              />
              <button
                type="submit"
                disabled={joining}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {joining ? "…" : "参加"}
              </button>
            </form>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 px-4 py-2 text-center text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
          <button
            type="button"
            className="ml-2 underline"
            onClick={() => setError(null)}
          >
            閉じる
          </button>
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-4 overflow-x-auto p-4">
          {columnList.map((col) => (
            <div
              key={col.status}
              className="flex w-72 shrink-0 flex-col rounded-xl border border-zinc-200 bg-zinc-100/80 dark:border-zinc-800 dark:bg-zinc-900/50"
            >
              <div className="flex items-center justify-between border-b border-zinc-200/80 px-3 py-2 dark:border-zinc-700">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                    {col.label}
                    <span className="ml-2 font-normal text-zinc-500">
                      {col.ids.length}
                    </span>
                  </h2>
                  <p className="mt-0.5 text-[10px] leading-tight text-zinc-400">
                    カードをドラッグして他の列へ移動
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTaskModal({ mode: "create", status: col.status })
                  }
                  className="shrink-0 rounded-md bg-white px-2 py-1 text-xs font-medium text-zinc-700 shadow-sm ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-600"
                >
                  ＋ 追加
                </button>
              </div>
              <Droppable droppableId={col.status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`min-h-[120px] flex-1 space-y-2 p-2 ${
                      snapshot.isDraggingOver
                        ? "bg-sky-100/50 dark:bg-sky-950/30"
                        : ""
                    }`}
                  >
                    {col.ids.map((id, index) => {
                      const task = tasksById[id];
                      if (!task) return null;
                      return (
                        <Draggable key={id} draggableId={id} index={index}>
                          {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              className={`rounded-lg border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-950 ${
                                dragSnapshot.isDragging
                                  ? "shadow-lg ring-2 ring-sky-400"
                                  : ""
                              } cursor-grab touch-manipulation active:cursor-grabbing`}
                            >
                              <div className="flex gap-2">
                                <div className="min-w-0 flex-1 select-none">
                                  <p className="font-medium text-zinc-900 dark:text-zinc-50">
                                    {task.title}
                                  </p>
                                  {task.description ? (
                                    <p className="mt-1 line-clamp-2 text-xs text-zinc-500">
                                      {task.description}
                                    </p>
                                  ) : null}
                                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-zinc-500">
                                    {task.assignee ? (
                                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-violet-800 dark:bg-violet-950 dark:text-violet-200">
                                        {task.assignee.name}
                                      </span>
                                    ) : null}
                                    {task.dueDate ? (
                                      <span>
                                        期限{" "}
                                        {format(new Date(task.dueDate), "M/d", {
                                          locale: ja,
                                        })}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="shrink-0 self-start rounded-md px-2 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/50"
                                  onMouseDown={(e) => e.stopPropagation()}
                                  onTouchStart={(e) => e.stopPropagation()}
                                  onClick={() =>
                                    setTaskModal({ mode: "edit", task })
                                  }
                                >
                                  編集
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {taskModal && (
        <TaskFormModal
          projectId={projectId}
          members={members}
          modal={taskModal}
          onClose={() => setTaskModal(null)}
          onSaved={loadBoard}
        />
      )}
    </div>
  );
}

function TaskFormModal({
  projectId,
  members,
  modal,
  onClose,
  onSaved,
}: {
  projectId: string;
  members: BoardMember[];
  modal:
    | { mode: "create"; status: TaskStatus }
    | { mode: "edit"; task: BoardTask };
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const isCreate = modal.mode === "create";
  const initial = isCreate
    ? {
        title: "",
        description: "",
        status: modal.status,
        dueDate: "",
        assigneeId: "",
      }
    : {
        title: modal.task.title,
        description: modal.task.description,
        status: modal.task.status,
        dueDate: modal.task.dueDate
          ? modal.task.dueDate.slice(0, 10)
          : "",
        assigneeId: modal.task.assigneeId ?? "",
      };

  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [status, setStatus] = useState<TaskStatus>(initial.status);
  const [dueDate, setDueDate] = useState(initial.dueDate);
  const [assigneeId, setAssigneeId] = useState(initial.assigneeId);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isCreate) {
        const res = await fetch(`/api/projects/${projectId}/tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description,
            status,
            dueDate: dueDate || null,
            assigneeId: assigneeId || null,
          }),
        });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "作成に失敗しました");
      } else {
        const res = await fetch(
          `/api/tasks/${modal.task.id}?projectId=${encodeURIComponent(projectId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              description,
              status,
              dueDate: dueDate || null,
              assigneeId: assigneeId || null,
            }),
          },
        );
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "更新に失敗しました");
      }
      await onSaved();
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (isCreate) return;
    if (!confirm("このタスクを削除しますか？")) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/tasks/${modal.task.id}?projectId=${encodeURIComponent(projectId)}`,
        { method: "DELETE" },
      );
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "削除に失敗しました");
      await onSaved();
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "削除に失敗しました");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-700 dark:bg-zinc-950"
        role="dialog"
        aria-modal="true"
      >
        <h3 className="text-lg font-semibold">
          {isCreate ? "タスクを追加" : "タスクを編集"}
        </h3>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              タイトル
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              説明
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              状態
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              担当者
            </label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            >
              <option value="">未設定</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              期限
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-50"
            >
              {saving ? "保存中…" : "保存"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
            >
              キャンセル
            </button>
            {!isCreate && (
              <button
                type="button"
                onClick={() => void remove()}
                disabled={deleting}
                className="ml-auto rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                {deleting ? "削除中…" : "削除"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
