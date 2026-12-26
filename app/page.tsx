"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { X } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { NotebookError } from "@/components/layout/NotebookError";
import { NoteEditor } from "@/components/editor/NoteEditor";
import { Dialog } from "@/components/ui/Dialog";
import { NotesProvider } from "@/lib/db/use-notes";
import { flushNote, useSaveError } from "@/lib/db/drafts";
import { useAppStore } from "@/lib/store/app-store";
import { quickNote, useMedia } from "@/lib/store/workspace";

const CommandPalette = dynamic(() => import("@/components/layout/CommandPalette").then((m) => m.CommandPalette));
const SettingsModal = dynamic(() => import("@/components/settings/SettingsModal").then((m) => m.SettingsModal));
const AIPanel = dynamic(() => import("@/components/ai/AIPanel").then((m) => m.AIPanel));

function Workspace() {
  const sidebar = useAppStore((s) => s.sidebarOpen);
  const drawer = useAppStore((s) => s.libraryOpen);
  const setDrawer = useAppStore((s) => s.setLibraryOpen);
  const assistant = useAppStore((s) => s.aiPanelOpen);
  const setAssistant = useAppStore((s) => s.setAIPanelOpen);
  const provider = useAppStore((s) => s.settings.ai.defaultProvider);
  const endpoint = useAppStore((s) => s.settings.ai.providers[provider]?.baseUrl);
  const chat = assistant && <AIPanel key={provider + ":" + endpoint} />;
  const settings = useAppStore((s) => s.settingsOpen);
  const commands = useAppStore((s) => s.commandPaletteOpen);
  const error = useAppStore((s) => s.actionError);
  const clearError = useAppStore((s) => s.setActionError);
  const saveError = useSaveError();
  const narrow = useMedia("(max-width: 760px)");
  const docked = useMedia("(min-width: 1120px)");

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented || (!event.metaKey && !event.ctrlKey)) return;
      if (document.querySelector("dialog[open]")) return;
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        useAppStore.getState().setCommandPaletteOpen(true);
      } else if (key === "n" || (event.code === "KeyN" && event.altKey)) {
        event.preventDefault();
        if (!event.repeat) void quickNote();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="workspace">
      {sidebar && !narrow && <Sidebar />}
      {narrow && drawer && (
        <Dialog label="Library" className="library-dialog" onClose={() => setDrawer(false)}>
          <Sidebar mobile />
        </Dialog>
      )}
      <main className="notebook">
        <TopBar narrow={narrow} />
        {(error || saveError) && (
          <div className="error-strip" role="alert">
            {saveError ? "A note has unsaved changes. Check available storage." : error}
            {saveError ? (
              <button onClick={() => void flushNote(saveError).catch(() => {})}>Retry save</button>
            ) : <button aria-label="Dismiss error" onClick={() => clearError(null)}><X size={16} /></button>}
          </div>
        )}
        <NoteEditor />
      </main>
      {assistant && (docked ? chat : (
        <Dialog label="Writing assistant" className="assistant-dialog" onClose={() => setAssistant(false)}>
          {chat}
        </Dialog>
      ))}
      {commands && <CommandPalette />}
      {settings && <SettingsModal />}
    </div>
  );
}

export default function HomePage() {
  const theme = useAppStore((s) => s.settings.theme);
  const accent = useAppStore((s) => s.settings.accent);
  const ready = useAppStore((s) => s.hasHydrated);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    if (/^#[0-9a-f]{6}$/i.test(accent)) root.style.setProperty("--tint", accent);
  }, [theme, accent]);

  if (!ready) return <main className="loading" role="status">Opening your notebook…</main>;
  // Dexie skips live queries when IndexedDB is missing, as it does on the
  // server. On a restricted device, explain how to re-enable storage.
  if (!window.indexedDB) return <NotebookError />;
  return <NotesProvider><Workspace /></NotesProvider>;
}
