"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useNoteVersions } from "@/lib/db/use-notes";
import { Dialog } from "@/components/ui/Dialog";

export function History({ id, body, close, restore }: {
  id: string; body: string; close: () => void; restore: (body: string) => void;
}) {
  const records = useNoteVersions(id);
  const [selected, setSelected] = useState("");
  const record = records?.find((r) => r.id === selected) ?? records?.[0];
  return (
    <Dialog label="Version history" onClose={close}>
      <div className="dialog-heading">
        <h2>Version history</h2>
        <button className="icon-btn" onClick={close} aria-label="Close history"><X /></button>
      </div>
      <div className="dialog-content stack">
        {!records ? "Loading…" : !record ? <p>Earlier drafts will appear here after you edit this note.</p> : <>
          <label className="field">Before this change
            <select value={record.id} onChange={(e) => setSelected(e.target.value)}>
              {records.map((r) => <option key={r.id} value={r.id}>{new Date(r.createdAt).toLocaleString()} · {r.description}</option>)}
            </select>
          </label>
          <div className="history-copy">{record.body || "Empty note"}</div>
          <p className="muted">Restoring keeps the current text in your history. Up to 50 earlier drafts are stored.</p>
        </>}
      </div>
      {record && <div className="dialog-actions">
        <button className="text-btn" onClick={close}>Cancel</button>
        <button className="primary-btn" disabled={record.body === body} onClick={() => restore(record.body)}>Restore version</button>
      </div>}
    </Dialog>
  );
}
