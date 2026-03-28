import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";
import { TASK_STATUSES } from "@/lib/task-status";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { projectId } = await params;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: { orderBy: { name: "asc" } },
      tasks: {
        orderBy: [{ status: "asc" }, { sortOrder: "asc" }],
        include: { assignee: true },
      },
    },
  });

  if (!project) return jsonError("プロジェクトが見つかりません", 404);

  const columns: Record<string, typeof project.tasks> = {};
  for (const s of TASK_STATUSES) columns[s] = [];
  for (const t of project.tasks) {
    if (columns[t.status]) columns[t.status].push(t);
  }

  return NextResponse.json({
    project: {
      id: project.id,
      name: project.name,
      createdAt: project.createdAt.toISOString(),
    },
    members: project.members.map((m) => ({
      id: m.id,
      name: m.name,
    })),
    tasks: project.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      status: t.status,
      sortOrder: t.sortOrder,
      dueDate: t.dueDate?.toISOString() ?? null,
      assigneeId: t.assigneeId,
      assignee: t.assignee ? { id: t.assignee.id, name: t.assignee.name } : null,
    })),
    columns: TASK_STATUSES.reduce(
      (acc, s) => {
        acc[s] = columns[s].map((t) => t.id);
        return acc;
      },
      {} as Record<string, string[]>,
    ),
  });
}
