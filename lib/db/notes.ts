import Dexie from "dexie";
import { db, type NoteRecord } from "./schema";
import { extractTags } from "@/lib/utils/markdown";

function uid(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint32Array(4));
  return prefix + "-" + Array.from(bytes, (n) => n.toString(16).padStart(8, "0")).join("");
}

export async function createNote(title = "", body = "") {
  const now = Date.now();
  const id = uid("note");
  await db.notes.add({
    id, title, body, tags: extractTags(body), pinned: false, favorite: false,
    parentId: null, notebookId: null, order: now, createdAt: now, updatedAt: now,
  });
  return id;
}

type Patch = Partial<Pick<NoteRecord, "body" | "title" | "pinned" | "trashedAt">>;

export function updateNote(noteId: string, patch: Patch, description = "Edited note") {
  return db.transaction("rw", db.notes, db.versions, async () => {
    const current = await db.notes.get(noteId);
    if (!current) throw new Error("This note no longer exists.");
    if (!Object.entries(patch).some(([key, value]) => current[key as keyof Patch] !== value)) {
      return current.updatedAt;
    }

    const updatedAt = Math.max(Date.now(), current.updatedAt + 1);
    const changed = patch.body !== undefined && patch.body !== current.body;
    if (changed) {
      await db.versions.add({
        id: uid("ver"), noteId, body: current.body, description, createdAt: updatedAt,
      });
      // Read only excess keys. Loading 50 full note bodies on every save gets expensive.
      const excess = await versions(noteId).offset(50).primaryKeys();
      if (excess.length) await db.versions.bulkDelete(excess);
    }
    await db.notes.update(noteId, {
      ...patch, updatedAt,
      ...(changed ? { tags: extractTags(patch.body!) } : {}),
    });
    return updatedAt;
  });
}

export function versions(noteId: string) {
  return db.versions.where("[noteId+createdAt]")
    .between([noteId, Dexie.minKey], [noteId, Dexie.maxKey], true, true).reverse();
}

export async function duplicateNote(id: string) {
  const note = await db.notes.get(id);
  if (!note) throw new Error("The original note is missing.");
  const now = Date.now();
  const copy = uid("note");
  await db.notes.add({
    ...note, id: copy, title: (note.title || "Untitled note") + " (copy)",
    order: now, createdAt: now, updatedAt: now, trashedAt: null,
  });
  return copy;
}

export function trashNote(noteId: string) {
  return updateNote(noteId, { trashedAt: Date.now() });
}

export function deleteNoteForever(noteId: string) {
  return db.transaction("rw", db.notes, db.versions, async () => {
    const current = await db.notes.get(noteId);
    if (!current?.trashedAt) throw new Error("Only notes in Trash can be deleted.");
    await db.versions.where("noteId").equals(noteId).delete();
    await db.notes.delete(noteId);
  });
}
