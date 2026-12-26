"use client";

import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";

export type TaskCategory = "text" | "vision" | "meeting";
export type AIMode = "chat" | "meetingMinutes" | "ocr";

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  configured?: boolean;
}

export interface AppSettings {
  theme: "light" | "dark";
  accent: string;
  onboardingDone: boolean;
  ai: {
    defaultProvider: string;
    models: Record<TaskCategory, string>;
    providers: Record<string, ProviderConfig>;
  };
}

interface AppState {
  activeNoteId: string | null;
  sidebarOpen: boolean;
  actionError: string | null;
  aiPanelOpen: boolean;
  aiMode: AIMode;
  hasHydrated: boolean;
  commandPaletteOpen: boolean;
  settingsOpen: boolean;
  activeTagFilter: string | null;
  settings: AppSettings;
  conversation: Array<{ role: "user" | "assistant"; content: string }>;
  setActiveNote: (id: string | null) => void;
  setActionError: (message: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
  setAIPanelOpen: (open: boolean) => void;
  setAIMode: (mode: AIMode) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setActiveTagFilter: (tag: string | null) => void;
  patchSettings: (patch: Partial<AppSettings>) => void;
  patchProvider: (providerId: string, patch: ProviderConfig) => void;
  setTaskModel: (task: TaskCategory, model: string) => void;
  appendMessage: (role: "user" | "assistant", content: string) => void;
  clearConversation: () => void;
}

const defaultSettings: AppSettings = {
  theme: "light",
  accent: "#0b57d0",
  onboardingDone: false,
  ai: {
    defaultProvider: "openai",
    models: {
      text: "gpt-4o-mini",
      vision: "gpt-4o-mini",
      meeting: "gpt-4o-mini",
    },
    providers: {
      openai: { baseUrl: "https://api.openai.com/v1" },
      anthropic: { baseUrl: "https://api.anthropic.com/v1" },
      gemini: { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai" },
      mistral: { baseUrl: "https://api.mistral.ai/v1" },
      groq: { baseUrl: "https://api.groq.com/openai/v1" },
      ollama: { baseUrl: "http://localhost:11434" },
      openrouter: { baseUrl: "https://openrouter.ai/api/v1" },
      "openai-compatible": { baseUrl: "https://api.openai.com/v1" },
    },
  },
};

// Preferences and notes have independent storage. A blocked or malformed
// localStorage entry should never lock someone out of an IndexedDB library.
type Preferences = Pick<AppState, "settings" | "activeNoteId" | "sidebarOpen" | "aiPanelOpen">;
const storageNotice = "Settings are unavailable. Appearance and provider changes will last for this tab.";
let readOnly = false;
const preferences: PersistStorage<Preferences> = {
  getItem(name) {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(name);
      if (raw === null) return null;
      const { state, version } = JSON.parse(raw);
      const { settings, activeNoteId, sidebarOpen, aiPanelOpen } = state as Preferences;
      const ai = settings.ai;
      if (!ai?.providers || typeof ai.defaultProvider !== "string" ||
          Object.values(ai.providers).some((p) => !p ||
            [p.apiKey, p.baseUrl, p.model].some((v) => v != null && typeof v !== "string"))) {
        throw new Error("Invalid provider settings");
      }
      return { version, state: {
        settings: {
          ...defaultSettings, ...settings,
          // Only reset the interim default. Keep user-selected accents.
          accent: settings.accent === "#21634f" || !/^#[0-9a-f]{6}$/i.test(settings.accent)
            ? defaultSettings.accent : settings.accent,
          ai: {
            ...ai, providers: { ...defaultSettings.ai.providers, ...ai.providers },
            models: { ...defaultSettings.ai.models, ...ai.models },
          },
        },
        activeNoteId: typeof activeNoteId === "string" ? activeNoteId : null,
        sidebarOpen: sidebarOpen !== false,
        aiPanelOpen: aiPanelOpen === true,
      } };
    } catch {
      readOnly = true;
      return null;
    }
  },
  setItem(name, value) {
    if (readOnly || typeof window === "undefined") return;
    try { localStorage.setItem(name, JSON.stringify(value)); }
    catch {
      readOnly = true;
      queueMicrotask(() => useAppStore.getState().setActionError(storageNotice));
    }
  },
  removeItem(name) {
    if (!readOnly && typeof window !== "undefined") localStorage.removeItem(name);
  },
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeNoteId: null,
      sidebarOpen: true,
      actionError: null,
      aiPanelOpen: false,
      aiMode: "chat",
      hasHydrated: false,
      commandPaletteOpen: false,
      settingsOpen: false,
      activeTagFilter: null,
      settings: defaultSettings,
      conversation: [],
      setActiveNote: (id) => set({ activeNoteId: id, commandPaletteOpen: false }),
      setActionError: (actionError) => set({ actionError }),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setAIPanelOpen: (open) => set({ aiPanelOpen: open }),
      setAIMode: (mode) => set({ aiMode: mode }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
      setActiveTagFilter: (tag) => set({ activeTagFilter: tag }),
      patchSettings: (patch) =>
        set((state) => ({
          conversation: patch.ai && patch.ai.defaultProvider !== state.settings.ai.defaultProvider ? [] : state.conversation,
          settings: {
            ...state.settings,
            ...patch,
          },
        })),
      patchProvider: (providerId, patch) =>
        set((state) => ({
          conversation: providerId === state.settings.ai.defaultProvider && ("baseUrl" in patch || "apiKey" in patch)
            ? [] : state.conversation,
          settings: {
            ...state.settings,
            ai: {
              ...state.settings.ai,
              providers: {
                ...state.settings.ai.providers,
                [providerId]: {
                  ...(state.settings.ai.providers[providerId] ?? {}),
                  ...patch,
                },
              },
            },
          },
        })),
      setTaskModel: (task, model) =>
        set((state) => ({
          settings: {
            ...state.settings,
            ai: {
              ...state.settings.ai,
              models: {
                ...state.settings.ai.models,
                [task]: model,
              },
            },
          },
        })),
      appendMessage: (role, content) =>
        set((state) => ({ conversation: [...state.conversation, { role, content }] })),
      clearConversation: () => set({ conversation: [] }),
    }),
    {
      name: "eznotes-store",
      partialize: (state) => ({ settings: state.settings, activeNoteId: state.activeNoteId, sidebarOpen: state.sidebarOpen, aiPanelOpen: state.aiPanelOpen }),
      storage: preferences,
      merge: (saved, state) => ({
        ...state, ...(saved as Preferences | undefined),
        hasHydrated: true, actionError: readOnly ? storageNotice : null,
      }),
    }
  )
);
