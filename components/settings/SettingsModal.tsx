"use client";

import { X } from "lucide-react";
import { useAppStore } from "@/lib/store/app-store";
import { Dialog } from "@/components/ui/Dialog";
import { AIProviderCard } from "./AIProviderCard";
import { ThemePicker } from "./ThemePicker";

export function SettingsModal() {
  const setOpen = useAppStore((s) => s.setSettingsOpen);
  const provider = useAppStore((s) => s.settings.ai.defaultProvider);
  return (
    <Dialog label="Settings" className="settings-dialog" onClose={() => setOpen(false)}>
      <div className="dialog-heading">
        <h2>Settings</h2>
        <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close settings"><X /></button>
      </div>
      <div className="dialog-content stack">
        <h3>Appearance</h3>
        <ThemePicker />
        <hr />
        <h3>Writing assistant</h3>
        <AIProviderCard key={provider} />
      </div>
    </Dialog>
  );
}
