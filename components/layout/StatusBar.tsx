"use client";

import { useMemo } from "react";
import { useAppStore } from "@/lib/store/app-store";
import { useNotes } from "@/lib/db/use-notes";
import { wordCount } from "@/lib/utils/markdown";
import { FileText, Save, Sparkles } from "lucide-react";

export function StatusBar() {
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const provider = useAppStore((s) => s.settings.ai.defaultProvider);
  const { notes } = useNotes();

  const current = useMemo(() => notes.find((n) => n.id === activeNoteId) ?? null, [notes, activeNoteId]);

  return (
    <footer className="surface fixed bottom-2 left-3 right-3 md:bottom-3 md:left-5 md:right-5 z-20 flex h-10 items-center justify-between rounded-xl px-4 text-xs shadow-sm bg-bgSecondary/80 backdrop-blur-md border border-border">
      <div className="flex items-center gap-4 text-textSecondary font-medium">
        <span className="flex items-center gap-1.5 truncate">
          <FileText size={14} className="text-accent/70" />
          {current ? `${wordCount(current.body)} words` : "0 words"}
        </span>
        <div className="w-[1px] h-4 bg-border hidden sm:block" />
        <span className="hidden sm:flex items-center gap-1.5 truncate">
          <Save size={14} className="text-textSecondary/70" />
          {current ? `Saved ${new Date(current.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "No note selected"}
        </span>
      </div>
      
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-lg bg-accent/10 px-2.5 py-1 font-medium text-accent uppercase tracking-wider text-[10px]">
          <Sparkles size={12} className="fill-accent/20" />
          {provider}
        </span>
      </div>
    </footer>
  );
}
