"use client";

import { createContext, createElement, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type NoteRecord } from "./schema";
import { acknowledge, watchDrafts } from "./drafts";
import { versions } from "./notes";

function summarize(records: NoteRecord[] | undefined) {
  const notes: NoteRecord[] = [];
  const trashedNotes: NoteRecord[] = [];
  const counts = new Map<string, number>();
  const byId = new Map<string, NoteRecord>();
  for (const note of records ?? []) {
    if (note.trashedAt) {
      trashedNotes.push(note);
      continue;
    }
    notes.push(note);
    byId.set(note.id, note);
    for (const tag of note.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  // Preserve the original tag order while sorting the sidebar by recency.
  const tags = Array.from(counts, ([tag, count]) => ({ tag, count }));
  notes.sort((a, b) => b.updatedAt - a.updatedAt || a.order - b.order);
  trashedNotes.sort((a, b) => (b.trashedAt ?? 0) - (a.trashedAt ?? 0));
  return { notes, byId, trashedNotes, tags, ready: records !== undefined };
}

const Library = createContext<ReturnType<typeof summarize> | null>(null);

export function NotesProvider({ children }: { children: ReactNode }) {
  // One live subscription for the entire workspace, including tags and trash.
  const records = useLiveQuery(() => db.notes.toArray(), []);
  const value = useMemo(() => summarize(records), [records]);
  useEffect(() => { if (records) acknowledge(records); }, [records]);
  useEffect(watchDrafts, []);
  return createElement(Library.Provider, { value }, children);
}

export function useNotes() {
  const library = useContext(Library);
  if (!library) throw new Error("NotesProvider is missing.");
  return library;
}

export function useNoteVersions(id: string) {
  return useLiveQuery(() => versions(id).limit(50).toArray(), [id]);
}
