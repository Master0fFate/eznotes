"use client";

import { useEffect, useRef, useState } from "react";
import { Pin, Trash2, MoreHorizontal, Pencil, Copy, Sparkles, PinOff } from "lucide-react";
import { NoteRecord } from "@/lib/db/schema";

interface TreeItemProps {
  note: NoteRecord;
  active: boolean;
  onSelect: (id: string) => void;
  onTogglePin: (note: NoteRecord) => void;
  onTrash: (id: string) => void;
  onRename: (note: NoteRecord) => void;
  onDuplicate: (note: NoteRecord) => void;
  onSendToAI: (note: NoteRecord) => void;
}

export function TreeItem({ note, active, onSelect, onTogglePin, onTrash, onRename, onDuplicate, onSendToAI }: TreeItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", onDocClick);
    }
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  return (
    <div
      role="treeitem"
      aria-selected={active}
      className={`group flex items-center justify-between rounded-xl px-2 py-1.5 text-[15px] font-medium transition-all duration-300 ${
        active ? "bg-accentSubtle shadow-sm text-textPrimary scale-[1.02]" : "hover:bg-bgTertiary/70 hover:scale-[1.01]"
      }`}
    >
      <button className="flex-1 truncate text-left" onClick={() => onSelect(note.id)}>
        {note.title || "Untitled note"}
      </button>
      <div className="ml-2 flex items-center gap-1 opacity-100 md:opacity-0 transition md:group-hover:opacity-100">
        <button
          className="flex h-6 w-6 items-center justify-center rounded-md text-textSecondary hover:bg-bgTertiary hover:text-textPrimary"
          onClick={(event) => {
            event.stopPropagation();
            onTogglePin(note);
          }}
          title={note.pinned ? "Unpin note" : "Pin note"}
          aria-label={note.pinned ? "Unpin note" : "Pin note"}
        >
          {note.pinned ? (
            <PinOff size={14} className="text-accent" />
          ) : (
            <Pin size={14} className="text-textSecondary" />
          )}
        </button>
        <button
          className="flex h-6 w-6 items-center justify-center rounded-md text-textSecondary hover:bg-bgTertiary hover:text-danger"
          onClick={(event) => {
            event.stopPropagation();
            onTrash(note.id);
          }}
          aria-label="Move to trash"
        >
          <Trash2 size={14} />
        </button>
        <div className="relative" ref={menuRef}>
          <button
            className="flex h-6 w-6 items-center justify-center rounded-md text-textSecondary hover:bg-bgTertiary hover:text-textPrimary"
            onClick={(event) => {
              event.stopPropagation();
              setMenuOpen((value) => !value);
            }}
            aria-label="More actions"
          >
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-6 z-20 w-40 rounded-lg border border-border bg-bgSecondary p-1 shadow-sm">
              <button
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-textPrimary hover:bg-bgTertiary"
                onClick={(event) => {
                  event.stopPropagation();
                  setMenuOpen(false);
                  onRename(note);
                }}
              >
                <Pencil size={12} /> Rename
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-textPrimary hover:bg-bgTertiary"
                onClick={(event) => {
                  event.stopPropagation();
                  setMenuOpen(false);
                  onDuplicate(note);
                }}
              >
                <Copy size={12} /> Duplicate
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-textPrimary hover:bg-bgTertiary"
                onClick={(event) => {
                  event.stopPropagation();
                  setMenuOpen(false);
                  onSendToAI(note);
                }}
              >
                <Sparkles size={12} /> Send to AI
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
