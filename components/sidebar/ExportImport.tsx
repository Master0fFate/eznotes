"use client";

import { useState } from "react";
import { Archive, FileArchive, FileJson, Upload, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { exportVaultJson, exportVaultZip, importBackupJson } from "@/lib/utils/file-helpers";
import { useNotes } from "@/lib/db/use-notes";

export function ExportImport() {
  const { notes } = useNotes();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const close = () => { setOpen(false); setMessage(""); setFile(null); };
  async function run(action: "json" | "zip" | "restore") {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (action === "json") await exportVaultJson();
      if (action === "zip") await exportVaultZip();
      if (action === "restore" && file) {
        const count = await importBackupJson(file);
        setFile(null);
        setMessage("Restored " + count + (count === 1 ? " note." : " notes."));
      }
    } catch {
      setMessage(action === "restore" ? "Restore failed. Check that the file is a valid EzNotes backup." : "Export failed. Check your storage and try again.");
    } finally { setBusy(false); }
  }
  return (
    <>
      <button className="rail-action" onClick={() => setOpen(true)}><Archive /> Import &amp; export</button>
      {open && <Dialog label="Import and export" onClose={close}>
        <div className="dialog-heading">
          <h2>Import &amp; export</h2>
          <button className="icon-btn" aria-label="Close backups" onClick={close}><X /></button>
        </div>
        <div className="dialog-content stack">
          <p>Save a copy before changing browsers or clearing site data.</p>
          <button className="choice" disabled={busy} onClick={() => void run("json")}>
            <FileJson /><span>JSON backup<small>All notes, trash and version history. Excludes provider keys.</small></span>
          </button>
          <button className="choice" disabled={busy || !notes.length} onClick={() => void run("zip")}>
            <FileArchive /><span>Markdown ZIP<small>One file for each note outside the trash.</small></span>
          </button>
          <hr />
          <label className="field">Restore a JSON backup
            <input type="file" accept=".json,application/json" disabled={busy} onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setMessage("");
              event.target.value = "";
            }} />
          </label>
          {file && <>
            <p className="muted">Restoring {file.name} replaces records with matching IDs. Other notes stay in place.</p>
            <button className="primary-btn" disabled={busy} onClick={() => void run("restore")}><Upload />Restore backup</button>
          </>}
          <span role="status">{busy ? "Working…" : message}</span>
        </div>
      </Dialog>}
    </>
  );
}
