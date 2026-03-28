import { NextRequest, NextResponse } from "next/server";
import { apiHandleError } from "@/lib/api-handle-error";
import { jsonError } from "@/lib/api-json";
import { prisma } from "@/lib/prisma";

const LIST_LIMIT = 80;

export async function GET() {
  try {
    const rows = await prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      select: {
        id: true,
        name: true,
        createdAt: true,
        _count: { select: { tasks: true, members: true } },
      },
    });

    return NextResponse.json({
      projects: rows.map((p) => ({
        id: p.id,
        name: p.name,
        createdAt: p.createdAt.toISOString(),
        taskCount: p._count.tasks,
        memberCount: p._count.members,
      })),
    });
  } catch (e) {
    return apiHandleError(e, "GET /api/projects");
  }
}

export async function POST(req: NextRequest) {
  try {
    let body: { name?: string };
    try {
      body = await req.json();
    } catch {
      return jsonError("Invalid JSON", 400);
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) return jsonError("プロジェクト名を入力してください", 400);

    const project = await prisma.project.create({
      data: { name },
    });

    return NextResponse.json({ project });
  } catch (e) {
    return apiHandleError(e, "POST /api/projects");
  }
}
