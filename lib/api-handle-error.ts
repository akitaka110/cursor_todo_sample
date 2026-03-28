import { NextResponse } from "next/server";

/**
 * API 内の未処理例外を JSON に変換する（未捕捉だと Next が HTML を返し、クライアントの JSON 解析が失敗する）。
 */
export function apiHandleError(e: unknown, context: string) {
  console.error(`[api] ${context}`, e);
  const msg = e instanceof Error ? e.message : String(e);
  if (
    msg.includes("NODE_MODULE_VERSION") ||
    msg.includes("better_sqlite3") ||
    msg.includes("better-sqlite3")
  ) {
    return NextResponse.json(
      {
        error:
          "SQLite ドライバ（better-sqlite3）が現在の Node.js と一致していません。プロジェクト直下で `npm rebuild better-sqlite3` を実行し、開発サーバーを再起動してください。",
      },
      { status: 500 },
    );
  }
  return NextResponse.json(
    { error: "サーバーエラーが発生しました" },
    { status: 500 },
  );
}
