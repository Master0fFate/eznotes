"use client";

import dynamic from "next/dynamic";
import { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import { Columns2, Download, History as HistoryIcon, Pin, X } from "lucide-react";
import { useAI } from "@/lib/ai/use-ai";
import { useNotes } from "@/lib/db/use-notes";
import { type NoteRecord } from "@/lib/db/schema";
import { updateNote } from "@/lib/db/notes";
import { editNote, flushNote, useDraft, withDraft } from "@/lib/db/drafts";
import { useAppStore } from "@/lib/store/app-store";
import { reportError, useMedia } from "@/lib/store/workspace";
import { exportNoteMarkdown } from "@/lib/utils/file-helpers";
import { StatusBar } from "@/components/layout/StatusBar";
import { WelcomeFlow } from "@/components/onboarding/WelcomeFlow";
import { FloatingToolbar, formatSelection, type Format } from "./FloatingToolbar";
import { DiffPreview } from "./DiffPreview";
import { History } from "./History";

const Markdown = dynamic(() => import("./Markdown").then((m) => m.Markdown), {
  loading: () => <p role="status">Opening preview…</p>,
});
type Mode = "edit" | "preview" | "split";

export function NoteEditor() {
  const { byId, ready } = useNotes();
  const id = useAppStore((s) => s.activeNoteId);
  const note = id ? byId.get(id) : undefined;
  if (!ready) return <p className="loading" role="status">Opening your library…</p>;
  return note ? <Editor key={note.id} note={note} /> : <WelcomeFlow />;
}

function Editor({ note }: { note: NoteRecord }) {
  const { id } = note;
  const draft = useDraft(id);
  const { body, title } = withDraft(note);
  // Defer Markdown parsing while typing. A checkbox in the preview needs its
  // new value during the same change event, even with a long note.
  const [writing, setWriting] = useState(false);
  const deferred = useDeferredValue(body);
  const preview = writing ? deferred : body;
  const [history, setHistory] = useState(false);
  const [view, setView] = useState<Mode>("edit");
  const [diff, setDiff] = useState<{ oldText: string; newText: string } | null>(null);
  const [notice, setNotice] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const titleField = useRef<HTMLInputElement>(null);
  const { runChat, loading, error, cancel } = useAI();
  const hasSidebar = useAppStore((s) => s.sidebarOpen);
  const hasAssistant = useAppStore((s) => s.aiPanelOpen);
  const wide = useMedia("(min-width: 760px)");
  const room = useMedia("(min-width: 980px)");
  const docked = useMedia("(min-width: 1120px)");
  const spacious = useMedia("(min-width: 1320px)");
  const split = wide && (!hasSidebar || room) && (!hasAssistant || !docked || spacious);
  const mode = view === "split" && !split ? "edit" : view;

  useEffect(() => {
    if (!titleField.current?.value) titleField.current?.focus();
    return () => { void flushNote(id).catch(() => {}); };
  }, [id]);

  const toggleTask = useCallback((before: string, after: string) => {
    setWriting(false);
    if (withDraft(note).body === before) editNote(id, { body: after }, "Updated checklist");
  }, [note, id]);

  function format(action: Format) {
    const field = textarea.current;
    if (!field) return;
    const next = formatSelection(body, field.selectionStart, field.selectionEnd, action);
    editNote(id, { body: next.body }, "Formatted text");
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(next.start, next.end);
    });
  }

  async function rewrite() {
    const field = textarea.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selection = start !== end;
    const source = selection ? body.slice(start, end) : body;
    if (!source.trim()) return;
    setNotice("");
    const reply = await runChat([{
      role: "user", content: "Rewrite for clarity. Keep the meaning and Markdown. Return only the revised text.\n\n" + source,
    }], "rewrite");
    if (!reply.trim()) return;
    if (withDraft(note).body !== body || textarea.current?.value !== body) {
      setNotice("The note changed. Request a new rewrite for the latest text.");
      return;
    }
    const after = selection ? body.slice(0, start) + reply + body.slice(end) : reply;
    setDiff({ oldText: body, newText: after });
  }

  const save = () => { void flushNote(id).catch(() => {}); };
  return (
    <section className={"editor " + mode} aria-label="Note editor"
      onKeyDown={(event) => {
        if (!event.metaKey && !event.ctrlKey) return;
        const key = event.key.toLowerCase();
        if (key === "s") { event.preventDefault(); save(); }
        if (event.target !== textarea.current || event.altKey || event.shiftKey) return;
        const shortcuts: Record<string, Format> = { b: "bold", i: "italic", u: "underline" };
        if (shortcuts[key]) { event.preventDefault(); format(shortcuts[key]); }
      }}>
      <div className="editor-top">
        <div className="editor-controls">
          <div className="modes" role="group" aria-label="Editor mode">
            <button aria-pressed={mode === "edit"} onClick={() => setView("edit")}>Edit</button>
            <button aria-pressed={mode === "preview"} onClick={() => setView("preview")}>Preview</button>
            {split && <button aria-pressed={mode === "split"} onClick={() => setView("split")}><Columns2 size={14} />Split</button>}
          </div>
          <div className="note-actions">
            <button className="icon-btn" title={note.pinned ? "Unpin note" : "Pin note"} aria-pressed={note.pinned}
              aria-label={note.pinned ? "Unpin note" : "Pin note"}
              onClick={() => void updateNote(id, { pinned: !note.pinned }).catch(() => reportError())}><Pin /></button>
            <button className="icon-btn" title="Version history" aria-label="Version history"
              onClick={() => void flushNote(id).then(() => setHistory(true)).catch(() => reportError())}><HistoryIcon /></button>
            <button className="icon-btn" title="Export Markdown" aria-label="Export Markdown"
              onClick={() => void exportNoteMarkdown(id).catch(() => reportError("Could not export this note."))}><Download /></button>
          </div>
        </div>
        <input ref={titleField} aria-label="Note title" className="note-title" value={title} placeholder="Untitled note"
          onChange={(e) => editNote(id, { title: e.target.value }, "Renamed note")} onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); setView("edit"); requestAnimationFrame(() => textarea.current?.focus()); }
          }} />
        {mode !== "preview" && <FloatingToolbar onFormat={format} onAskAI={rewrite} disabled={!body.trim() || loading} />}
        {loading && <div className="inline-status">Rewriting… <button onClick={cancel}>Stop</button></div>}
        {error && <div className="inline-status danger" role="alert">{error}</div>}
        {notice && <div className="inline-status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
      </div>
      <div className="writing-panes">
        {mode !== "preview" && <textarea ref={textarea} className="writing-field" aria-label="Note text"
          value={body} placeholder="Start writing here…" spellCheck
          onFocus={() => setWriting(true)} onBlur={() => { setWriting(false); save(); }}
          onChange={(e) => editNote(id, { body: e.target.value })} />}
        {mode !== "edit" && <article className="reading-pane" aria-label="Markdown preview" tabIndex={0}>
          {preview ? <Markdown body={preview} onChange={toggleTask} /> : <p className="muted">Write some text in Edit to preview it here.</p>}
        </article>}
      </div>
      <StatusBar body={deferred} updatedAt={draft?.savedAt ?? note.updatedAt}
        pending={Boolean(draft && !draft.savedAt)} error={draft?.error} />
      {history && <History id={id} body={body} close={() => setHistory(false)}
        restore={(text) => {
          editNote(id, { body: text }, "Restored version");
          save();
          setHistory(false);
        }} />}
      {diff && <DiffPreview oldText={diff.oldText} newText={diff.newText} onReject={() => setDiff(null)}
        onAccept={() => {
          if (body === diff.oldText) {
            editNote(id, { body: diff.newText }, "Applied rewrite");
            save();
          } else setNotice("The note changed. Request another rewrite.");
          setDiff(null);
        }} />}
    </section>
  );
}
