"use client";

import { useSyncExternalStore } from "react";
import { PanelLeftClose, Plus, Search, X } from "lucide-react";
import { useAppStore } from "@/lib/store/app-store";
import { newNote } from "@/lib/store/workspace";
import { NoteTree } from "@/components/sidebar/NoteTree";
import { TagList } from "@/components/sidebar/TagList";
import { TrashView } from "@/components/sidebar/TrashView";
import { ExportImport } from "@/components/sidebar/ExportImport";

const noChanges = () => () => {};

export function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const shortcut = useSyncExternalStore(noChanges,
    () => /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K", () => "");
  const close = () => {
    const store = useAppStore.getState();
    if (mobile) store.setLibraryOpen(false);
    else store.setSidebarOpen(false);
  };
  return (
    <aside className="library" aria-label="Note library">
      <div className="brand-row">
        <button className="brand" title="Notebook home" onClick={() => useAppStore.getState().setActiveNote(null)}>
          <span className="brand-mark" aria-hidden="true" />EzNotes
        </button>
        <button className="icon-btn" title="Close library" aria-label="Close library" onClick={close}>
          {mobile ? <X /> : <PanelLeftClose />}
        </button>
      </div>
      <div className="library-tools">
        <button className="primary-btn new-note" onClick={() => void newNote()}>
          <Plus />New note
        </button>
        <button className="search-trigger" onClick={() => useAppStore.getState().setCommandPaletteOpen(true)}>
          <Search size={16} /> Search notes {!mobile && <kbd aria-hidden="true">{shortcut}</kbd>}
        </button>
      </div>
      <div className="library-scroll">
        <NoteTree />
        <TagList />
      </div>
      <footer className="library-actions">
        <TrashView />
        <ExportImport />
      </footer>
    </aside>
  );
}
