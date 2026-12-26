"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Plus, Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useAppStore } from "@/lib/store/app-store";
import { useNotes } from "@/lib/db/use-notes";
import { flushDrafts } from "@/lib/db/drafts";
import { searchNotes } from "@/lib/db/search";
import { quickNote } from "@/lib/store/workspace";

export function CommandPalette() {
  const { notes, byId } = useNotes();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const term = query.trim();
  const [matches, setMatches] = useState<{ term: string; notes: typeof notes; ids: string[] }>();
  const pending = Boolean(term && (matches?.term !== term || matches.notes !== notes));
  const items = useRef<HTMLDivElement>(null);
  const close = () => useAppStore.getState().setCommandPaletteOpen(false);
  useEffect(() => { void flushDrafts().catch(() => {}); }, []);
  useEffect(() => searchNotes(term, notes, (ids) => setMatches({ term, notes, ids })), [term, notes]);
  const results = useMemo(() => {
    if (pending) return [];
    const found = term ? matches?.ids.flatMap((id) => byId.get(id) ?? []) ?? [] : notes.slice(0, 8);
    const rows = found.map((n) => ({
      id: n.id, title: n.title || "Untitled note", detail: n.body.slice(0, 140),
    }));
    if (!term || /^(quick|new|create)( note)?$/i.test(term)) {
      rows.unshift({ id: "", title: "Quick note", detail: "Create a timestamped note" });
    }
    return rows;
  }, [term, pending, matches, notes, byId]);
  const index = Math.max(0, Math.min(cursor, results.length - 1));
  useEffect(() => {
    items.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index, results]);
  function select(id: string) {
    if (!id) { close(); void quickNote(); return; }
    useAppStore.getState().setActiveTagFilter(null);
    useAppStore.getState().setActiveNote(id);
  }
  return (
    <Dialog label="Search notes" className="search-dialog" onClose={close}>
      <div className="search-input">
        <Search size={20} />
        <input data-focus placeholder="Search notes or type “quick note”" aria-label="Search notes and commands"
          role="combobox" aria-controls="search-results" aria-expanded="true" aria-autocomplete="list"
          aria-activedescendant={results.length ? "result-" + index : undefined}
          value={query} onChange={(event) => { setQuery(event.target.value); setCursor(0); }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || !results.length) return;
            if (event.key === "Enter") {
              event.preventDefault();
              select(results[index].id);
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setCursor((index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
            }
          }} />
        <button className="icon-btn" aria-label="Close search" onClick={close}><X /></button>
      </div>
      <div className="menu-list results" id="search-results" ref={items} role="listbox" aria-label="Matches" aria-busy={pending}>
        {results.map(({ id, title, detail }, i) => (
          <button id={"result-" + i} key={id} role="option" aria-selected={i === index} tabIndex={-1}
            onClick={() => select(id)}>
            {id ? <FileText /> : <Plus />}
            <span>{title}<small>{detail}</small></span>
          </button>
        ))}
      </div>
      {!results.length && <p className="dialog-content muted" role="status">
        {pending ? "Searching notes…" : "No matching notes. Try a shorter phrase."}
      </p>}
    </Dialog>
  );
}
