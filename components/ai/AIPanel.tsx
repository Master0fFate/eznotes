"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bold, Code, Italic, Link, List, MessageSquarePlus, Settings, Square, X } from "lucide-react";
import { useAI } from "@/lib/ai/use-ai";
import { providers } from "@/lib/ai/provider-registry";
import { useNotes } from "@/lib/db/use-notes";
import { withDraft } from "@/lib/db/drafts";
import { useAppStore } from "@/lib/store/app-store";
import { formatSelection, type Format } from "@/components/editor/FloatingToolbar";
import { ChatMessage } from "./ChatMessage";
import { FileUploadZone, attachment } from "./FileUploadZone";
import { StreamingText } from "./StreamingText";
import { ProviderSelector } from "./ProviderSelector";

const tools = [
  ["bold", Bold], ["italic", Italic], ["code", Code], ["link", Link], ["bullet", List],
] as const;

export function AIPanel() {
  const { notes, byId } = useNotes();
  const id = useAppStore((s) => s.activeNoteId);
  const note = id ? byId.get(id) : undefined;
  const mode = useAppStore((s) => s.aiMode);
  const ai = useAppStore((s) => s.settings.ai);
  const store = useAppStore.getState;
  const conversation = useAppStore((s) => s.conversation);
  const provider = providers.find((p) => p.id === ai.defaultProvider) ?? providers[0];
  const configured = !provider.requiresKey || Boolean(ai.providers[provider.id]?.apiKey?.trim());
  const { runChat, streamingText, loading, error, cancel } = useAI();
  const [input, setInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [context, setContext] = useState<string | null>(null);
  const [mentioned, setMentioned] = useState<string[]>([]);
  const [query, setQuery] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const [message, setMessage] = useState("");
  const [preparing, setPreparing] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const discussion = useRef<HTMLDivElement>(null);
  const locked = loading || preparing;
  const choices = query === null ? [] : notes.filter((n) => n.title && n.title.toLowerCase().includes(query.toLowerCase())).slice(0, 5);
  const selected = Math.min(choices.length - 1, cursor);

  useEffect(() => {
    const box = discussion.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [conversation, streamingText, error]);

  function place(text: string, start: number, end = start) {
    setInput(text);
    setQuery(null);
    requestAnimationFrame(() => {
      textarea.current?.focus();
      textarea.current?.setSelectionRange(start, end);
    });
  }

  function mention(index: number) {
    const target = choices[index];
    if (!target || !textarea.current) return;
    const end = textarea.current.selectionStart;
    const start = input.lastIndexOf("@", end);
    if (start < 0) return;
    const prefix = input.slice(0, start) + "@" + target.title + " ";
    place(prefix + input.slice(end), prefix.length);
    setMentioned((current) => Array.from(new Set([...current, target.id])));
  }

  function format(action: Format) {
    const field = textarea.current!;
    const next = formatSelection(input, field.selectionStart, field.selectionEnd, action);
    place(next.body, next.start, next.end);
  }

  async function send() {
    if (locked || (!input.trim() && !file) || !configured) return;
    setMessage("");
    setPreparing(true);
    const question = input.trim() || (mode === "ocr" ? "Read this image." : "Summarize this file.");
    try {
      const included = notes.filter((n) =>
        (id === n.id && context === id) || (mentioned.includes(n.id) && input.includes("@" + n.title)));
      const text = [question, ...included.map((n) => {
        const current = withDraft(n);
        return "# " + (current.title || "Untitled note") + "\n" + current.body;
      })].join("\n\n");
      const content = file ? await attachment(file, text, provider.supportsVision) : text;
      if (!textarea.current || store().settings.ai !== ai) return;
      const reply = await runChat([...conversation, { role: "user", content }], mode);
      if (!reply || !textarea.current || store().settings.ai.defaultProvider !== provider.id) return;
      store().appendMessage("user", question + (file ? "\n\nAttachment: " + file.name : ""));
      store().appendMessage("assistant", reply);
      setInput("");
      setFile(null);
      setMentioned([]);
      setQuery(null);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not read the file.");
    } finally { setPreparing(false); }
  }

  return (
    <aside className="assistant" aria-label="Assistant">
      <div className="assistant-heading">
        <h2>Assistant</h2>
        <button className="icon-btn" title="New chat" aria-label="New chat" disabled={locked}
          onClick={() => { store().clearConversation(); setMessage(""); setMentioned([]); setInput(""); setFile(null); setContext(null); setQuery(null); }}><MessageSquarePlus /></button>
        <button className="icon-btn" aria-label="Close assistant" onClick={() => store().setAIPanelOpen(false)}><X /></button>
      </div>
      <div className="assistant-settings">
        <ProviderSelector disabled={locked} />
        <button className="icon-btn" aria-label="Provider settings" title="Provider settings" onClick={() => store().setSettingsOpen(true)}><Settings /></button>
      </div>
      <div className="modes" role="group" aria-label="Assistant mode">
        {([["chat", "Chat"], ["meetingMinutes", "Minutes"], ["ocr", "Vision"]] as const).map(([key, title]) =>
          <button key={key} aria-pressed={mode === key} disabled={locked} onClick={() => store().setAIMode(key)}>{title}</button>
        )}
      </div>
      <div className="discussion" ref={discussion}>
        {!conversation.length && !locked && (
          <section className="chat-help">
            <h3>{mode === "ocr" ? "Read an image" : mode === "meetingMinutes" ? "Create meeting minutes" : "Ask about your notes"}</h3>
            <p>{mode === "ocr" ? "Attach a PNG, JPEG or WebP image to extract the text." :
              mode === "meetingMinutes" ? "Paste a transcript or attach a text file to extract decisions and tasks." :
              "Type @ to reference a note, or select the open note below. Your message and included material go to the selected provider."}</p>
          </section>
        )}
        {conversation.map((entry, i) => <ChatMessage key={i} {...entry} />)}
        {loading && <StreamingText text={streamingText} />}
        {!configured && <button className="outline-btn" onClick={() => store().setSettingsOpen(true)}>Set up {provider.name}</button>}
        {(message || error) && <p className="danger" role="alert">{message || error}</p>}
      </div>
      <div className="composer" onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
        e.preventDefault();
        if (!locked && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
      }}>
        {note && <label className="note-context">
          <input type="checkbox" checked={context === id} disabled={locked}
            onChange={(e) => setContext(e.target.checked ? id : null)} />
          <span>Include {note.title || "Untitled note"}</span>
        </label>}
        {file && <button disabled={locked} className="attachment" onClick={() => setFile(null)}>{file.name} <X size={14} /></button>}
        {choices.length > 0 && <div className="mentions menu-list">
          {choices.map((n, i) => <button key={n.id} aria-pressed={i === selected} onClick={() => mention(i)}>{n.title}</button>)}
        </div>}
        <textarea ref={textarea} aria-label="Message" value={input} placeholder="Write a message…" disabled={locked}
          onChange={(e) => {
            const value = e.target.value;
            setInput(value);
            setCursor(0);
            setQuery(value.slice(0, e.target.selectionStart).match(/(?:^|\s)@([^\s@]*)$/)?.[1] ?? null);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (choices.length) {
              if (e.key === "Escape") { e.preventDefault(); setQuery(null); return; }
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((selected + (e.key === "ArrowDown" ? 1 : -1) + choices.length) % choices.length);
                return;
              }
              if (e.key === "Enter") { e.preventDefault(); mention(selected); return; }
            }
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); }
          }} />
        <div className="composer-buttons">
          <FileUploadZone onFile={setFile} disabled={locked} />
          {tools.map(([action, Icon]) => <button className="icon-btn" key={action} aria-label={"Message " + action} title={action}
            disabled={locked} onMouseDown={(e) => e.preventDefault()} onClick={() => format(action)}><Icon /></button>)}
          {loading ? <button className="primary-btn" aria-label="Stop response" onClick={cancel}><Square size={14} /></button> :
            <button className="primary-btn" disabled={!configured || locked || (!input.trim() && !file)} onClick={() => void send()} aria-label="Send message"><ArrowUp /></button>}
        </div>
      </div>
    </aside>
  );
}
