"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store/app-store";
import { useNotes } from "@/lib/db/use-notes";
import { flushDrafts } from "@/lib/db/drafts";
import { searchNotes } from "@/lib/db/search";
import { quickNote, reportError } from "@/lib/store/workspace";

export function CommandPalette({ onHistory }: { onHistory: () => void }) {
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const active = useAppStore((s) => s.activeNoteId);
  const { notes, byId } = useNotes();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const term = query.trim();
  const [matches, setMatches] = useState<{ term: string; notes: typeof notes; ids: string[] }>();
  const pending = Boolean(term && (matches?.term !== term || matches.notes !== notes));
  const items = useRef<HTMLUListElement>(null);
  useEffect(() => { void flushDrafts().catch(() => {}); }, []);
  useEffect(() => searchNotes(term, notes, (ids) => setMatches({ term, notes, ids })), [term, notes]);
  const results = useMemo(() => {
    if (pending) return [];
    const found = term ? matches?.ids.flatMap((id) => byId.get(id) ?? []) ?? [] : notes.slice(0, 6);
    const rows = found.map((n) => ({
      id: n.id, title: n.title || "Untitled note", snippet: n.body.slice(0, 120),
    }));
    if (/^(quick|new|create)( note)?$/i.test(term)) {
      rows.unshift({ id: "", title: "Quick Note", snippet: "Create a new note with timestamp title" });
    }
    if (active && byId.has(active) && /^(version )?history$/i.test(term)) {
      rows.unshift({ id: "", title: "Version history", snippet: "Review earlier drafts of this note" });
    }
    return rows;
  }, [active, term, pending, matches, notes, byId]);
  const index = Math.max(0, Math.min(cursor, results.length - 1));
  useEffect(() => {
    items.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index, results]);
  function select(result: (typeof results)[number]) {
    setOpen(false);
    if (!result.id) {
      if (result.title === "Version history") {
        void flushDrafts().then(onHistory).catch(() => reportError());
      } else void quickNote();
      return;
    }
    useAppStore.getState().setActiveTagFilter(null);
    useAppStore.getState().setActiveNote(result.id);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog" aria-label="Search notes" aria-modal="true"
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
              role="combobox" aria-label="Search notes and commands"
              aria-controls="search-results" aria-expanded="true" aria-autocomplete="list"
              aria-activedescendant={results.length ? "result-" + index : undefined}
              onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || !results.length) return;
                if (event.key === "Enter") {
                  event.preventDefault();
                  select(results[index]);
                }
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setCursor((index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
                }
              }}
            />
            <div className="mt-3 max-h-[50vh] overflow-auto pr-1" aria-busy={pending}>
              {results.length === 0 ? (
                <div className="p-5 text-center text-[15px] font-medium text-textSecondary">{pending ? "Searching…" : "No matches found. Try a different query."}</div>
              ) : (
                <ul role="listbox" id="search-results" aria-label="Matches" className="space-y-1 mt-2" ref={items}>
                  {results.map((result, position) => (
                    <motion.li
                      key={result.id}
                      role="option" id={"result-" + position} aria-selected={index === position}
                      className={cursor !== 0 && index === position ? "rounded-2xl bg-bgTertiary" : ""}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                    >
                      <button
                        className="w-full rounded-2xl px-4 py-3 text-left hover:bg-bgTertiary/70 transition-all duration-200"
                        onClick={() => select(result)}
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
