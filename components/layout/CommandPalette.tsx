"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store/app-store";
import { useNotes } from "@/lib/db/use-notes";
import { rebuildSearchIndex, searchNotes } from "@/lib/db/search";

// Debounce utility
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
  let timeout: NodeJS.Timeout | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((...args: any[]) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  }) as T;
}

export function CommandPalette() {
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const setActiveNote = useAppStore((s) => s.setActiveNote);
  const { notes, createNote } = useNotes();
  const [query, setQuery] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const debouncedRebuildRef = useRef(debounce((notes: any[]) => rebuildSearchIndex(notes), 1000));

  useEffect(() => {
    debouncedRebuildRef.current(notes);
  }, [notes]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setOpen]);

  const results = useMemo(() => {
    if (!query) {
      return notes.slice(0, 6).map((n) => ({ id: n.id, title: n.title, snippet: n.body.slice(0, 120) }));
    }
    
    // Check if query matches a command
    const lowerQuery = query.toLowerCase();
    if (lowerQuery.includes("quick note") || lowerQuery.includes("new note") || lowerQuery.includes("create note")) {
      return [{
        id: "quick-note-command",
        title: "Quick Note",
        snippet: "Create a new note with timestamp title",
        isCommand: true
      }];
    }
    
    return searchNotes(query);
  }, [query, notes]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/10 backdrop-blur-sm p-4 pt-[10vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="surface w-full max-w-2xl rounded-3xl p-3 shadow-2xl bg-bgPrimary/95 backdrop-blur-2xl"
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: "spring", bounce: 0, duration: 0.5 }}
            onClick={(event) => event.stopPropagation()}
          >
            <input
              autoFocus
              className="w-full rounded-2xl border-none bg-bgTertiary/50 px-5 py-4 text-[16px] placeholder:text-textSecondary/50 outline-none focus:ring-2 focus:ring-accent/50 transition-shadow"
              placeholder="Search notes and commands..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="mt-3 max-h-[50vh] overflow-auto pr-1">
              {results.length === 0 ? (
                <div className="p-5 text-center text-[15px] font-medium text-textSecondary">No matches found. Try a different query.</div>
              ) : (
                <ul className="space-y-1 mt-2">
                  {results.map((result) => (
                    <motion.li 
                      key={result.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                    >
                      <button
                        className="w-full rounded-2xl px-4 py-3 text-left hover:bg-bgTertiary/70 transition-all duration-200"
                        onClick={async () => {
                          if ('isCommand' in result && result.isCommand) {
                            // Handle quick note command
                            const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            const title = `Quick Note - ${timestamp}`;
                            const id = await createNote(title);
                            setActiveNote(id);
                          } else {
                            setActiveNote(result.id);
                          }
                          setOpen(false);
                        }}
                      >
                        <div className="text-sm font-medium">{result.title}</div>
                        <div className="caption truncate">{result.snippet}</div>
                      </button>
                    </motion.li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
