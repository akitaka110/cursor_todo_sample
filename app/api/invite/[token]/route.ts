import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-json";

type Params = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { token } = await params;

  const invite = await prisma.invite.findUnique({
    where: { token },
    include: { project: true },
  });

  if (!invite) return jsonError("無効な招待リンクです", 404);

  return NextResponse.json({
    project: {
      id: invite.project.id,
      name: invite.project.name,
    },
  });
}
