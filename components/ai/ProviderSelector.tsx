"use client";

import { providers } from "@/lib/ai/provider-registry";
import { useAppStore } from "@/lib/store/app-store";
import { Select } from "@/components/ui/Select";

export function ProviderSelector() {
  const settings = useAppStore((s) => s.settings);
  const patchSettings = useAppStore((s) => s.patchSettings);
  const patchProvider = useAppStore((s) => s.patchProvider);

  return (
    <div className="space-y-2">
      <label className="text-xs uppercase tracking-wide text-textSecondary">Provider</label>
      <Select
        className="w-full"
        value={settings.ai.defaultProvider}
        options={providers.map(p => ({ value: p.id, label: p.name }))}
        onChange={(nextProvider) => {
          const providerMeta = providers.find((provider) => provider.id === nextProvider);
          const existingModel = settings.ai.providers[nextProvider]?.model;
          const fallbackModel = existingModel ?? providerMeta?.models[0]?.id;

          patchSettings({
            ai: {
              ...settings.ai,
              defaultProvider: nextProvider,
            },
          });

          if (fallbackModel) {
            patchProvider(nextProvider, { model: fallbackModel });
          }
        }}
      />
    </div>
  );
}
