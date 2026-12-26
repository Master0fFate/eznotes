"use client";

import { useId } from "react";
import type { Model } from "@/lib/ai/models";
import { useAppStore } from "@/lib/store/app-store";
import type { AIProvider } from "@/lib/ai/types";

export function ModelSelector({ provider, models }: { provider: AIProvider; models: Model[] }) {
  const id = useId();
  const cfg = useAppStore((s) => s.settings.ai.providers[provider.id]);
  const patch = useAppStore((s) => s.patchProvider);
  return (
    <label className="field">Model
      <input list={id} autoComplete="off" spellCheck={false} placeholder={provider.models[0]?.id}
        value={cfg?.model ?? ""} onChange={(e) => patch(provider.id, { model: e.target.value })} />
      <datalist id={id}>
        {(models.length ? models : provider.models).map((model) =>
          <option value={model.id} key={model.id}>{model.name}</option>)}
      </datalist>
    </label>
  );
}
