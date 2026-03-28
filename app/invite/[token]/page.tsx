"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function memberStorageKey(projectId: string) {
  return `board:member:${projectId}`;
}

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const token = typeof params.token === "string" ? params.token : "";
  const [projectName, setProjectName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("招待トークンがありません");
      setLoading(false);
      return;
    }
    void (async () => {
      const res = await fetch(`/api/invite/${token}`);
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof j.error === "string" ? j.error : "読み込みに失敗しました");
        setLoading(false);
        return;
      }
      setProjectName(j.project.name);
      setLoading(false);
    })();
  }, [token]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || !token) return;
    setJoining(true);
    setError(null);
    try {
      const res = await fetch(`/api/invite/${token}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: n }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "参加に失敗しました");
      localStorage.setItem(memberStorageKey(j.projectId), j.member.id);
      router.push(`/p/${j.projectId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "参加に失敗しました");
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center text-zinc-500">
        読み込み中…
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <h1 className="text-xl font-semibold">プロジェクトへの招待</h1>
      {projectName && (
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          「<span className="font-medium text-zinc-900 dark:text-zinc-100">{projectName}</span>
          」に参加します
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}
      {projectName && (
        <form onSubmit={join} className="mt-6 space-y-3">
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            表示名
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="山田 太郎"
              maxLength={80}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
            />
          </label>
          <button
            type="submit"
            disabled={joining}
            className="w-full rounded-lg bg-sky-600 py-2.5 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {joining ? "参加中…" : "ボードを開く"}
          </button>
        </form>
      )}
      <Link
        href="/"
        className="mt-8 block text-center text-sm text-sky-600 underline dark:text-sky-400"
      >
        トップへ
      </Link>
    </div>
  );
}
