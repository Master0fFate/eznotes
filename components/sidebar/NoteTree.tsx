"use client";

import { useMemo } from "react";
import { useAI } from "@/lib/ai/use-ai";
import { useNotes } from "@/lib/db/use-notes";
import { useAppStore } from "@/lib/store/app-store";
import { TreeItem } from "./TreeItem";
import { NoteRecord } from "@/lib/db/schema";

export function NoteTree() {
  const { notes, duplicateNote, updateNote, trashNote } = useNotes();
  const { runChat } = useAI();
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const setActiveNote = useAppStore((s) => s.setActiveNote);
  const activeTagFilter = useAppStore((s) => s.activeTagFilter);
  const aiMode = useAppStore((s) => s.aiMode);
  const appendMessage = useAppStore((s) => s.appendMessage);
  const setAIPanelOpen = useAppStore((s) => s.setAIPanelOpen);

  const { pinnedNotes, unpinnedNotes } = useMemo(() => {
    const list = activeTagFilter ? notes.filter((n) => n.tags.includes(activeTagFilter)) : [...notes];

    // Sort by most recently modified
    list.sort((a, b) => b.updatedAt - a.updatedAt);

    const pinnedNotes = list.filter((n) => n.pinned);
    const unpinnedNotes = list.filter((n) => !n.pinned);

    return { pinnedNotes, unpinnedNotes };
  }, [notes, activeTagFilter]);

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
      onTogglePin={(value) => updateNote(value.id, { pinned: !value.pinned }, "Toggle pinned")}
      onTrash={trashNote}
      onRename={(value) => {
        const next = window.prompt("Rename note", value.title)?.trim();
        if (!next || next === value.title) return;
        void updateNote(value.id, { title: next }, "Rename note");
      }}
      onDuplicate={(value) => {
        void duplicateNote(value.id).then((newId) => {
          if (newId) setActiveNote(newId);
        });
      }}
      onSendToAI={(value) => {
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
    <div role="tree" className="space-y-4">
      {pinnedNotes.length > 0 && (
        <div>
          <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-textSecondary">
            Pinned
          </div>
          <div className="space-y-1">{pinnedNotes.map(renderNote)}</div>
        </div>
      )}

      {unpinnedNotes.length > 0 && (
        <div>
          <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-textSecondary">
            Notes
          </div>
          <div className="space-y-1">{unpinnedNotes.map(renderNote)}</div>
        </div>
      )}
    </div>
  );
}
