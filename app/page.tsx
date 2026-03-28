"use client";

import { format } from "date-fns";
import { ja } from "date-fns/locale";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type ProjectSummary = {
  id: string;
  name: string;
  createdAt: string;
  taskCount: number;
  memberCount: number;
};

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [openId, setOpenId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setListError(null);
    setListLoading(true);
    try {
      const res = await fetch("/api/projects");
      const text = await res.text();
      let j: { error?: string; projects?: ProjectSummary[] };
      try {
        j = JSON.parse(text) as typeof j;
      } catch {
        throw new Error("一覧の取得に失敗しました（サーバー応答が不正です）");
      }
      if (!res.ok) throw new Error(j.error || "一覧の取得に失敗しました");
      setProjects(j.projects ?? []);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "一覧の取得に失敗しました");
      setProjects([]);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: n }),
      });
      const text = await res.text();
      let j: { error?: string; project?: { id: string } };
      try {
        j = JSON.parse(text) as typeof j;
      } catch {
        throw new Error(
          "サーバーが JSON 以外（多くの場合はエラー用 HTML）を返しました。ターミナルに Prisma / better-sqlite3 のエラーが出ていないか確認し、必要なら `npm rebuild better-sqlite3` を実行してください。",
        );
      }
      if (!res.ok) throw new Error(j.error || "作成に失敗しました");
      if (!j.project?.id) throw new Error("作成レスポンスが不正です");
      void loadProjects();
      router.push(`/p/${j.project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "作成に失敗しました");
    } finally {
      setCreating(false);
    }
  };

  const openById = (e: React.FormEvent) => {
    e.preventDefault();
    const id = openId.trim();
    if (!id) return;
    router.push(`/p/${id}`);
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-1 flex-col px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        共有タスクボード
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        To Do / Doing / Done の列でタスクを管理し、ドラッグで移動できます。招待リンクでメンバーを追加し、担当者と期限を設定できます。
      </p>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            保存されているプロジェクト
          </h2>
          <button
            type="button"
            onClick={() => void loadProjects()}
            disabled={listLoading}
            className="text-xs font-medium text-sky-600 hover:underline disabled:opacity-50 dark:text-sky-400"
          >
            {listLoading ? "読み込み中…" : "再読み込み"}
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          データベースに保存されているプロジェクトです。名前をクリックしてボードを開けます。
        </p>

        {listError && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {listError}
          </p>
        )}

        {listLoading && !listError ? (
          <p className="mt-4 text-sm text-zinc-500">一覧を読み込み中…</p>
        ) : null}

        {!listLoading && !listError && projects.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/50">
            まだプロジェクトがありません。下のフォームから新規作成してください。
          </p>
        ) : null}

        {!listLoading && projects.length > 0 ? (
          <ul className="mt-4 space-y-2">
            {projects.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/p/${p.id}`}
                  className="flex flex-col gap-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm transition hover:border-sky-300 hover:bg-sky-50/50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:border-sky-700 dark:hover:bg-sky-950/20 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-zinc-900 dark:text-zinc-50">
                      {p.name}
                    </span>
                    <p className="mt-0.5 truncate font-mono text-xs text-zinc-400">
                      {p.id}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                    <span>
                      作成{" "}
                      {format(new Date(p.createdAt), "yyyy/M/d HH:mm", {
                        locale: ja,
                      })}
                    </span>
                    <span>タスク {p.taskCount}</span>
                    <span>メンバー {p.memberCount}</span>
                    <span className="font-medium text-sky-600 dark:text-sky-400">
                      開く →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="mt-10 border-t border-zinc-200 pt-10 dark:border-zinc-800">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          新しいプロジェクト
        </h2>
        <form onSubmit={create} className="mt-2 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="プロジェクト名"
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            maxLength={120}
          />
          <button
            type="submit"
            disabled={creating}
            className="shrink-0 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {creating ? "作成中…" : "作成"}
          </button>
        </form>
      </section>

      <section className="mt-8 border-t border-zinc-200 pt-8 dark:border-zinc-800">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          プロジェクト ID で開く
        </h2>
        <p className="mt-1 text-xs text-zinc-500">
          一覧に出ていない場合や URL だけ知っているときは、ID を直接入力してください
        </p>
        <form onSubmit={openById} className="mt-2 flex gap-2">
          <input
            value={openId}
            onChange={(e) => setOpenId(e.target.value)}
            placeholder="プロジェクト ID（cuid）"
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm dark:border-zinc-600 dark:bg-zinc-900"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-600"
          >
            開く
          </button>
        </form>
      </section>

      {error && (
        <p className="mt-6 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <p className="mt-12 text-center text-xs text-zinc-500">
        ログインは不要です。リンクを知っている人がボードを編集できます。
      </p>
    </div>
  );
}
