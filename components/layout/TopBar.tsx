"use client";

import { MessageSquareText, Moon, PanelLeft, Search, Settings, SquarePen, Sun } from "lucide-react";
import { useAppStore } from "@/lib/store/app-store";
import { useNotes } from "@/lib/db/use-notes";
import { newNote } from "@/lib/store/workspace";

export function TopBar({ narrow }: { narrow: boolean }) {
  const { byId } = useNotes();
  const activeId = useAppStore((s) => s.activeNoteId);
  const sidebar = useAppStore((s) => s.sidebarOpen);
  const assistant = useAppStore((s) => s.aiPanelOpen);
  const theme = useAppStore((s) => s.settings.theme);
  const actions = useAppStore.getState;
  const note = activeId ? byId.get(activeId) : undefined;
  const compact = narrow || !sidebar;
  return (
    <header className="topbar">
      {compact && <>
        <button className="icon-btn" aria-label="Open library" title="Open library"
          onClick={() => narrow ? actions().setLibraryOpen(true) : actions().setSidebarOpen(true)}>
          <PanelLeft />
        </button>
        <button className="icon-btn" aria-label="Search notes" onClick={() => actions().setCommandPaletteOpen(true)}>
          <Search />
        </button>
      </>}
      <div className="crumbs">
        <span>{compact ? "EzNotes" : "Notebook"}</span>
        {note && <><span aria-hidden="true">/</span><strong>{note.title || "Untitled note"}</strong></>}
      </div>
      {compact && <button className="icon-btn" aria-label="New note" title="New note" onClick={() => void newNote()}><SquarePen /></button>}
      <button className="text-btn assistant-toggle" aria-pressed={assistant} aria-label="Writing assistant"
        onClick={() => actions().setAIPanelOpen(!assistant)}>
        <MessageSquareText /><span>Assistant</span>
      </button>
      <button className="icon-btn theme-toggle" title={theme === "light" ? "Use dark theme" : "Use light theme"}
        aria-label={theme === "light" ? "Use dark theme" : "Use light theme"}
        onClick={() => actions().patchSettings({ theme: theme === "light" ? "dark" : "light" })}>
        {theme === "light" ? <Moon /> : <Sun />}
      </button>
      <button className="icon-btn" title="Settings" aria-label="Settings" onClick={() => actions().setSettingsOpen(true)}>
        <Settings />
      </button>
    </header>
  );
}
