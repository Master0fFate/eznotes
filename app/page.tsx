"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { NotebookError } from "@/components/layout/NotebookError";
import { NoteEditor } from "@/components/editor/NoteEditor";
import { StatusBar } from "@/components/layout/StatusBar";
import { NotesProvider } from "@/lib/db/use-notes";
import { flushNote, useSaveError } from "@/lib/db/drafts";
import { useAppStore } from "@/lib/store/app-store";
import { quickNote } from "@/lib/store/workspace";

const CommandPalette = dynamic(() => import("@/components/layout/CommandPalette").then((m) => m.CommandPalette));
const SettingsModal = dynamic(() => import("@/components/settings/SettingsModal").then((m) => m.SettingsModal));
const AIPanel = dynamic(() => import("@/components/ai/AIPanel").then((m) => m.AIPanel));

const WelcomeFlow = dynamic(() => import("@/components/onboarding/WelcomeFlow").then((m) => m.WelcomeFlow));

function hexToRgba(hex: string, alpha: number) {
  const safeHex = hex.replace("#", "").trim();
  const normalized =
    safeHex.length === 3
      ? `${safeHex[0]}${safeHex[0]}${safeHex[1]}${safeHex[1]}${safeHex[2]}${safeHex[2]}`
      : safeHex;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return `rgba(11, 87, 208, ${alpha})`;
  }

  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function HomePage() {
  const settings = useAppStore((s) => s.settings);
  const aiPanelOpen = useAppStore((s) => s.aiPanelOpen);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const commands = useAppStore((s) => s.commandPaletteOpen);
  const modal = useAppStore((s) => s.settingsOpen);
  const error = useAppStore((s) => s.actionError);
  const clearError = useAppStore((s) => s.setActionError);
  const saveError = useSaveError();
  const provider = settings.ai.defaultProvider;
  const endpoint = settings.ai.providers[provider]?.baseUrl;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", settings.theme === "dark");
    document.documentElement.style.setProperty("--accent", settings.accent);
    document.documentElement.style.setProperty(
      "--accent-subtle",
      hexToRgba(settings.accent, settings.theme === "dark" ? 0.3 : 0.2),
    );
  }, [settings.theme, settings.accent]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return;
      const store = useAppStore.getState();
      if (event.key === "Escape" && (store.commandPaletteOpen || store.settingsOpen)) {
        if (store.commandPaletteOpen) store.setCommandPaletteOpen(false);
        else store.setSettingsOpen(false);
        return;
      }
      if ((!event.metaKey && !event.ctrlKey) || !store.settings.onboardingDone ||
          store.commandPaletteOpen || store.settingsOpen || document.querySelector("dialog[open]")) return;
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

  const shellClass = useMemo(
    () =>
      aiPanelOpen
        ? "flex flex-col lg:grid gap-4 lg:grid-cols-[240px_minmax(480px,1fr)_360px]"
        : "flex flex-col lg:grid gap-4 lg:grid-cols-[240px_minmax(480px,1fr)]",
    [aiPanelOpen],
  );

  // Show loading state during hydration
  if (!hasHydrated) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-bgPrimary">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-accent/20 border-t-accent animate-spin shadow-surface"></div>
          <p className="text-sm text-textSecondary">Loading EzNotes...</p>
        </div>
      </main>
    );
  }

  if (!window.indexedDB) return <NotebookError />;

  return (
    <NotesProvider>
      <main className="min-h-screen px-3 pb-[5rem] pt-[4.5rem] md:pt-[5rem] md:px-5 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden lg:pb-[4.5rem]">
        <TopBar />
        {(error || saveError) && (
          <div className="surface mb-3 flex items-center justify-between gap-2 rounded-xl px-4 py-2 text-sm text-danger" role="alert">
            {saveError ? "A note has unsaved changes. Check available storage." : error}
            {saveError ? (
              <button onClick={() => void flushNote(saveError).catch(() => {})}>Retry save</button>
            ) : <button aria-label="Dismiss error" onClick={() => clearError(null)}><X size={16} /></button>}
          </div>
        )}
        <div className={`${shellClass} flex-1 lg:min-h-0 transition-all duration-500 w-full max-w-full overflow-hidden`}>
          <Sidebar className={`flex-none h-full min-h-[70vh] lg:min-h-0 lg:flex ${activeNoteId ? 'hidden' : 'flex'}`} />
          <section className={`surface rounded-3xl p-4 shadow-sm lg:overflow-hidden flex flex-col w-full h-full min-h-[70vh] lg:min-h-0 mb-[4rem] lg:mb-0 lg:flex ${activeNoteId ? 'flex' : 'hidden'}`}>
            <NoteEditor historyId={historyId} closeHistory={() => setHistoryId(null)} />
          </section>
          {aiPanelOpen && <AIPanel key={provider + ":" + endpoint} />}
        </div>
        <StatusBar />
        {commands && <CommandPalette onHistory={() => setHistoryId(activeNoteId)} />}
        {modal && <SettingsModal />}
        {!settings.onboardingDone && <WelcomeFlow />}
      </main>
    </NotesProvider>
  );
}
