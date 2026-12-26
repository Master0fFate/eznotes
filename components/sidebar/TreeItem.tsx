"use client";

import { memo, useId } from "react";
import { Ellipsis, Pin } from "lucide-react";
import type { NoteRecord } from "@/lib/db/schema";
import { useAppStore } from "@/lib/store/app-store";

type Props = { note: NoteRecord; active: boolean; onMenu: (id: string) => void };

function TreeRow({ note, active, onMenu }: Props) {
  const snippetId = useId();
  const title = note.title || "Untitled note";
  const snippet = note.body.slice(0, 180).replace(/^[\s#>*_-]+/, "").replace(/\s+/g, " ").trim();
  return (
    <li className={"note-row" + (active ? " selected" : "")}>
      <button className="note-link" onClick={() => useAppStore.getState().setActiveNote(note.id)}
        aria-current={active ? "page" : undefined} aria-label={title} aria-describedby={snippetId}>
        <span className="note-name">
          {note.pinned && <Pin size={13} aria-label="Pinned" />}
          <span>{title}</span>
        </span>
      </button>
      <span className="note-snippet" id={snippetId}>{snippet || "Empty note"}</span>
      <button className="icon-btn note-menu" title="Note actions" aria-label={"Actions for " + title}
        aria-haspopup="dialog" onClick={() => onMenu(note.id)}><Ellipsis /></button>
    </li>
  );
}

// Dexie returns fresh record objects after a save. Only repaint rows whose
// displayed values changed, including restores with an older timestamp.
export const TreeItem = memo(TreeRow, (a, b) =>
  a.active === b.active && a.onMenu === b.onMenu && a.note.id === b.note.id &&
  a.note.pinned === b.note.pinned && a.note.title === b.note.title &&
  a.note.body.slice(0, 180) === b.note.body.slice(0, 180));
