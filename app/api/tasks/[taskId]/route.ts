import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";
import { isTaskStatus } from "@/lib/task-status";

type Params = { params: Promise<{ taskId: string }> };

async function getTaskProject(taskId: string, projectId: string | null) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { error: jsonError("タスクが見つかりません", 404) };
  if (projectId && task.projectId !== projectId) {
    return { error: jsonError("このプロジェクトのタスクではありません", 403) };
  }
  return { task };
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { taskId } = await params;
  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) return jsonError("クエリ projectId が必要です", 400);

  const got = await getTaskProject(taskId, projectId);
  if ("error" in got) return got.error;

  const existing = got.task;

  let body: {
    title?: string;
    description?: string;
    status?: string;
    dueDate?: string | null;
    assigneeId?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }

  const data: {
    title?: string;
    description?: string;
    status?: string;
    dueDate?: Date | null;
    assigneeId?: string | null;
  } = {};

  if (body.title !== undefined) {
    const t = typeof body.title === "string" ? body.title.trim() : "";
    if (!t) return jsonError("タイトルを入力してください", 400);
    data.title = t;
  }
  if (body.description !== undefined) {
    data.description =
      typeof body.description === "string" ? body.description : "";
  }
  if (body.status !== undefined) {
    if (!isTaskStatus(body.status)) return jsonError("状態が不正です", 400);
    data.status = body.status;
  }
  if (body.dueDate !== undefined) {
    if (body.dueDate === null || body.dueDate === "") {
      data.dueDate = null;
    } else {
      const d = new Date(body.dueDate);
      if (Number.isNaN(d.getTime())) return jsonError("期限の日付が不正です", 400);
      data.dueDate = d;
    }
  }
  if (body.assigneeId !== undefined) {
    if (body.assigneeId === null || body.assigneeId === "") {
      data.assigneeId = null;
    } else {
      const m = await prisma.member.findFirst({
        where: { id: body.assigneeId, projectId: existing.projectId },
      });
      if (!m) return jsonError("担当者が見つかりません", 400);
      data.assigneeId = m.id;
    }
  }

  if (Object.keys(data).length === 0) {
    return jsonError("更新内容がありません", 400);
  }

  let sortOrder: number | undefined;
  if (data.status !== undefined && data.status !== existing.status) {
    const maxOrder = await prisma.task.aggregate({
      where: { projectId: existing.projectId, status: data.status },
      _max: { sortOrder: true },
    });
    sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;
  }

  const task = await prisma.task.update({
    where: { id: taskId },
    data: { ...data, ...(sortOrder !== undefined ? { sortOrder } : {}) },
    include: { assignee: true },
  });

  return NextResponse.json({
    task: {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      sortOrder: task.sortOrder,
      dueDate: task.dueDate?.toISOString() ?? null,
      assigneeId: task.assigneeId,
      assignee: task.assignee
        ? { id: task.assignee.id, name: task.assignee.name }
        : null,
    },
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { taskId } = await params;
  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) return jsonError("クエリ projectId が必要です", 400);

  const got = await getTaskProject(taskId, projectId);
  if ("error" in got) return got.error;

  await prisma.task.delete({ where: { id: taskId } });
  return NextResponse.json({ ok: true });
}
