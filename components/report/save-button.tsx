"use client";

import { Bookmark, BookmarkCheck, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePost } from "@/lib/use-post";

/** How saving works on this page. Without it, competitors can't be saved. */
export type Saving = { reportId: string | null; savedLinks: string[]; locked: boolean };

const ACTION = "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline disabled:opacity-60";

export function SaveButton({ link, name, saving }: { link: string; name: string; saving: Saving }) {
  const router = useRouter();
  const [saved, setSaved] = useState(saving.savedLinks.includes(link));
  const { post, busy, error } = usePost("/api/saved", { reusable: true });

  if (saving.locked) {
    return (
      <Link href="/saved" className={ACTION} aria-label={`Save ${name}, part of Pro`}>
        <Lock aria-hidden className="size-4" />
        Save
      </Link>
    );
  }

  async function toggle() {
    const result = await post({ save: !saved, link, reportId: saving.reportId });
    if (!result.ok) return;
    setSaved(!saved);
    router.refresh();
  }

  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <>
      <button type="button" aria-pressed={saved} aria-label={`Save ${name}`} disabled={busy} onClick={toggle} className={ACTION}>
        <Icon aria-hidden className="size-4" />
        {busy ? "Saving" : saved ? "Saved" : "Save"}
      </button>
      {error && (
        <span role="alert" className="text-sm text-nogo">
          {error}
        </span>
      )}
    </>
  );
}
