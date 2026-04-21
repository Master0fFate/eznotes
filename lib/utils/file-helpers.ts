import JSZip from "jszip";
import { db } from "@/lib/db/schema";

export async function exportVaultJson() {
  const payload = {
    notebooks: await db.notebooks.toArray(),
    notes: await db.notes.toArray(),
    versions: await db.versions.toArray(),
    settings: await db.settings.toArray(),
    exportedAt: new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  downloadBlob(blob, "eznotes-backup.json");
}

export async function exportVaultZip() {
  const zip = new JSZip();
  const notes = await db.notes.toArray();

  for (const note of notes) {
    zip.file(`${sanitize(note.title)}.md`, note.body);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, "eznotes-vault.zip");
}

export async function exportNoteMarkdown(noteId: string) {
  const note = await db.notes.get(noteId);
  if (!note) return;

  const blob = new Blob([note.body], { type: "text/markdown" });
  downloadBlob(blob, `${sanitize(note.title)}.md`);
}

export async function importBackupJson(file: File) {
  const json = JSON.parse(await file.text()) as {
    notebooks?: unknown[];
    notes?: unknown[];
    versions?: unknown[];
    settings?: unknown[];
  };

  if (json.notebooks) await db.notebooks.bulkPut(json.notebooks as never[]);
  if (json.notes) await db.notes.bulkPut(json.notes as never[]);
  if (json.versions) await db.versions.bulkPut(json.versions as never[]);
  if (json.settings) await db.settings.bulkPut(json.settings as never[]);
}

function sanitize(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, "-").slice(0, 80);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
