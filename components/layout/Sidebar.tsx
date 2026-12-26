"use client";

import { newNote } from "@/lib/store/workspace";
import { PlusSquare } from "lucide-react";
import { motion } from "framer-motion";
import { NoteTree } from "@/components/sidebar/NoteTree";
import { TagList } from "@/components/sidebar/TagList";
import { TrashView } from "@/components/sidebar/TrashView";
import { ExportImport } from "@/components/sidebar/ExportImport";

export function Sidebar({ className = "" }: { className?: string }) {
  return (
    <motion.aside
      layout
      transition={{ type: "spring", bounce: 0, duration: 0.5 }}
      className={`surface flex h-full w-full flex-col gap-4 rounded-3xl p-4 lg:w-[240px] shadow-sm ${className}`}
    >
      <motion.button
        whileHover={{ scale: 1.02 }}
        transition={{ type: "spring", bounce: 0.4, duration: 0.4 }}
        className="flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-[15px] font-semibold text-white shadow-sm hover:bg-accent/90"
        onClick={() => void newNote("New note")}
      >
        <PlusSquare size={18} />
        New note
      </motion.button>
      <div className="space-y-3 mt-2 flex-grow overflow-y-auto pr-1">
        <NoteTree />
      </div>
      <div className="mt-auto border-t border-border/50 pt-4 space-y-1">
        <TagList />
        <TrashView />
        <ExportImport />
      </div>
    </motion.aside>
  );
}
