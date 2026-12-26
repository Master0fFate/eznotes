"use client";

import { useEffect, useRef, useState } from "react";
import { availableModels } from "@/lib/ai/requests";
import { providers } from "@/lib/ai/provider-registry";
import { Select } from "@/components/ui/Select";
import { useAppStore } from "@/lib/store/app-store";
import { CheckCircle2, Circle, Key, Link2, Zap } from "lucide-react";
import { ModelSelector } from "./ModelSelector";
import { motion } from "framer-motion";

export function AIProviderCard() {
  const settings = useAppStore((s) => s.settings);
  const patchProvider = useAppStore((s) => s.patchProvider);
  const [activeProviderId, setActiveProviderId] = useState<string>(settings.ai.defaultProvider || providers[0].id);
  const [testing, setTesting] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, string>>({});

  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function resetTest() {
    request.current?.abort();
    setTesting(null);
    setResult({});
  }

  async function testConnection(providerId: string) {
    const providerMeta = providers.find((p) => p.id === providerId);
    if (!providerMeta) return;

    setTesting(providerId);
    const start = performance.now();
    const currentCfg = settings.ai.providers[providerId] ?? {};
    const apiKey = currentCfg.apiKey?.trim();

    if (providerMeta.requiresKey && !apiKey) {
      setResult((prev) => ({ ...prev, [providerId]: "Missing API Key" }));
      patchProvider(providerId, { configured: false });
      setTesting(null);
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    try {
      await availableModels({ ...settings.ai, defaultProvider: providerId }, controller.signal);
      if (controller.signal.aborted) return;
      const ms = Math.round(performance.now() - start);
      setResult((prev) => ({ ...prev, [providerId]: "Connected (" + ms + "ms)" }));
      patchProvider(providerId, { configured: true });
    } catch {
      if (controller.signal.aborted) return;
      setResult((prev) => ({ ...prev, [providerId]: "Connection Failed" }));
      patchProvider(providerId, { configured: false });
    } finally {
      if (!controller.signal.aborted) setTesting(null);
    }
  }

  const activeProvider = providers.find(p => p.id === activeProviderId) || providers[0];
  const cfg = settings.ai.providers[activeProvider.id] ?? {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <div className="ml-1 flex items-center gap-2">
          <label className="text-xs font-semibold tracking-wider text-textSecondary uppercase">Configuration Target</label>
          {cfg.configured ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-success">
              <span className="h-2 w-2 rounded-full bg-success" />
              Online
            </span>
          ) : null}
        </div>
        <div className="relative group">
          <Select
            value={activeProviderId}
            onChange={(id) => { resetTest(); setActiveProviderId(id); }}
            options={providers.map(p => ({ value: p.id, label: p.name }))}
            className="w-full"
          />
        </div>
      </div>

      <motion.div
        key={activeProviderId}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-bgPrimary ring-1 ring-border/50 rounded-[24px] p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between pb-2">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${cfg.configured ? "bg-success/10 text-success" : "bg-bgTertiary text-textSecondary"}`}>
              {cfg.configured ? <CheckCircle2 size={20} /> : <Circle size={20} />}
            </div>
            <div>
              <div className="text-lg font-medium text-textPrimary">{activeProvider.name}</div>
              <div className="text-xs text-textSecondary">{cfg.configured ? "Ready to use" : "Awaiting credentials"}</div>
            </div>
          </div>
          {result[activeProvider.id] && (
            <motion.span role="status"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`text-[11px] font-bold px-3 py-1.5 rounded-full ring-1 ${
                result[activeProvider.id].startsWith("Connected")
                  ? "text-success bg-success/5 ring-success/20"
                  : "text-danger bg-danger/5 ring-danger/20"
              }`}
            >
              {result[activeProvider.id]}
            </motion.span>
          )}
        </div>

        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-textSecondary flex items-center gap-2 ml-1">
              <Key size={14} className="text-accent" /> API Key
            </label>
            <input
              type="password" aria-label="API Key" autoComplete="off"
              className="w-full rounded-2xl border border-border/60 bg-bgSecondary/20 px-4 py-3 text-sm text-textPrimary placeholder:text-textSecondary/70 focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all disabled:opacity-40"
              placeholder={activeProvider.requiresKey ? "Enter your secret key" : "No API key required"}
              value={cfg.apiKey ?? ""}
              onChange={(event) => {
                resetTest();
                patchProvider(activeProvider.id, { apiKey: event.target.value, configured: false });
              }}
              disabled={!activeProvider.requiresKey && activeProvider.id !== "openai-compatible"}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-textSecondary flex items-center gap-2 ml-1">
              <Link2 size={14} className="text-accent" /> Base URL
            </label>
            <input
              className="w-full rounded-2xl border border-border/60 bg-bgSecondary/20 px-4 py-3 text-sm font-mono text-textPrimary placeholder:text-textSecondary/70 focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all disabled:opacity-40"
              placeholder="Base URL" aria-label="Base URL"
              value={cfg.baseUrl ?? activeProvider.defaultBaseUrl}
              onChange={(event) => {
                resetTest();
                patchProvider(activeProvider.id, { baseUrl: event.target.value, configured: false });
              }}
              disabled={!activeProvider.baseUrlConfigurable}
            />
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="text-xs font-semibold text-textSecondary mb-2 block ml-1">Preferred Model</label>
              <ModelSelector key={activeProvider.id} activeProviderId={activeProvider.id} />
            </div>

            <button
              className={`sm:self-end flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold transition-all shadow-md ${
                testing === activeProvider.id
                  ? "bg-bgTertiary text-textSecondary cursor-not-allowed"
                  : "bg-accent text-white hover:shadow-accent/20 hover:shadow-lg translate-z-0"
              }`}
              onClick={() => void testConnection(activeProvider.id)}
              disabled={testing === activeProvider.id}
            >
              {testing === activeProvider.id ? (
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                  <Zap size={18} />
                </motion.div>
              ) : <Zap size={18} fill="currentColor" />}
              {testing === activeProvider.id ? "Connecting..." : "Test Connection"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
