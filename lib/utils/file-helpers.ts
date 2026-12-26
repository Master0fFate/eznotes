import { db, type NoteRecord, type NotebookRecord, type SettingRecord, type VersionRecord } from "@/lib/db/schema";
import { flushDrafts, flushNote } from "@/lib/db/drafts";

export async function exportVaultJson() {
  await flushDrafts();
  const payload = await db.transaction("r", db.tables, async () => ({
    notebooks: await db.notebooks.toArray(),
    notes: await db.notes.toArray(),
    versions: await db.versions.toArray(),
    settings: await db.settings.toArray(),
    exportedAt: new Date().toISOString(),
  }));
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "eznotes-backup.json");
}

export async function exportVaultZip() {
  const [{ default: JSZip }] = await Promise.all([import("jszip"), flushDrafts()]);
  const zip = new JSZip();
  const names = new Set<string>();
  for (const note of await db.notes.toArray()) {
    if (note.trashedAt) continue;
    const base = sanitize(note.title);
    let name = base;
    let suffix = 2;
    while (names.has(name.toLowerCase())) name = base + " (" + suffix++ + ")";
    names.add(name.toLowerCase());
    zip.file(name + ".md", note.body);
  }
  downloadBlob(await zip.generateAsync({ type: "blob" }), "eznotes-vault.zip");
}

export async function exportNoteMarkdown(noteId: string) {
  await flushNote(noteId);
  const note = await db.notes.get(noteId);
  if (!note) throw new Error("Missing note");
  downloadBlob(new Blob([note.body], { type: "text/markdown" }), sanitize(note.title) + ".md");
}

function validate<T>(items: unknown, valid: (item: T) => boolean, key: keyof T): T[] {
  if (!Array.isArray(items)) throw new Error("Invalid backup collection");
  const ids = new Set<string>();
  for (const item of items) {
    const id = item?.[key];
    if (typeof id !== "string" || !id || ids.has(id) || !valid(item)) {
      throw new Error("Invalid or duplicate record");
    }
    ids.add(id);
  }
  return items;
}

export async function importBackupJson(file: File) {
  const data = JSON.parse(await file.text());
  const notes = validate<NoteRecord>(data.notes, (n) =>
    typeof n.title === "string" && typeof n.body === "string" &&
    Number.isFinite(n.createdAt) && Number.isFinite(n.updatedAt) &&
    Array.isArray(n.tags) && n.tags.every((tag) => typeof tag === "string") &&
    typeof n.pinned === "boolean" && (n.trashedAt == null || Number.isFinite(n.trashedAt)), "id");
  const notebooks = validate<NotebookRecord>(data.notebooks ?? [], (n) => typeof n.title === "string", "id");
  const versions = validate<VersionRecord>(data.versions ?? [], (v) =>
    typeof v.noteId === "string" && typeof v.body === "string" &&
    typeof v.description === "string" && Number.isFinite(v.createdAt), "id");
  const settings = validate<SettingRecord>(data.settings ?? [], (s) => "value" in s, "key");

  await flushDrafts();
  await db.transaction("rw", db.tables, async () => {
    await db.notebooks.bulkPut(notebooks);
    await db.notes.bulkPut(notes);
    await db.versions.bulkPut(versions);
    await db.settings.bulkPut(settings);
  });
  return notes.length;
}

function sanitize(value: string) {
  let name = value.normalize().replace(/[\\/:*?"<>|]/g, "-").trim().slice(0, 80).replace(/[. ]+$/, "");
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)) name = "_" + name;
  return name || "Untitled note";
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
