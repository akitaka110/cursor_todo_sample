import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";
import { isTaskStatus } from "@/lib/task-status";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { projectId } = await params;

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return jsonError("プロジェクトが見つかりません", 404);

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

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) return jsonError("タイトルを入力してください", 400);

  const status = body.status && isTaskStatus(body.status) ? body.status : "TODO";
  const description =
    typeof body.description === "string" ? body.description : "";

  let assigneeId: string | null = null;
  if (body.assigneeId) {
    const m = await prisma.member.findFirst({
      where: { id: body.assigneeId, projectId },
    });
    if (!m) return jsonError("担当者が見つかりません", 400);
    assigneeId = m.id;
  }

  let dueDate: Date | null = null;
  if (body.dueDate) {
    const d = new Date(body.dueDate);
    if (Number.isNaN(d.getTime())) return jsonError("期限の日付が不正です", 400);
    dueDate = d;
  }

  const maxOrder = await prisma.task.aggregate({
    where: { projectId, status },
    _max: { sortOrder: true },
  });
  const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

  const task = await prisma.task.create({
    data: {
      projectId,
      title,
      description,
      status,
      sortOrder,
      dueDate,
      assigneeId,
    },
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
