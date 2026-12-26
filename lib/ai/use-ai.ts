"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AIMessage } from "./types";
import { systemPrompts } from "./prompts";
import { useAppStore } from "@/lib/store/app-store";

export function useAI() {
  const [streamingText, setStreamingText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<AbortController | null>(null);
  const cancel = useCallback(() => { current.current?.abort(); }, []);
  // A response from a previous connection must not join the new chat.
  const provider = useAppStore((s) => s.settings.ai.defaultProvider);
  const connection = useAppStore((s) => s.settings.ai.providers[provider]);
  useEffect(() => cancel, [cancel, provider, connection?.baseUrl, connection?.apiKey]);

  const runChat = useCallback(async (messages: AIMessage[], mode: keyof typeof systemPrompts = "chat") => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    setError(null);
    setLoading(true);
    setStreamingText("");
    let frame = 0;
    let full = "";
    let expired = false;
    const timeout = window.setTimeout(() => { expired = true; controller.abort(); }, 120000);
    try {
      const ai = useAppStore.getState().settings.ai;
      const { chat } = await import("./requests");
      const prompt: AIMessage = { role: "system", content: systemPrompts[mode] };
      for await (const chunk of chat(ai, [prompt, ...messages], controller.signal)) {
        if (controller.signal.aborted) return "";
        full += chunk.text;
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; setStreamingText(full); });
      }
      if (!full.trim()) throw new Error("The provider returned an empty response.");
      return controller.signal.aborted ? "" : full;
    } catch (error) {
      if (current.current === controller) {
        if (expired) setError("The provider timed out. Try again.");
        else if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Request failed.");
      }
      return "";
    } finally {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      if (current.current === controller) {
        current.current = null;
        setStreamingText("");
        setLoading(false);
      }
    }
  }, []);
  return { runChat, streamingText, loading, error, cancel };
}
