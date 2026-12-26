"use client";

import { providers } from "@/lib/ai/provider-registry";
import { useAppStore } from "@/lib/store/app-store";
import { Select } from "@/components/ui/Select";

export function ProviderSelector({ disabled = false }: { disabled?: boolean }) {
  const ai = useAppStore((s) => s.settings.ai);
  const patch = useAppStore((s) => s.patchSettings);
  return (
    <Select label="Provider" disabled={disabled} value={ai.defaultProvider}
      options={providers.map((p) => ({ value: p.id, label: p.name }))}
      onChange={(defaultProvider) => patch({ ai: { ...ai, defaultProvider } })} />
  );
}
