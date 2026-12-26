"use client";

import { memo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, FileText } from "lucide-react";

export const ChatMessage = memo(function ChatMessage({ role, content }: {
  role: "user" | "assistant"; content: string;
}) {
  const [notice, setNotice] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  async function copy(plain: boolean) {
    try {
      await navigator.clipboard.writeText(plain ? ref.current?.innerText ?? content : content);
      setNotice("Copied");
    } catch { setNotice("Select text to copy"); }
    window.setTimeout(() => setNotice(""), 1600);
  }
  return (
    <section className="message">
      <div>
        <strong>{role === "user" ? "You" : "Assistant"}</strong>
        <small role="status">{notice}</small>
        <button className="icon-btn" title="Copy Markdown" aria-label="Copy Markdown" onClick={() => void copy(false)}><Copy /></button>
        <button className="icon-btn" title="Copy plain text" aria-label="Copy plain text" onClick={() => void copy(true)}><FileText /></button>
      </div>
      <div ref={ref} className="markdown">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
          a: ({ href, children }) => <a target="_blank" rel="noopener noreferrer" href={href}>{children}</a>,
          input: ({ checked }) => <input type="checkbox" aria-label="Task" checked={Boolean(checked)} disabled />,
          img: ({ alt }) => <span>{alt || "Image"}</span>,
        }}>{content}</ReactMarkdown>
      </div>
    </section>
  );
});
