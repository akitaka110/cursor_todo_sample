import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";

type Params = { params: Promise<{ token: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { token } = await params;

  const invite = await prisma.invite.findUnique({
    where: { token },
    include: { project: true },
  });

  if (!invite) return jsonError("無効な招待リンクです", 404);

  let body: { name?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return jsonError("表示名を入力してください", 400);

  const member = await prisma.member.create({
    data: { projectId: invite.projectId, name },
  });

  return NextResponse.json({
    projectId: invite.projectId,
    member: { id: member.id, name: member.name },
  });
}
