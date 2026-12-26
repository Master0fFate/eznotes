"use client";

import { createNote } from "@/lib/db/notes";
import { useAppStore } from "./app-store";

export function reportError(message = "Could not update your library. Check the available storage and try again.") {
  useAppStore.getState().setActionError(message);
}

export async function newNote(title = "", body = "") {
  try {
    const id = await createNote(title, body);
    const store = useAppStore.getState();
    store.setActiveTagFilter(null);
    store.setActiveNote(id);
    if (!store.settings.onboardingDone) store.patchSettings({ onboardingDone: true });
  } catch {
    reportError();
  }
}

export function quickNote() {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return newNote("Quick Note - " + time);
}
