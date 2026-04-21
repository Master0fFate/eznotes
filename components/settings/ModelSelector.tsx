"use client";

import { useState, useEffect, useMemo } from "react";
import { useAppStore } from "@/lib/store/app-store";
import { providers } from "@/lib/ai/provider-registry";
import { Search, ChevronDown, Check, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function ModelSelector({ activeProviderId }: { activeProviderId: string }) {
  const settings = useAppStore((s) => s.settings);
  const patchProvider = useAppStore((s) => s.patchProvider);
  const setTaskModel = useAppStore((s) => s.setTaskModel);
  const cfg = settings.ai.providers[activeProviderId] ?? {};
  
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const provider = providers.find((p) => p.id === activeProviderId);
    setModels(provider?.models ?? []);
  }, [activeProviderId]);

  useEffect(() => {
    if (!open) return;
    setSearch("");
  }, [open]);

  useEffect(() => {
    let active = true;
    const provider = providers.find((p) => p.id === activeProviderId);
    if (!provider || !open) return;

    const requiresCredential = provider.requiresKey && activeProviderId !== "ollama";
    const hasCredential = activeProviderId === "ollama" || Boolean(cfg.apiKey?.trim());
    if (requiresCredential && !hasCredential) return;

    const fetchModels = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/ai/models", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: activeProviderId,
            apiKey: cfg.apiKey,
            baseUrl: cfg.baseUrl || provider.defaultBaseUrl,
          }),
        });

        if (!response.ok) return;
        const data = (await response.json()) as { models?: Array<{ id: string; name?: string }> };
        if (!active || !Array.isArray(data.models) || data.models.length === 0) return;

        const dynamicModels = data.models.map((model) => ({
          id: model.id,
          name: model.name || model.id,
        }));

        setModels(dynamicModels);
      } catch (error) {
        console.error("Model list fetch failed", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchModels();
    return () => {
      active = false;
    };
  }, [open, activeProviderId, cfg.apiKey, cfg.baseUrl]);

  const providerMeta = useMemo(
    () => providers.find((provider) => provider.id === activeProviderId),
    [activeProviderId],
  );

  const isFlexibleProvider = activeProviderId === "openrouter" || activeProviderId === "openai-compatible" || activeProviderId === "ollama";
  const globalModel = settings.ai.models.text;
  const globalModelFitsProvider = Boolean(
    globalModel && providerMeta && (isFlexibleProvider || providerMeta.models.some((model) => model.id === globalModel)),
  );

  // Backward-compat migration: if an older save used only the global model key, persist it per-provider.
  useEffect(() => {
    if (!cfg.model && globalModelFitsProvider && globalModel) {
      patchProvider(activeProviderId, { model: globalModel });
    }
  }, [activeProviderId, cfg.model, globalModel, globalModelFitsProvider, patchProvider]);

  const filteredModels = useMemo(() => {
    if (!search) return models;
    const q = search.toLowerCase();
    return models.filter((m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q));
  }, [models, search]);

  const selectedModelId = cfg.model ?? (globalModelFitsProvider ? globalModel : undefined) ?? providerMeta?.models[0]?.id;
  const selectedModelName = models.find((m) => m.id === selectedModelId)?.name || selectedModelId || "Select a model...";

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-3 rounded-[20px] border border-border/60 bg-bgSecondary/20 px-5 py-3.5 text-sm transition-all hover:bg-bgSecondary/40 focus:ring-2 focus:ring-accent/20"
      >
        <div className="flex flex-col items-start truncate">
          <span className="text-[10px] font-bold uppercase tracking-wider text-accent/70">Selected Model</span>
          <span className="truncate font-medium text-textPrimary">{loading ? "Loading models..." : selectedModelName}</span>
        </div>
        <ChevronDown size={20} className="text-textSecondary" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-end sm:items-center sm:justify-center bg-black/35 p-0 sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full sm:w-[min(300px,92vw)] max-h-[72vh] sm:max-h-[60vh] overflow-hidden rounded-t-3xl sm:rounded-3xl border border-border/60 bg-bgPrimary shadow-2xl ring-1 ring-black/10 flex flex-col"
              role="dialog"
              aria-modal="true"
              aria-label="Model picker"
            >
              <div className="flex items-center justify-between border-b border-border/40 px-4 py-3 sm:px-5">
                <div>
                  <div className="text-sm font-semibold text-textPrimary">Choose Model</div>
                  <div className="text-xs text-textSecondary">{providerMeta?.name ?? "Provider"}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-2 text-textSecondary hover:bg-bgTertiary hover:text-textPrimary"
                  aria-label="Close model picker"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="border-b border-border/40 p-3 sm:p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" size={16} />
                  <input
                    type="text"
                    className="w-full rounded-xl border-none bg-bgSecondary/50 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                    placeholder="Search models..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 sm:p-3 custom-scrollbar">
                {loading ? (
                  <div className="p-8 text-center text-sm text-textSecondary">Loading models...</div>
                ) : filteredModels.length > 0 ? (
                  filteredModels.map((m) => (
                    <button
                      key={m.id}
                      className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm transition-colors hover:bg-bgSecondary/60 ${
                        cfg.model === m.id ? "bg-accent/10 text-accent font-semibold" : "text-textPrimary"
                      }`}
                      onClick={() => {
                        patchProvider(activeProviderId, { model: m.id });
                        setTaskModel("text", m.id);
                        setOpen(false);
                        setSearch("");
                      }}
                    >
                      <div className="flex flex-col truncate">
                        <span className="truncate">{m.name}</span>
                        <span className="text-[10px] opacity-60 truncate">{m.id}</span>
                      </div>
                      {cfg.model === m.id && <Check size={18} />}
                    </button>
                  ))
                ) : (
                  <div className="p-8 text-center text-sm text-textSecondary flex flex-col items-center gap-2">
                    <div className="h-12 w-12 rounded-full bg-bgTertiary flex items-center justify-center">
                      <Search size={20} />
                    </div>
                    No models found
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
