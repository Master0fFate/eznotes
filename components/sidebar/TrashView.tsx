"use client";

import { useState } from "react";
import { RotateCcw, Trash2, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useNotes } from "@/lib/db/use-notes";
import { deleteNoteForever, updateNote } from "@/lib/db/notes";
import { useAppStore } from "@/lib/store/app-store";
import { reportError } from "@/lib/store/workspace";

export function TrashView() {
  const { trashedNotes } = useNotes();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const close = () => { setOpen(false); setConfirm(null); };

  async function restore(id: string) {
    try {
      await updateNote(id, { trashedAt: null });
      useAppStore.getState().setActiveTagFilter(null);
      useAppStore.getState().setActiveNote(id);
    } catch { reportError(); }
    close();
  }

  return (
    <>
      <button className="rail-action" onClick={() => setOpen(true)}>
        <Trash2 /> Trash <span>{trashedNotes.length}</span>
      </button>
      {open && <Dialog label="Trash" onClose={close}>
        <div className="dialog-heading">
          <h2>Trash</h2>
          <button className="icon-btn" aria-label="Close trash" onClick={close}><X /></button>
        </div>
        <div className="dialog-content">
          {!trashedNotes.length && <p className="muted">Trash is empty. Removed notes stay here until you delete them permanently.</p>}
          {trashedNotes.map((note) => (
            <div className="trash-row" key={note.id}>
              <div><strong>{note.title || "Untitled note"}</strong>
                <small>{confirm === note.id ? "This also deletes all versions." : new Date(note.trashedAt!).toLocaleDateString()}</small>
              </div>
              {confirm === note.id ? <>
                <button className="text-btn" onClick={() => setConfirm(null)}>Cancel</button>
                <button className="text-btn danger" onClick={async () => {
                  try { await deleteNoteForever(note.id); setConfirm(null); }
                  catch { close(); reportError(); }
                }}>Delete forever</button>
              </> : <>
                <button className="text-btn" onClick={() => void restore(note.id)}><RotateCcw /> Restore</button>
                <button className="icon-btn danger" aria-label="Delete permanently" onClick={() => setConfirm(note.id)}><Trash2 /></button>
              </>}
            </div>
          ))}
        </div>
      </Dialog>}
    </>
  );
}
