"use client";

import { useState } from "react";
import { Trash2, RotateCcw, X, ChevronDown, ChevronRight } from "lucide-react";
import { updateNote, deleteNoteForever } from "@/lib/db/notes";
import { reportError } from "@/lib/store/workspace";
import { useNotes } from "@/lib/db/use-notes";
import { useAppStore } from "@/lib/store/app-store";

export function TrashView() {
  const { trashedNotes } = useNotes();
  const setActiveNote = useAppStore((s) => s.setActiveNote);
  const [isExpanded, setIsExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  if (trashedNotes.length === 0) {
    return null;
  }

  const handleRestore = async (noteId: string) => {
    try {
      await updateNote(noteId, { trashedAt: null });
      useAppStore.getState().setActiveTagFilter(null);
      setActiveNote(noteId);
    } catch { reportError(); }
  };

  const handleDeleteForever = async (noteId: string) => {
    if (confirmDelete === noteId) {
      try { await deleteNoteForever(noteId); } catch { reportError(); }
      setConfirmDelete(null);
    } else {
      setConfirmDelete(noteId);
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="mt-4 border-t border-border pt-3">
      <button
        className="flex items-center gap-2 w-full px-1 py-1 text-xs font-semibold uppercase tracking-wider text-textSecondary hover:text-textPrimary transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <Trash2 size={14} />
        Trash ({trashedNotes.length})
      </button>

      {isExpanded && (
        <div className="mt-2 space-y-1 max-h-60 overflow-y-auto">
          {trashedNotes.map((note) => (
            <div
              key={note.id}
              className="group flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-bgTertiary transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate text-textSecondary">
                  {note.title}
                </div>
                <div className="text-xs text-textSecondary opacity-70">
                  {formatDate(note.trashedAt ?? note.updatedAt)}
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  className="flex h-6 w-6 items-center justify-center rounded-md text-textSecondary hover:bg-accent/10 hover:text-accent"
                  onClick={() => handleRestore(note.id)}
                  title="Restore note"
                >
                  <RotateCcw size={12} />
                </button>
                <button
                  className={`flex h-6 w-6 items-center justify-center rounded-md ${
                    confirmDelete === note.id
                      ? "bg-danger/10 text-danger"
                      : "text-textSecondary hover:bg-danger/10 hover:text-danger"
                  }`}
                  onClick={() => handleDeleteForever(note.id)}
                  title={confirmDelete === note.id ? "Click again to confirm" : "Delete forever"}
                >
                  {confirmDelete === note.id ? <X size={12} /> : <Trash2 size={12} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
