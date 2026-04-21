"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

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
  aiPanelOpen: boolean;
  aiMode: AIMode;
  hasHydrated: boolean;
  commandPaletteOpen: boolean;
  settingsOpen: boolean;
  activeTagFilter: string | null;
  settings: AppSettings;
  conversation: Array<{ role: "user" | "assistant"; content: string }>;
  setActiveNote: (id: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
  setAIPanelOpen: (open: boolean) => void;
  setAIMode: (mode: AIMode) => void;
  setHasHydrated: (hydrated: boolean) => void;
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
  accent: "#0b57d0", // updated to match new default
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

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeNoteId: null,
      sidebarOpen: true,
      aiPanelOpen: false,
      aiMode: "chat",
      hasHydrated: false,
      commandPaletteOpen: false,
      settingsOpen: false,
      activeTagFilter: null,
      settings: defaultSettings,
      conversation: [],
      setActiveNote: (id) => set({ activeNoteId: id }),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setAIPanelOpen: (open) => set({ aiPanelOpen: open }),
      setAIMode: (mode) => set({ aiMode: mode }),
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
      setActiveTagFilter: (tag) => set({ activeTagFilter: tag }),
      patchSettings: (patch) =>
        set((state) => ({
          settings: {
            ...state.settings,
            ...patch,
          },
        })),
      patchProvider: (providerId, patch) =>
        set((state) => ({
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
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
