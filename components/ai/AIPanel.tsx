"use client";

import { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { attachment } from "./FileUploadZone";
import { withDraft } from "@/lib/db/drafts";
import { useAI } from "@/lib/ai/use-ai";
import { useNotes } from "@/lib/db/use-notes";
import { useAppStore } from "@/lib/store/app-store";
import { providers } from "@/lib/ai/provider-registry";
import { ChatMessage } from "./ChatMessage";
import { StreamingText } from "./StreamingText";
import { ProviderSelector } from "./ProviderSelector";
import { Sparkles, X, MessageSquare, FileText, Image as ImageIcon, SendHorizontal, Bold, Italic, Code2, Link2, List, Plus } from "lucide-react";

export function AIPanel() {
  const { notes, byId } = useNotes();
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const open = useAppStore((s) => s.aiPanelOpen);
  const setOpen = useAppStore((s) => s.setAIPanelOpen);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const conversation = useAppStore((s) => s.conversation);
  const appendMessage = useAppStore((s) => s.appendMessage);
  const clearConversation = useAppStore((s) => s.clearConversation);
  const mode = useAppStore((s) => s.aiMode);
  const setMode = useAppStore((s) => s.setAIMode);
  const settings = useAppStore((s) => s.settings);
  const [input, setInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [dragOverInput, setDragOverInput] = useState(false);
  const [contextId, setContextId] = useState<string | null>(null);
  const autoContextEnabled = Boolean(activeNoteId && contextId === activeNoteId);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionedNotes, setMentionedNotes] = useState<Set<string>>(new Set());

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { runChat, streamingText, loading, error, cancel } = useAI();
  const locked = preparing || loading;
  const activeNote = activeNoteId ? byId.get(activeNoteId) : undefined;

  function handleAttachedFile(file: File) {
    if (locked) return;
    setMessage("");
    setFile(file);
  }

  const activeProviderMeta = useMemo(
    () => providers.find((p) => p.id === settings.ai.defaultProvider),
    [settings.ai.defaultProvider],
  );

  const visionFallback = useMemo(() => {
    if (activeProviderMeta?.supportsVision) return null;

    const pricePriority = ["groq", "gemini", "openai", "anthropic", "openai-compatible"];
    const configuredVisionProvider = providers
      .filter((p) => p.supportsVision)
      .filter((p) => {
        const cfg = settings.ai.providers[p.id];
        return p.id === "ollama" || Boolean(cfg?.apiKey);
      })
      .sort((a, b) => pricePriority.indexOf(a.id) - pricePriority.indexOf(b.id))[0];

    return configuredVisionProvider?.name ?? null;
  }, [activeProviderMeta, settings.ai.providers]);

  function insertMention(noteId: string, noteTitle: string) {
    if (!inputRef.current || mentionQuery === null) return;
    const val = inputRef.current.value;
    const start = inputRef.current.selectionStart;

    // Find the @ before cursor
    const textBeforeCursor = val.slice(0, start);
    const atIndex = textBeforeCursor.lastIndexOf("@");
    if (atIndex === -1) return;

    const textAfterCursor = val.slice(start);
    const nextVal = textBeforeCursor.slice(0, atIndex) + `@${noteTitle} ` + textAfterCursor;

    setInput(nextVal);
    setMentionQuery(null);
    setMentionIndex(0);
    setMentionedNotes(prev => new Set(prev).add(noteId));

    // use timeout so it runs after re-render
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(atIndex + noteTitle.length + 2, atIndex + noteTitle.length + 2);
    }, 0);
  }

  const filteredMentions = useMemo(() => {
    if (mentionQuery === null || !notes) return [];

    // The query is the text from @ to cursor. We only want it if there's no space in it, or we split it by spaces maybe?
    // Let's just find the last @ to cursor text
    const q = mentionQuery.toLowerCase();
    return notes
      .filter(n => n.title && n.title.toLowerCase().includes(q))
      .slice(0, 5);
  }, [mentionQuery, notes]);

  function handleInputChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    const val = event.target.value;
    setInput(val);

    const start = event.target.selectionStart;
    const textBeforeCursor = val.slice(0, start);
    const lastAt = textBeforeCursor.lastIndexOf("@");

    if (lastAt !== -1) {
      const query = textBeforeCursor.slice(lastAt + 1);
      // only trigger mention if it contains no whitespaces
      if (!/\s/.test(query)) {
        setMentionQuery(query);
        setMentionIndex(0);
        return;
      }
    }
    setMentionQuery(null);
  }

  async function send() {
    if (locked || (!input.trim() && !file) || !hasHydrated) return;
    const ai = settings.ai;
    if (!activeProviderMeta || (activeProviderMeta.requiresKey && !ai.providers[ai.defaultProvider]?.apiKey?.trim())) {
      setMessage("Configure your provider API key in Settings to use AI features.");
      return;
    }
    if (mode === "ocr" && !activeProviderMeta.supportsVision) {
      setMessage("Choose a provider with image support first.");
      return;
    }
    setMessage("");
    setPreparing(true);
    const question = input.trim() || (mode === "ocr" ? "Read this image." : "Summarize this file.");
    try {
      const included = notes.filter((n) =>
        (autoContextEnabled && n.id === activeNoteId) ||
        (mentionedNotes.has(n.id) && input.includes("@" + n.title)));
      const text = [question, ...included.map((n) => {
        const current = withDraft(n);
        return "# " + (current.title || "Untitled note") + "\n" + current.body;
      })].join("\n\n");
      const content = file ? await attachment(file, text, activeProviderMeta.supportsVision) : text;
      if (!inputRef.current || useAppStore.getState().settings.ai !== ai) return;
      const reply = await runChat([...conversation, { role: "user", content }], mode);
      if (!reply || !inputRef.current || useAppStore.getState().settings.ai.defaultProvider !== ai.defaultProvider) return;
      appendMessage("user", question + (file ? "\n\nAttachment: " + file.name : ""));
      appendMessage("assistant", reply);
      setInput("");
      setFile(null);
      setMentionedNotes(new Set());
      setMentionQuery(null);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not read the file.");
    } finally { setPreparing(false); }
  }

  function formatInput(before: string, after = "", placeholder = "text") {
    const textarea = inputRef.current;
    if (!textarea) {
      setInput((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = input.slice(start, end) || placeholder;
    const next = `${input.slice(0, start)}${before}${selected}${after}${input.slice(end)}`;
    setInput(next);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  return (
    <AnimatePresence mode="wait">
      {open && (
        <motion.aside
          layout
          role="complementary" aria-label="AI Assistant"
          className="surface flex flex-col fixed top-[4.5rem] bottom-[5rem] md:top-[5rem] right-2 z-30 w-[360px] max-w-[calc(100vw-1rem)] rounded-3xl p-4 shadow-lg lg:static lg:inset-auto lg:h-full lg:min-h-0 lg:w-full lg:shadow-sm"
          initial={{ opacity: 0, x: 50, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 50, scale: 0.95 }}
          transition={{ type: "spring", bounce: 0, duration: 0.5 }}
        >
          <motion.div layout="position" className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2 text-accent">
              <Sparkles size={18} className="fill-accent/20" />
              AI Assistant
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-textSecondary hover:bg-bgTertiary hover:text-textPrimary transition-colors"
                onClick={() => {
                  clearConversation();
                  cancel();
                  setMessage("");
                  setContextId(null);
                  setMentionedNotes(new Set());
                  setMentionQuery(null);
                  setInput("");
                  setFile(null);
                }}
              >
                New Session
              </button>
              <button
                className="rounded-full p-1.5 hover:bg-bgTertiary text-textSecondary transition-colors"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
          </motion.div>

          <div className="mb-4">
            <ProviderSelector />
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-bgTertiary/40 p-1.5 rounded-2xl mb-4 border border-border/50">
            <button
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all ${mode === "chat" ? "bg-accent text-white shadow-md scale-[1.02]" : "text-textSecondary hover:bg-bgSecondary/60 hover:text-textPrimary"}`}
              onClick={() => setMode("chat")}
            >
              <MessageSquare size={14} /> Chat
            </button>
            <button
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all ${mode === "meetingMinutes" ? "bg-accent text-white shadow-md scale-[1.02]" : "text-textSecondary hover:bg-bgSecondary/60 hover:text-textPrimary"}`}
              onClick={() => setMode("meetingMinutes")}
            >
              <FileText size={14} /> Minutes
            </button>
            <button
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all ${mode === "ocr" ? "bg-accent text-white shadow-md scale-[1.02]" : "text-textSecondary hover:bg-bgSecondary/60 hover:text-textPrimary"}`}
              onClick={() => setMode("ocr")}
            >
              <ImageIcon size={14} /> Vision
            </button>
          </div>

          {mode === "ocr" && !activeProviderMeta?.supportsVision && (
            <div className="mb-4 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
              Selected provider lacks vision support.
              {visionFallback ? ` Suggested provider: ${visionFallback}.` : " Configure a vision-capable provider."}
            </div>
          )}

          <div className="flex-grow min-h-0 space-y-3 overflow-auto pr-1">
            {conversation.length === 0 && (
              <div className="rounded-xl border border-dashed border-border bg-transparent p-5 text-center flex flex-col items-center gap-2">
                <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center text-accent mb-1">
                  <Sparkles size={20} />
                </div>
                <p className="text-sm font-medium text-textPrimary">How can I help?</p>
                <p className="text-xs text-textSecondary">Upload a file, ask a question, or let me draft something for you.</p>
              </div>
            )}
            {conversation.map((message, index) => (
              <ChatMessage key={`${message.role}-${index}`} role={message.role} content={message.content} />
            ))}
            {loading && <StreamingText text={streamingText} loading={loading} />}
            {(message || error) && <div role="alert" className="text-xs text-danger rounded-lg bg-danger/10 p-2">{message || error}</div>}
          </div>

          <div
            className={`mt-4 pt-2 relative flex flex-col rounded-2xl transition-colors ${dragOverInput ? "bg-accent/5 ring-2 ring-accent/30" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOverInput(true);
            }}
            onDragLeave={() => setDragOverInput(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOverInput(false);
              const file = event.dataTransfer.files?.[0];
              if (file) handleAttachedFile(file);
            }}
          >
            {activeNote && (
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-textSecondary">Context:</span>
                  <button
                    aria-label={"Include " + (activeNote.title || "Untitled")}
                    aria-pressed={autoContextEnabled}
                    onClick={() => setContextId(autoContextEnabled ? null : activeNoteId)}
                    className={`flex items-center gap-1 max-w-[150px] px-2 py-0.5 rounded-full transition-colors ${
                      autoContextEnabled
                        ? "bg-accent/10 text-accent hover:bg-accent/20"
                        : "bg-bgTertiary text-textSecondary hover:bg-bgSecondary/80 hover:text-textPrimary line-through opacity-70"
                    }`}
                  >
                    <FileText size={12} className="shrink-0" />
                    <span className="truncate font-medium">{activeNote.title || "Untitled"}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mb-2 flex items-center gap-1 rounded-xl border border-border/60 bg-bgSecondary/60 p-1">
              <button type="button" onMouseDown={(event) => { event.preventDefault(); formatInput("**", "**", "bold"); }} className="rounded-lg p-2 text-textSecondary hover:bg-bgTertiary hover:text-textPrimary" title="Bold"><Bold size={14} /></button>
              <button type="button" onMouseDown={(event) => { event.preventDefault(); formatInput("*", "*", "italic"); }} className="rounded-lg p-2 text-textSecondary hover:bg-bgTertiary hover:text-textPrimary" title="Italic"><Italic size={14} /></button>
              <button type="button" onMouseDown={(event) => { event.preventDefault(); formatInput("`", "`", "code"); }} className="rounded-lg p-2 text-textSecondary hover:bg-bgTertiary hover:text-textPrimary" title="Inline code"><Code2 size={14} /></button>
              <button type="button" onMouseDown={(event) => { event.preventDefault(); formatInput("[", "](https://)", "link"); }} className="rounded-lg p-2 text-textSecondary hover:bg-bgTertiary hover:text-textPrimary" title="Link"><Link2 size={14} /></button>
              <button type="button" onMouseDown={(event) => { event.preventDefault(); formatInput("\n- ", "", "item"); }} className="rounded-lg p-2 text-textSecondary hover:bg-bgTertiary hover:text-textPrimary" title="List"><List size={14} /></button>
            </div>
            <div className="relative w-full shadow-inner rounded-2xl">
              {mentionQuery !== null && filteredMentions.length > 0 && (
                <div className="absolute left-0 right-0 sm:right-auto sm:w-[260px] bottom-full mb-2 bg-bgPrimary border border-border/60 rounded-xl shadow-xl overflow-hidden z-[40]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-textSecondary px-3 py-2 bg-bgSecondary/40">
                    Mention Note
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {filteredMentions.map((n, idx) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => insertMention(n.id, n.title)}
                        className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm transition-colors ${
                          idx === mentionIndex ? "bg-accent/10 text-accent font-medium/20" : "hover:bg-bgTertiary text-textPrimary"
                        }`}
                      >
                        <FileText size={14} className={idx === mentionIndex ? "text-accent" : "text-textSecondary"} />
                        <span className="truncate text-left">{n.title || "Untitled"}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <textarea
                ref={inputRef}
                aria-label="Message"
                readOnly={locked}
                className="w-full min-h-[100px] resize-none rounded-2xl border-2 border-border/50 bg-bgTertiary/30 p-4 pr-24 text-sm text-textPrimary focus:border-accent/50 focus:bg-bgSecondary outline-none transition-all placeholder:text-textSecondary/70 block"
                value={input}
                onChange={handleInputChange}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing || locked) return;
                  if (mentionQuery !== null && filteredMentions.length > 0) {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setMentionIndex(i => Math.min(i + 1, filteredMentions.length - 1));
                      return;
                    }
                    if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setMentionIndex(i => Math.max(i - 1, 0));
                      return;
                    }
                    if (event.key === "Enter" || event.key === "Tab") {
                      event.preventDefault();
                      insertMention(filteredMentions[mentionIndex].id, filteredMentions[mentionIndex].title);
                      return;
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setMentionQuery(null);
                      return;
                    }
                  }

                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    if (!input.trim() && !file) return;
                    void send();
                  }
                }}
                placeholder={
                  mode === "meetingMinutes"
                    ? "Paste transcript to generate structured minutes..."
                    : mode === "ocr"
                      ? "Ask to extract text from image..."
                      : "Type @ to mention a note, or message AI... (Shift+Enter for new line)"
                }
              />
            </div>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".md,.txt,.csv,image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  handleAttachedFile(file);
                  event.currentTarget.value = "";
                }
              }}
            />
            <button
              type="button"
              className="absolute right-12 bottom-3 grid h-8 w-8 place-items-center rounded-full bg-bgSecondary text-textSecondary shadow-sm transition-all hover:bg-bgTertiary hover:text-textPrimary"
              onClick={() => fileInputRef.current?.click()}
              title="Attach text or image"
              disabled={locked}
            >
              <Plus size={18} />
            </button>
            <button
              className={`absolute right-3 bottom-3 rounded-xl p-2 transition-all ${(input.trim() || file) && hasHydrated ? "bg-accent text-white shadow-md hover:scale-105" : "bg-bgTertiary text-textSecondary"}`}
              onClick={() => void send()}
              disabled={locked || (!input.trim() && !file) || !hasHydrated}
              title={hasHydrated ? "Send" : "Loading settings..."}
            >
              <SendHorizontal size={18} className={input.trim() ? "translate-x-[-1px]" : ""} />
            </button>
          </div>
          {file && <div className="mt-2 text-xs font-medium text-accent flex items-center gap-1">
            <span className="truncate">Attached: {file.name}</span>
            <button disabled={locked} aria-label="Remove attachment" onClick={() => setFile(null)}><X size={14} /></button>
          </div>}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
