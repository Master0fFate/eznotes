"use client";

import { useMemo, useState } from "react";
import { Copy, MessageSquareText, Pencil, Pin, PinOff, Trash2, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useNotes } from "@/lib/db/use-notes";
import { duplicateNote, trashNote, updateNote } from "@/lib/db/notes";
import { flushNote, withDraft } from "@/lib/db/drafts";
import { useAppStore } from "@/lib/store/app-store";
import { reportError } from "@/lib/store/workspace";
import { TreeItem } from "./TreeItem";

export function NoteTree() {
  const { notes, byId, ready } = useNotes();
  const active = useAppStore((s) => s.activeNoteId);
  const tag = useAppStore((s) => s.activeTagFilter);
  const setTag = useAppStore((s) => s.setActiveTagFilter);
  const [limit, setLimit] = useState(60);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const selected = menuId ? byId.get(menuId) : undefined;
  const list = useMemo(() => {
    const visible = tag ? notes.filter((n) => n.tags.includes(tag)) : notes;
    return [...visible.filter((n) => n.pinned), ...visible.filter((n) => !n.pinned)];
  }, [notes, tag]);

  function close() {
    setMenuId(null);
    setRenaming(false);
  }

  async function act(action: "copy" | "rename" | "trash" | "pin" | "assistant", title?: string) {
    if (!selected) return;
    const { id, pinned } = selected;
    const app = useAppStore.getState();
    try {
      await flushNote(id);
      if (action === "copy") app.setActiveNote(await duplicateNote(id));
      if (action === "pin") await updateNote(id, { pinned: !pinned });
      if (action === "rename") await updateNote(id, { title: title?.trim() ?? "" });
      if (action === "assistant") {
        app.setActiveNote(id);
        app.setAIPanelOpen(true);
      }
      if (action === "trash") {
        await trashNote(id);
        if (active === id) app.setActiveNote(list.find((n) => n.id !== id)?.id ?? null);
      }
    } catch { reportError(); }
    close();
  }

  return (
    <>
      <div className="list-heading">
        {tag ? <button className="inline-action" onClick={() => setTag(null)}>#{tag} <X size={14} /></button> : "All notes"}
        <span>{list.length}</span>
      </div>
      {ready && !list.length && <p className="side-hint">{tag ? "No notes match this tag." : "Your notes will appear here."}</p>}
      <ul className="note-list">
        {list.slice(0, limit).map((note) => (
          <TreeItem key={note.id} note={note} active={active === note.id} onMenu={setMenuId} />
        ))}
      </ul>
      {list.length > limit && (
        <button className="text-btn" onClick={() => setLimit((n) => n + 60)}>Show more notes</button>
      )}
      {selected && (
        <Dialog label="Note actions" className="small-dialog" onClose={close}>
          <div className="dialog-heading">
            <h2>{renaming ? "Rename note" : withDraft(selected).title || "Untitled note"}</h2>
            <button className="icon-btn" aria-label="Close note actions" onClick={close}><X /></button>
          </div>
          {renaming ? (
            <form className="dialog-content stack" onSubmit={(event) => {
              event.preventDefault();
              void act("rename", String(new FormData(event.currentTarget).get("title")));
            }}>
              <input aria-label="New title" autoFocus defaultValue={withDraft(selected).title} name="title" />
              <button className="primary-btn">Save title</button>
            </form>
          ) : (
            <div className="menu-list">
              <button onClick={() => setRenaming(true)}><Pencil /> Rename</button>
              <button onClick={() => void act("pin")}>{selected.pinned ? <PinOff /> : <Pin />}{selected.pinned ? "Unpin" : "Pin to top"}</button>
              <button onClick={() => void act("copy")}><Copy /> Duplicate</button>
              <button onClick={() => void act("assistant")}><MessageSquareText /> Discuss with assistant</button>
              <button className="danger" onClick={() => void act("trash")}><Trash2 /> Move to trash</button>
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
