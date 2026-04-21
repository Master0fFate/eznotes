"use client";

import { useCallback, useState } from "react";
import { AIMessage } from "./types";
import { systemPrompts } from "./prompts";
import { useAppStore } from "@/lib/store/app-store";
import { providers } from "./provider-registry";

export function useAI() {
  const [streamingText, setStreamingText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runChat = useCallback(
    async (messages: AIMessage[], mode: "chat" | "rewrite" | "meetingMinutes" | "ocr" = "chat") => {
      setLoading(true);
      setError(null);
      setStreamingText("");

      try {
        const settings = useAppStore.getState().settings;
        const providerId = settings.ai.defaultProvider;
        const provider = providers.find((p) => p.id === providerId);
        const providerCfg = settings.ai.providers[providerId] ?? {};
        const providerModel = providerCfg.model;
        const requestedModel = providerModel ?? provider?.models[0]?.id ?? settings.ai.models.text;
        const baseUrl = providerCfg.baseUrl ?? provider?.defaultBaseUrl;

        // Prevent accidental provider/model cross-wiring in static providers.
        const skipStrictValidation = providerId === "openrouter" || providerId === "openai-compatible" || providerId === "ollama";
        const model = provider && !skipStrictValidation
          ? (provider.models.some((m) => m.id === requestedModel) ? requestedModel : provider.models[0]?.id ?? requestedModel)
          : requestedModel;

        const withSystem: AIMessage[] = [
          { role: "system", content: systemPrompts[mode] },
          ...messages,
        ];

        const response = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: providerId,
            model,
            messages: withSystem,
            stream: true,
            temperature: 0.4,
            apiKey: providerCfg.apiKey,
            baseUrl,
          }),
        });

        if (!response.ok) {
          throw new Error(`AI request failed (${response.status})`);
        }

        const reader = response.body?.getReader();
        if (!reader) return "";

        const decoder = new TextDecoder();
        let buffer = "";

        let full = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const chunk = JSON.parse(line) as { text?: string; error?: string };
              if (chunk.error) {
                setError(chunk.error);
                return "";
              }
              full += chunk.text ?? "";
              setStreamingText(full);
            } catch {
              // Ignore malformed chunk lines for resilient streaming.
            }
          }
        }

        return full;
      } catch (e) {
        const message = e instanceof Error ? e.message : "AI request failed";
        setError(message);
        return "";
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { runChat, streamingText, loading, error, setStreamingText };
}
