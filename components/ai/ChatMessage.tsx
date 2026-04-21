"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, FileText } from "lucide-react";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
}

export function ChatMessage({ role, content }: ChatMessageProps) {
  const [copied, setCopied] = useState<"md" | "plain" | null>(null);

  const plainText = content
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```[a-zA-Z]*\n?|```/g, ""))
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/^>\s?/gm, "")
    .replace(/^#{1,6}\s?/gm, "")
    .trim();

  async function copy(value: string, mode: "md" | "plain") {
    await navigator.clipboard.writeText(value);
    setCopied(mode);
    window.setTimeout(() => setCopied(null), 1200);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 450, damping: 30 }}
      className={`rounded-2xl p-3 text-[15px] leading-relaxed shadow-sm ${role === "user" ? "bg-bgTertiary/80" : "bg-aiSurface/80 backdrop-blur-md"}`}
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs uppercase tracking-wide text-textSecondary">{role}</div>
        <div className="flex items-center gap-1">
          <div className="group relative">
            <button
              type="button"
              className="rounded-lg p-1.5 text-textSecondary transition-all hover:bg-bgTertiary hover:text-textPrimary"
              aria-label="Copy Markdown"
              onClick={() => void copy(content, "md")}
            >
              <Copy size={13} />
            </button>
            <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded-md bg-bgPrimary/95 px-2 py-1 text-[10px] text-textPrimary opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
              Copy Markdown
            </div>
          </div>
          <div className="group relative">
            <button
              type="button"
              className="rounded-lg p-1.5 text-textSecondary transition-all hover:bg-bgTertiary hover:text-textPrimary"
              aria-label="Copy Plain Text"
              onClick={() => void copy(plainText, "plain")}
            >
              <FileText size={13} />
            </button>
            <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded-md bg-bgPrimary/95 px-2 py-1 text-[10px] text-textPrimary opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
              Copy Plain Text
            </div>
          </div>
          {copied && <span className="text-[10px] text-accent">Copied {copied}</span>}
        </div>
      </div>
      <div className="prose prose-sm max-w-none dark:prose-invert">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
    </motion.div>
  );
}
