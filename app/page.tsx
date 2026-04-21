"use client";

import { useEffect, useMemo, useRef } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { StatusBar } from "@/components/layout/StatusBar";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { AIPanel } from "@/components/ai/AIPanel";
import { NoteEditor } from "@/components/editor/NoteEditor";
import { SettingsModal } from "@/components/settings/SettingsModal";
import { WelcomeFlow } from "@/components/onboarding/WelcomeFlow";
import { useAppStore } from "@/lib/store/app-store";
import { providers } from "@/lib/ai/provider-registry";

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
  const lastWarmupKeyRef = useRef<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", settings.theme === "dark");
    document.documentElement.style.setProperty("--accent", settings.accent);
    document.documentElement.style.setProperty(
      "--accent-subtle",
      hexToRgba(settings.accent, settings.theme === "dark" ? 0.3 : 0.2),
    );
  }, [settings.theme, settings.accent]);

  // Global keyboard shortcut for quick note creation (Ctrl+N)
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") {
        event.preventDefault();
        // Create a new note with timestamp title
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const title = `Quick Note - ${timestamp}`;
        // We'll use the createNote function from useNotes hook
        // This will be handled by the Sidebar component
        const createNoteEvent = new CustomEvent('quickNote', { detail: { title } });
        window.dispatchEvent(createNoteEvent);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;

    const providerId = settings.ai.defaultProvider;
    const providerMeta = providers.find((provider) => provider.id === providerId);
    if (!providerMeta) return;

    const providerCfg = settings.ai.providers[providerId] ?? {};
    const hasCredential = providerId === "ollama" || Boolean(providerCfg.apiKey?.trim());
    if (!hasCredential) return;

    const model = providerCfg.model ?? providerMeta.models[0]?.id ?? settings.ai.models.text;
    const baseUrl = providerCfg.baseUrl ?? providerMeta.defaultBaseUrl;
    const warmupKey = `${providerId}|${model}|${baseUrl}`;
    if (lastWarmupKeyRef.current === warmupKey) return;
    lastWarmupKeyRef.current = warmupKey;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 9000);

    void fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: providerId,
        model,
        messages: [{ role: "user", content: "ping" }],
        stream: false,
        maxTokens: 1,
        temperature: 0,
        apiKey: providerCfg.apiKey,
        baseUrl,
      }),
      signal: controller.signal,
    }).catch(() => {
      // Warm-up is best effort only; avoid surfacing startup noise.
    }).finally(() => {
      window.clearTimeout(timeoutId);
    });
  }, [hasHydrated, settings.ai.defaultProvider, settings.ai.models.text, settings.ai.providers]);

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

  return (
    <main className="min-h-screen px-3 pb-[5rem] pt-[4.5rem] md:pt-[5rem] md:px-5 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden lg:pb-[4.5rem]">
      <TopBar />
      <div className={`${shellClass} flex-1 lg:min-h-0 transition-all duration-500 w-full max-w-full overflow-hidden`}>
        <Sidebar className={`flex-none h-full min-h-[70vh] lg:min-h-0 lg:flex ${activeNoteId ? 'hidden' : 'flex'}`} />
        <section className={`surface rounded-3xl p-4 shadow-sm lg:overflow-hidden flex flex-col w-full h-full min-h-[70vh] lg:min-h-0 mb-[4rem] lg:mb-0 lg:flex ${activeNoteId ? 'flex' : 'hidden'}`}>
          <NoteEditor />
        </section>
        <AIPanel />
      </div>
      <StatusBar />
      <CommandPalette />
      <SettingsModal />
      <WelcomeFlow />
    </main>
  );
}
