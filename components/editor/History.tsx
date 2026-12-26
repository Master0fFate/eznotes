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
    <Dialog className="surface m-auto w-[calc(100%-2rem)] max-w-xl rounded-3xl p-6 text-textPrimary shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm" label="Version history" onClose={close}>
      <div className="flex items-center justify-between text-xl font-medium">
        <h2>Version history</h2>
        <button className="rounded-full p-2 text-textSecondary hover:bg-bgTertiary" onClick={close} aria-label="Close history"><X /></button>
      </div>
      <div className="space-y-4 py-6 text-sm">
        {!records ? "Loading…" : !record ? <p>Earlier drafts will appear here after you edit this note.</p> : <>
          <label className="block text-textSecondary">Before this change
            <select className="mt-2 w-full rounded-xl bg-bgTertiary p-3 text-textPrimary" value={record.id} onChange={(e) => setSelected(e.target.value)}>
              {records.map((r) => <option key={r.id} value={r.id}>{new Date(r.createdAt).toLocaleString()} · {r.description}</option>)}
            </select>
          </label>
          <div className="max-h-[40vh] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-bgTertiary p-4">{record.body || "Empty note"}</div>
          <p className="text-xs text-textSecondary">Restoring keeps the current text in your history. Up to 50 earlier drafts are stored.</p>
        </>}
      </div>
      {record && <div className="flex items-center justify-end gap-2 text-sm font-medium">
        <button className="rounded-xl px-4 py-2 text-textSecondary hover:bg-bgTertiary" onClick={close}>Cancel</button>
        <button className="rounded-xl bg-accent px-4 py-2 text-white disabled:opacity-50" disabled={record.body === body} onClick={() => restore(record.body)}>Restore version</button>
      </div>}
    </Dialog>
  );
}
