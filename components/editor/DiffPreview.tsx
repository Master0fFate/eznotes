"use client";

import { motion, AnimatePresence } from "framer-motion";

interface DiffPreviewProps {
  oldText: string;
  newText: string;
  onAccept: () => void;
  onReject: () => void;
}

export function DiffPreview({ oldText, newText, onAccept, onReject }: DiffPreviewProps) {
  return (
    <AnimatePresence>
      {(oldText || newText) && (
        <motion.div 
          className="surface space-y-2 rounded-2xl p-4 text-[15px] shadow-md border-accent/20"
          initial={{ opacity: 0, y: -10, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -10, height: 0 }}
          transition={{ type: "spring", bounce: 0, duration: 0.4 }}
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-accent mb-2">AI Diff Preview</div>
          <div className="rounded-xl bg-danger/10 p-3 text-danger/80">
            <del className="no-underline text-danger line-through opacity-70">{oldText || "(empty)"}</del>
          </div>
          <div className="rounded-xl bg-success/10 p-3 text-success/90">
            <ins className="no-underline">{newText || "(empty)"}</ins>
          </div>
          <div className="flex gap-2 pt-2">
            <button className="rounded-xl bg-success px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-success/90" onClick={onAccept}>
              Accept AI Change
            </button>
            <button className="rounded-xl bg-bgTertiary text-textSecondary px-4 py-2 text-sm font-medium hover:bg-bgSecondary shadow-sm hover:text-textPrimary" onClick={onReject}>
              Discard
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
