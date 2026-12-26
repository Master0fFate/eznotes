"use client";

import { Hash } from "lucide-react";
import { useNotes } from "@/lib/db/use-notes";
import { useAppStore } from "@/lib/store/app-store";

export function TagList() {
  const { tags } = useNotes();
  const active = useAppStore((s) => s.activeTagFilter);
  const setTag = useAppStore((s) => s.setActiveTagFilter);
  if (!tags.length) return null;
  return (
    <section className="tags" aria-label="Tags">
      <div className="list-heading">Tags</div>
      {tags.map(({ tag, count }) => (
        <button key={tag} onClick={() => setTag(active === tag ? null : tag)} aria-pressed={active === tag}>
          <Hash size={14} /><span>{tag}</span><small>{count}</small>
        </button>
      ))}
    </section>
  );
}
