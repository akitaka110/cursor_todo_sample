import { NextResponse } from "next/server";

/**
 * API 内の未処理例外を JSON に変換する（未捕捉だと Next が HTML を返し、クライアントの JSON 解析が失敗する）。
 */
export function apiHandleError(e: unknown, context: string) {
  console.error(`[api] ${context}`, e);
  const msg = e instanceof Error ? e.message : String(e);
  if (
    msg.includes("ECONNREFUSED") ||
    msg.includes("connect ECONNREFUSED") ||
    msg.includes("database server")
  ) {
    return NextResponse.json(
      {
        error:
          "データベースに接続できません。DATABASE_URL が正しいか、PostgreSQL が起動しているか確認してください。",
      },
      { status: 500 },
    );
  }
  return NextResponse.json(
    { error: "サーバーエラーが発生しました" },
    { status: 500 },
  );
}
