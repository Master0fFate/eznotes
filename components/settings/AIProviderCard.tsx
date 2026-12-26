"use client";

import { useEffect, useRef, useState } from "react";
import { ProviderSelector } from "@/components/ai/ProviderSelector";
import { providers } from "@/lib/ai/provider-registry";
import { availableModels } from "@/lib/ai/requests";
import type { Model } from "@/lib/ai/models";
import { useAppStore } from "@/lib/store/app-store";
import { ModelSelector } from "./ModelSelector";

export function AIProviderCard() {
  const ai = useAppStore((s) => s.settings.ai);
  const patch = useAppStore((s) => s.patchProvider);
  const provider = providers.find((p) => p.id === ai.defaultProvider) ?? providers[0];
  const cfg = ai.providers[provider.id] ?? {};
  const [models, setModels] = useState<Model[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  function change(field: "apiKey" | "baseUrl", value: string) {
    active.current?.abort();
    setModels([]);
    setMessage("");
    patch(provider.id, { [field]: value, configured: false });
  }

  async function check() {
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setMessage("");
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const result = await availableModels(ai, controller.signal);
      setModels(result);
      setMessage(result.length ? "Connected. " + result.length + " models available." : "Connected. No installed models were returned.");
      patch(provider.id, { configured: true });
    } catch (error) {
      setMessage(controller.signal.aborted ? "Request cancelled or timed out." : error instanceof Error ? error.message : "Could not connect.");
      patch(provider.id, { configured: false });
    } finally { clearTimeout(timeout); setBusy(false); }
  }

  return (
    <div className="stack">
      <p className="muted">Optional. Keys are saved in this browser’s local storage. Only use endpoints you trust. Changing the provider, URL or key starts a new chat.</p>
      <div className="form-grid">
        <ProviderSelector disabled={busy} />
        <ModelSelector provider={provider} models={models} />
      </div>
      {provider.id !== "ollama" && (
        <label className="field">API key{!provider.requiresKey && " (optional)"}
          <input type="password" autoComplete="off" spellCheck={false} value={cfg.apiKey ?? ""}
            disabled={busy} placeholder="Enter key" onChange={(e) => change("apiKey", e.target.value)} />
        </label>
      )}
      <label className="field">Provider URL
        <input type="url" spellCheck={false} autoComplete="off" disabled={busy} value={cfg.baseUrl ?? provider.defaultBaseUrl}
          placeholder={provider.defaultBaseUrl} onChange={(e) => change("baseUrl", e.target.value)} />
      </label>
      <div className="connection">
        <button className="outline-btn" disabled={busy} onClick={() => void check()}>{busy ? "Connecting…" : "Test and load models"}</button>
        <span className="muted" role="status">{message}</span>
      </div>
    </div>
  );
}
