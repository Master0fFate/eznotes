"use client";

import { Command, Moon, Search, Settings, Sun, Sparkles } from "lucide-react";
import { useAppStore } from "@/lib/store/app-store";

export function TopBar() {
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const aiPanelOpen = useAppStore((s) => s.aiPanelOpen);
  const setAIPanelOpen = useAppStore((s) => s.setAIPanelOpen);
  const settings = useAppStore((s) => s.settings);
  const patchSettings = useAppStore((s) => s.patchSettings);

  return (
    <header className="surface fixed top-3 left-3 right-3 md:top-3 md:left-5 md:right-5 z-50 flex h-14 items-center justify-between rounded-[24px] px-4 shadow-surface backdrop-blur-md bg-bgPrimary/80 dark:bg-bgPrimary/80 border-none">
      <div className="hidden md:block truncate text-sm font-medium text-textSecondary px-2">Home / EzNotes</div>
      <div className="flex w-full md:w-auto items-center gap-1.5">
        <button
          className="flex flex-1 md:flex-none md:w-[360px] items-center justify-between gap-2 rounded-xl bg-bgTertiary px-3 py-1.5 text-sm font-medium transition-colors hover:bg-border/50"
          aria-keyshortcuts="Control+K Meta+K"
          onClick={() => setCommandPaletteOpen(true)}
        >
          <span className="flex items-center gap-2">
            <Search size={16} className="text-textSecondary" />
            <span className="text-textSecondary">Search</span>
          </span>
          <span aria-hidden="true" className="hidden items-center gap-1 rounded-lg border border-border bg-bgSecondary px-1.5 py-0.5 text-[11px] text-textSecondary shadow-sm md:flex">
            <Command size={10} />K
          </span>
        </button>
        <button
          className={`rounded-xl p-2 transition-all duration-200 ${aiPanelOpen ? "bg-accent/10 text-accent" : "hover:bg-bgTertiary text-textSecondary"}`}
          onClick={() => setAIPanelOpen(!aiPanelOpen)}
          title="Toggle AI Assistant"
          aria-pressed={aiPanelOpen}
        >
          <Sparkles size={18} className={aiPanelOpen ? "fill-accent/20" : ""} />
        </button>
        <button className="rounded-xl p-2 hover:bg-bgTertiary text-textSecondary transition-colors" aria-label="Settings" onClick={() => setSettingsOpen(true)}>
          <Settings size={18} />
        </button>
        <button
          className="rounded-xl p-2 hover:bg-bgTertiary text-textSecondary transition-colors"
          aria-label={settings.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => patchSettings({ theme: settings.theme === "dark" ? "light" : "dark" })}
        >
          {settings.theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}
