"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { duplicateNote, updateNote, trashNote } from "@/lib/db/notes";
import { flushNote, withDraft } from "@/lib/db/drafts";
import { reportError } from "@/lib/store/workspace";
import { useAI } from "@/lib/ai/use-ai";
import { useNotes } from "@/lib/db/use-notes";
import { useAppStore } from "@/lib/store/app-store";
import { TreeItem } from "./TreeItem";
import { NoteRecord } from "@/lib/db/schema";

const pageSize = 60;

export function NoteTree() {
  const { notes } = useNotes();
  const [limit, setLimit] = useState(pageSize);
  const tail = useRef<HTMLDivElement>(null);
  const { runChat } = useAI();
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const setActiveNote = useAppStore((s) => s.setActiveNote);
  const activeTagFilter = useAppStore((s) => s.activeTagFilter);
  const aiMode = useAppStore((s) => s.aiMode);
  const appendMessage = useAppStore((s) => s.appendMessage);
  const setAIPanelOpen = useAppStore((s) => s.setAIPanelOpen);

  const { pinnedNotes, unpinnedNotes } = useMemo(() => {
    const list = activeTagFilter ? notes.filter((n) => n.tags.includes(activeTagFilter)) : notes;

    const pinnedNotes = list.filter((n) => n.pinned);
    const unpinnedNotes = list.filter((n) => !n.pinned);

    return { pinnedNotes, unpinnedNotes };
  }, [notes, activeTagFilter]);

  const hasMore = pinnedNotes.length + unpinnedNotes.length > limit;
  useEffect(() => {
    const target = tail.current;
    if (!target || !hasMore) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setLimit((n) => n + pageSize);
    }, { rootMargin: "300px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, limit, activeTagFilter]);

  if (notes.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-4 text-sm text-textSecondary">
        Your knowledge base is empty. Create your first note.
      </div>
    );
  }

  const renderNote = (note: NoteRecord) => (
    <TreeItem
      key={note.id}
      note={note}
      active={activeNoteId === note.id}
      onSelect={setActiveNote}
      onTogglePin={(value) => void updateNote(value.id, { pinned: !value.pinned }, "Toggle pinned").catch(() => reportError())}
      onTrash={(id) => {
        void flushNote(id).then(() => trashNote(id)).then(() => {
          if (useAppStore.getState().activeNoteId === id) setActiveNote(null);
        }).catch(() => reportError());
      }}
      onRename={(value) => {
        const next = window.prompt("Rename note", value.title)?.trim();
        if (!next || next === value.title) return;
        void flushNote(value.id).then(() =>
          updateNote(value.id, { title: next }, "Rename note")
        ).catch(() => reportError());
      }}
      onDuplicate={(value) => {
        void flushNote(value.id).then(() => duplicateNote(value.id))
          .then(setActiveNote).catch(() => reportError());
      }}
      onSendToAI={(record) => {
        const value = withDraft(record);
        const noteContent = `# ${value.title}\n\n${value.body || "(empty note)"}`;
        const payload = aiMode === "meetingMinutes" ? noteContent : `Please help me with this note.\n\n${noteContent}`;
        appendMessage("user", payload);
        setAIPanelOpen(true);
        void runChat([{ role: "user", content: payload }], aiMode).then((reply) => {
          if (reply.trim()) {
            appendMessage("assistant", reply);
          }
        });
      }}
    />
  );

  return (
    <div role="tree" aria-label="Notes" className="space-y-4">
      {pinnedNotes.length > 0 && (
        <div>
          <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-textSecondary">
            Pinned
          </div>
          <div className="space-y-1">{pinnedNotes.slice(0, limit).map(renderNote)}</div>
        </div>
      )}

      {unpinnedNotes.length > 0 && limit > pinnedNotes.length && (
        <div>
          <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-textSecondary">
            Notes
          </div>
          <div className="space-y-1">{unpinnedNotes.slice(0, limit - pinnedNotes.length).map(renderNote)}</div>
        </div>
      )}
      {hasMore && <div ref={tail} aria-hidden="true" />}
    </div>
  );
}
