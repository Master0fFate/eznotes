"use client";

import { useSyncExternalStore } from "react";
import { updateNote } from "./notes";
import type { NoteRecord } from "./schema";

type Fields = Partial<Pick<NoteRecord, "title" | "body">>;
type Draft = {
  fields: Fields;
  description: string;
  savedAt?: number;
  error?: string;
};

// Each note has its own trailing save. Keep the last written value visible
// until the live query catches up, so a commit cannot move the caret.
const drafts = new Map<string, Draft>();
const timers = new Map<string, number>();
const writing = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function emit() {
  for (const listener of listeners) listener();
}

export function useDraft(id: string) {
  return useSyncExternalStore(subscribe, () => drafts.get(id), () => undefined);
}

export function useSaveError() {
  return useSyncExternalStore(subscribe, () => {
    for (const [id, draft] of drafts) if (draft.error) return id;
    return null;
  }, () => null);
}

export function withDraft(note: NoteRecord) {
  const draft = drafts.get(note.id);
  if (!draft || (draft.savedAt && draft.savedAt <= note.updatedAt)) return note;
  return { ...note, ...draft.fields };
}

export function acknowledge(notes: NoteRecord[]) {
  if (!drafts.size) return;
  let changed = false;
  for (const note of notes) {
    const draft = drafts.get(note.id);
    if (draft?.savedAt && note.updatedAt >= draft.savedAt) {
      changed = drafts.delete(note.id) || changed;
    }
  }
  if (changed) emit();
}

export function editNote(id: string, patch: Fields, description = "Edited note") {
  const previous = drafts.get(id);
  const fields = previous?.savedAt ? patch : { ...previous?.fields, ...patch };
  drafts.set(id, { fields, description });
  window.clearTimeout(timers.get(id));
  timers.set(id, window.setTimeout(() => { void flushNote(id).catch(() => {}); }, 400));
  emit();
}

export async function flushNote(id: string): Promise<void> {
  const busy = writing.get(id);
  if (busy) {
    await busy;
    return flushNote(id);
  }
  const draft = drafts.get(id);
  if (!draft || draft.savedAt) return;
  window.clearTimeout(timers.get(id));
  timers.delete(id);
  const task = updateNote(id, draft.fields, draft.description)
    .then((savedAt) => {
      if (drafts.get(id) === draft) drafts.set(id, { ...draft, savedAt, error: undefined });
    })
    .catch((cause) => {
      if (drafts.get(id) === draft) drafts.set(id, { ...draft, error: "Could not save this note on your device." });
      throw cause;
    })
    .finally(() => {
      writing.delete(id);
      emit();
    });
  writing.set(id, task);
  return task;
}

export async function flushDrafts() {
  await Promise.all([...drafts.keys()].map(flushNote));
}

export function watchDrafts() {
  const flush = () => { void flushDrafts().catch(() => {}); };
  const hidden = () => { if (document.visibilityState === "hidden") flush(); };
  const leaving = (event: BeforeUnloadEvent) => {
    if ([...drafts.values()].some((draft) => !draft.savedAt)) {
      flush();
      event.preventDefault();
      event.returnValue = true;
    }
  };
  window.addEventListener("pagehide", flush);
  window.addEventListener("beforeunload", leaving);
  document.addEventListener("visibilitychange", hidden);
  return () => {
    window.removeEventListener("pagehide", flush);
    window.removeEventListener("beforeunload", leaving);
    document.removeEventListener("visibilitychange", hidden);
    flush();
  };
}
