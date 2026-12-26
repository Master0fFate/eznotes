"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store/app-store";
import { AIProviderCard } from "./AIProviderCard";
import { ThemePicker } from "./ThemePicker";
import { X } from "lucide-react";

export function SettingsModal() {
  const open = useAppStore((s) => s.settingsOpen);
  const setOpen = useAppStore((s) => s.setSettingsOpen);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          role="dialog"
          aria-label="Settings"
          aria-modal="true"
        >
          <motion.div
            className="bg-bgPrimary ring-1 ring-border/20 max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-[32px] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.2)] flex flex-col"
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border/50">
              <h2 className="text-xl font-medium text-textPrimary">Settings</h2>
              <button
                className="p-2 hover:bg-bgTertiary rounded-full transition-colors text-textSecondary hover:text-textPrimary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                onClick={() => setOpen(false)}
                aria-label="Close settings"
              >
                <X size={24} strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
              <section>
                <h3 className="mb-4 text-sm font-medium tracking-wide text-accent uppercase">Appearance</h3>
                <div className="bg-bgSecondary/30 rounded-2xl p-4 border border-border/50">
                  <ThemePicker />
                </div>
              </section>
              <section>
                <h3 className="mb-4 text-sm font-medium tracking-wide text-accent uppercase">AI Providers</h3>
                <AIProviderCard />
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
