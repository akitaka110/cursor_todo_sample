import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(_req: Request, { params }: Params) {
  const { projectId } = await params;

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return jsonError("プロジェクトが見つかりません", 404);

  const invite = await prisma.invite.create({
    data: { projectId },
  });

  return NextResponse.json({
    token: invite.token,
    invitePath: `/invite/${invite.token}`,
  });
}
