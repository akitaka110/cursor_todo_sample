import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { projectId } = await params;

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return jsonError("プロジェクトが見つかりません", 404);

  let body: { name?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return jsonError("表示名を入力してください", 400);

  const member = await prisma.member.create({
    data: { projectId, name },
  });

  return NextResponse.json({
    member: { id: member.id, name: member.name },
  });
}
