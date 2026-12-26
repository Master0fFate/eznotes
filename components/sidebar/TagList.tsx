"use client";

import { useNotes } from "@/lib/db/use-notes";
import { useAppStore } from "@/lib/store/app-store";

export function TagList() {
  const { tags } = useNotes();
  const activeTag = useAppStore((s) => s.activeTagFilter);
  const setActiveTagFilter = useAppStore((s) => s.setActiveTagFilter);

  return (
    <div className="space-y-2">
      <div className="text-xs uppercase tracking-wide text-textSecondary">Tags</div>
      <div className="flex flex-wrap gap-2">
        {tags.length === 0 && <span className="text-xs text-textSecondary">No tags yet</span>}
        {tags.map((tag) => (
          <button
            key={tag.tag}
            className={`rounded-full px-2 py-1 text-xs ${activeTag === tag.tag ? "bg-accent text-white" : "bg-bgTertiary text-textSecondary"}`}
            onClick={() => setActiveTagFilter(activeTag === tag.tag ? null : tag.tag)}
          >
            #{tag.tag} ({tag.count})
          </button>
        ))}
      </div>
    </div>
  );
}
