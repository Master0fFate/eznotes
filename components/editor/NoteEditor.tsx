"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import "katex/dist/katex.min.css";
import { useAI } from "@/lib/ai/use-ai";
import { useNotes } from "@/lib/db/use-notes";
import { useAppStore } from "@/lib/store/app-store";
import { extractTags } from "@/lib/utils/markdown";
import { exportNoteMarkdown } from "@/lib/utils/file-helpers";
import { FloatingToolbar, FormatType } from "./FloatingToolbar";
import { DiffPreview } from "./DiffPreview";
import { PenSquare, FileSearch, SplitSquareHorizontal, ChevronLeft, Download } from "lucide-react";

type Mode = "edit" | "preview" | "split";

export function NoteEditor() {
  const { notes, updateNote, debouncedUpdateNote } = useNotes();
  const { runChat, loading: aiLoading, error: aiError } = useAI();
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const setActiveNote = useAppStore((s) => s.setActiveNote);
  const [mode, setMode] = useState<Mode>("split");
  const [draft, setDraft] = useState("");
  const [diff, setDiff] = useState<{ oldText: string; newText: string }>({ oldText: "", newText: "" });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const activeNote = useMemo(() => notes.find((n) => n.id === activeNoteId) ?? null, [notes, activeNoteId]);
  const lastActiveNoteIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Only overwrite draft if we switch to a different note
    if (activeNote?.id !== lastActiveNoteIdRef.current) {
      setDraft(activeNote?.body ?? "");
      lastActiveNoteIdRef.current = activeNote?.id ?? null;
    }
  }, [activeNote?.id, activeNote?.body]);

  if (!activeNote) {
    return (
      <section className="flex h-full flex-col items-center justify-center rounded-2xl p-8 text-sm text-textSecondary opacity-70">
        <div className="h-16 w-16 mb-4 rounded-full bg-bgTertiary flex items-center justify-center">
          <PenSquare size={24} className="text-textSecondary" />
        </div>
        <p className="font-medium text-textPrimary">No note selected</p>
        <p className="mt-1">Select or create a note to start writing.</p>
      </section>
    );
  }

  async function saveBody(nextBody: string, description = "Edit note", useDebounce = false) {
    if (!activeNote) return;
    
    if (useDebounce) {
      debouncedUpdateNote(
        activeNote.id,
        {
          body: nextBody,
          tags: extractTags(nextBody),
        },
        description,
      );
    } else {
      await updateNote(
        activeNote.id,
        {
          body: nextBody,
          tags: extractTags(nextBody),
        },
        description,
      );
    }
  }

  const insertAtCursor = (before: string, after: string = "", defaultText: string = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = draft.substring(start, end) || defaultText;
    
    const newText = before + selectedText + after;
    const newDraft = draft.substring(0, start) + newText + draft.substring(end);
    
    setDraft(newDraft);
    void saveBody(newDraft);
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selectedText.length);
    }, 0);
  };

  const applyFormat = (format: FormatType) => {
    switch(format) {
      case "bold": insertAtCursor("**", "**", "bold text"); break;
      case "italic": insertAtCursor("*", "*", "italic text"); break;
      case "underline": insertAtCursor("<u>", "</u>", "underline text"); break;
      case "strikethrough": insertAtCursor("~~", "~~", "strikethrough text"); break;
      case "h1": insertAtCursor("\n# ", "\n", "Heading 1"); break;
      case "h2": insertAtCursor("\n## ", "\n", "Heading 2"); break;
      case "h3": insertAtCursor("\n### ", "\n", "Heading 3"); break;
      case "list-bullet": insertAtCursor("\n- ", "", "list item"); break;
      case "list-number": insertAtCursor("\n1. ", "", "list item"); break;
      case "checklist": insertAtCursor("\n- [ ] ", "", "task"); break;
      case "quote": insertAtCursor("\n> ", "", "quote"); break;
      case "code": insertAtCursor("`", "`", "code"); break;
      case "codeblock": insertAtCursor("\n```typescript\n", "\n```\n", "code"); break;
      case "codeblock-diff": insertAtCursor("\n```diff\n", "\n```\n", "+ added\n- removed"); break;
      case "link": insertAtCursor("[", "](url)", "link text"); break;
      case "divider": insertAtCursor("\n\n---\n\n", "", ""); break;
    }
  };

  return (
    <section className="flex flex-col h-full space-y-3">
      <div className="flex items-center justify-between w-full">
        <button 
          className="lg:hidden flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-textSecondary hover:text-textPrimary bg-bgTertiary/50 hover:bg-bgTertiary rounded-xl transition-all"
          onClick={() => setActiveNote(null)}
        >
          <ChevronLeft size={14} /> Back to notes
        </button>
        <div className="flex items-center gap-1.5 rounded-xl bg-bgTertiary/50 p-1.5 text-xs font-medium shadow-sm ml-auto">
          <button className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${mode === "edit" ? "bg-white dark:bg-bgSecondary text-textPrimary shadow" : "text-textSecondary hover:text-textPrimary"}`} onClick={() => setMode("edit")}><PenSquare size={14} /> Edit</button>
          <button className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${mode === "preview" ? "bg-white dark:bg-bgSecondary text-textPrimary shadow" : "text-textSecondary hover:text-textPrimary"}`} onClick={() => setMode("preview")}><FileSearch size={14} /> Preview</button>
          <button className={`hidden sm:flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${mode === "split" ? "bg-white dark:bg-bgSecondary text-textPrimary shadow" : "text-textSecondary hover:text-textPrimary"}`} onClick={() => setMode("split")}><SplitSquareHorizontal size={14} /> Split</button>
          <button 
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all text-textSecondary hover:text-textPrimary hover:bg-bgTertiary"
            onClick={() => activeNote && exportNoteMarkdown(activeNote.id)}
            title="Export as Markdown"
          >
            <Download size={14} />
          </button>
        </div>
      </div>

      <FloatingToolbar
        onFormat={applyFormat}
        onAskAI={async () => {
          const textarea = textareaRef.current;
          const start = textarea?.selectionStart ?? 0;
          const end = textarea?.selectionEnd ?? 0;
          const hasSelection = end > start;
          const selected = hasSelection ? draft.slice(start, end) : "";
          const source = hasSelection ? selected : draft;

          if (!source.trim()) return;

          const instruction = hasSelection
            ? "Rewrite the selected text for clarity while preserving meaning and markdown style. Return only the rewritten text."
            : "Rewrite this note for clarity and structure while preserving meaning and markdown style. Return only the rewritten note.";

          const reply = await runChat(
            [{ role: "user", content: `${instruction}\n\n---\n${source}` }],
            "rewrite",
          );

          if (!reply.trim()) return;

          const nextDraft = hasSelection
            ? `${draft.slice(0, start)}${reply}${draft.slice(end)}`
            : reply;

          setDiff({ oldText: draft, newText: nextDraft });
        }}
        disabled={!draft.trim() || aiLoading}
      />

      {aiError && <div className="rounded-lg border border-danger/20 bg-danger/5 p-2 text-xs text-danger">{aiError}</div>}

      <DiffPreview
        oldText={diff.oldText}
        newText={diff.newText}
        onAccept={async () => {
          setDraft(diff.newText);
          await saveBody(diff.newText, "Apply AI rewrite");
          setDiff({ oldText: "", newText: "" });
        }}
        onReject={() => setDiff({ oldText: "", newText: "" })}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={activeNote.id + mode}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`flex-grow grid gap-4 overflow-y-auto lg:overflow-hidden min-h-[50vh] lg:min-h-0 ${mode === "split" ? "xl:grid-cols-2 lg:grid-cols-2 grid-cols-1" : "grid-cols-1"}`}
        >
          {mode !== "preview" && (
            <textarea
              ref={textareaRef}
              className="h-full min-h-[300px] lg:min-h-0 w-full border-none resize-none outline-none bg-transparent p-4 text-[15px] leading-relaxed text-textPrimary placeholder:text-textSecondary/50 hover:bg-bgPrimary/30 focus:bg-bgPrimary/30 transition-colors rounded-2xl"
              value={draft}
              onChange={(event) => {
                const newDraft = event.target.value;
                setDraft(newDraft);
                // Use debounced save for typing
                void saveBody(newDraft, "Edit note", true);
              }}
              onBlur={() => void saveBody(draft)}
              placeholder="Write in Markdown..."
            />
          )}

          {mode !== "edit" && (
            <article className="prose prose-sm dark:prose-invert h-full max-w-none overflow-auto p-4 sm:p-6 bg-bgPrimary/30 rounded-2xl">
              <ReactMarkdown 
                remarkPlugins={[remarkGfm, remarkMath]} 
                rehypePlugins={[rehypeKatex]}
                components={{
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  code({ inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <SyntaxHighlighter
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        style={vscDarkPlus as any}
                        language={match[1]}
                        PreTag="div"
                        {...props}
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    )
                  }
                }}
              >
                {draft || "## Empty note\nStart typing in edit mode."}
              </ReactMarkdown>
            </article>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
