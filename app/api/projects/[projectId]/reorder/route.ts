import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";
import { TASK_STATUSES } from "@/lib/task-status";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { projectId } = await params;

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return jsonError("プロジェクトが見つかりません", 404);

  let body: { columns?: Record<string, string[]> };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }

  const cols = body.columns;
  if (!cols || typeof cols !== "object") {
    return jsonError("columns が必要です", 400);
  }

  for (const s of TASK_STATUSES) {
    if (!Array.isArray(cols[s])) {
      return jsonError(`columns.${s} はタスクIDの配列である必要があります`, 400);
    }
  }

  const allIds = TASK_STATUSES.flatMap((s) => cols[s]);
  const unique = new Set(allIds);
  if (unique.size !== allIds.length) {
    return jsonError("タスクIDが重複しています", 400);
  }

  const tasks = await prisma.task.findMany({
    where: { projectId },
    select: { id: true },
  });
  const validIds = new Set(tasks.map((t) => t.id));
  for (const id of allIds) {
    if (!validIds.has(id)) return jsonError(`不正なタスクID: ${id}`, 400);
  }
  if (allIds.length !== validIds.size) {
    return jsonError("すべてのタスクを列に含めてください", 400);
  }

  await prisma.$transaction(
    TASK_STATUSES.flatMap((status) =>
      (cols[status] ?? []).map((id, index) =>
        prisma.task.update({
          where: { id },
          data: { status, sortOrder: index },
        }),
      ),
    ),
  );

  return NextResponse.json({ ok: true });
}
