"use client";

import { useCallback } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, NoteRecord, VersionRecord } from "./schema";

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

// Debounce utility
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
  let timeout: NodeJS.Timeout | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((...args: any[]) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  }) as T;
}

export function useNotes() {
  const notes = useLiveQuery(async () => {
    const all = await db.notes.orderBy("order").toArray();
    return all.filter((n) => !n.trashedAt);
  }, []);

  const trashedNotes = useLiveQuery(async () => {
    const all = await db.notes.toArray();
    return all.filter((n) => n.trashedAt).sort((a, b) => (b.trashedAt ?? 0) - (a.trashedAt ?? 0));
  }, []);

  const tags = useLiveQuery(async () => {
    const all = await db.notes.toArray();
    const map = new Map<string, number>();
    all.forEach((note) => note.tags.forEach((tag) => map.set(tag, (map.get(tag) ?? 0) + 1)));
    return Array.from(map.entries()).map(([tag, count]) => ({ tag, count }));
  }, []);

  async function createNote(title = "Untitled note", parentId: string | null = null) {
    const now = Date.now();
    const id = uid("note");
    await db.notes.add({
      id,
      title,
      body: "",
      tags: [],
      pinned: false,
      favorite: false,
      parentId,
      notebookId: null,
      order: now,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  }

  async function duplicateNote(noteId: string) {
    const existing = await db.notes.get(noteId);
    if (!existing) return null;

    const now = Date.now();
    const id = uid("note");
    await db.notes.add({
      ...existing,
      id,
      title: `${existing.title} (copy)`,
      order: now,
      createdAt: now,
      updatedAt: now,
      trashedAt: null,
    });

    return id;
  }

  // Debounced version of updateNote for frequent saves (like typing)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedUpdateNote = useCallback(
    debounce(async (noteId: string, patch: Partial<NoteRecord>, versionDescription = "Manual edit") => {
      const existing = await db.notes.get(noteId);
      if (!existing) return;

      await db.versions.add({
        id: uid("ver"),
        noteId,
        body: existing.body,
        description: versionDescription,
        createdAt: Date.now(),
      });

      await db.notes.update(noteId, {
        ...patch,
        updatedAt: Date.now(),
      });

      // Prune old versions to keep only the most recent 50
      await pruneVersions(noteId, 50);
    }, 700),
    []
  );

  async function updateNote(noteId: string, patch: Partial<NoteRecord>, versionDescription = "Manual edit") {
    const existing = await db.notes.get(noteId);
    if (!existing) return;

    await db.versions.add({
      id: uid("ver"),
      noteId,
      body: existing.body,
      description: versionDescription,
      createdAt: Date.now(),
    });

    await db.notes.update(noteId, {
      ...patch,
      updatedAt: Date.now(),
    });

    // Prune old versions to keep only the most recent 50
    await pruneVersions(noteId, 50);
  }

  async function trashNote(noteId: string) {
    await db.notes.update(noteId, { trashedAt: Date.now(), updatedAt: Date.now() });
  }

  async function restoreNote(noteId: string) {
    await db.notes.update(noteId, { trashedAt: null, updatedAt: Date.now() });
  }

  async function deleteNoteForever(noteId: string) {
    await db.notes.delete(noteId);
    // Also delete all versions associated with this note
    await db.versions.where("noteId").equals(noteId).delete();
  }

  async function pruneVersions(noteId: string, maxVersions: number = 50) {
    const versions = await db.versions.where("noteId").equals(noteId).toArray();
    if (versions.length <= maxVersions) return;
    
    // Sort by createdAt descending and keep only the most recent ones
    versions.sort((a, b) => b.createdAt - a.createdAt);
    const versionsToDelete = versions.slice(maxVersions);
    
    if (versionsToDelete.length > 0) {
      await db.versions.bulkDelete(versionsToDelete.map(v => v.id));
    }
  }

  async function reorderNotes(orderedIds: string[]) {
    const now = Date.now();
    await db.transaction("rw", db.notes, async () => {
      await Promise.all(
        orderedIds.map((id, index) =>
          db.notes.update(id, {
            order: index,
            updatedAt: now,
          }),
        ),
      );
    });
  }

  return { notes: notes ?? [], trashedNotes: trashedNotes ?? [], tags: tags ?? [], createNote, duplicateNote, updateNote, debouncedUpdateNote, trashNote, restoreNote, deleteNoteForever, pruneVersions, reorderNotes };
}

export function useNoteVersions(noteId: string) {
  return useLiveQuery(async () => db.versions.where("noteId").equals(noteId).reverse().toArray(), [noteId]) as
    | VersionRecord[]
    | undefined;
}

