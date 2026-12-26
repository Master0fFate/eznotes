"use client";

import { useState } from "react";
import {
  Bold, Italic, Underline, Strikethrough, Heading1, Heading2, Heading3, List, ListOrdered,
  ListChecks, Quote, Code, FileCode2, Minus, Link, TextQuote, FileDiff, Ellipsis, X,
} from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";

const formats = {
  bold: [Bold, "Bold", "**", "**", "bold text"],
  italic: [Italic, "Italic", "*", "*", "italic text"],
  underline: [Underline, "Underline", "<u>", "</u>", "underlined text"],
  strike: [Strikethrough, "Strikethrough", "~~", "~~", "deleted text"],
  h1: [Heading1, "Heading 1", "# ", "", "Heading"],
  h2: [Heading2, "Heading 2", "## ", "", "Heading"],
  h3: [Heading3, "Heading 3", "### ", "", "Heading"],
  bullet: [List, "Bullet list", "- ", "", "Item"],
  number: [ListOrdered, "Numbered list", "1. ", "", "Item"],
  check: [ListChecks, "Checklist", "- [ ] ", "", "Task"],
  quote: [Quote, "Blockquote", "> ", "", "Quote"],
  code: [Code, "Inline code", "`", "`", "code"],
  block: [FileCode2, "Code block", "```typescript\n", "\n```", "code"],
  diff: [FileDiff, "Diff block", "```diff\n", "\n```", "+ added\n- removed"],
  link: [Link, "Link", "[", "](https://)", "link text"],
  divider: [Minus, "Divider", "\n---\n", "", ""],
} as const;
export type Format = keyof typeof formats;
const common: Format[] = ["bold", "italic", "h2", "bullet", "check", "quote", "link", "code"];

export function formatSelection(body: string, start: number, end: number, action: Format) {
  const [, , prefix, suffix, placeholder] = formats[action];
  const block = ["h1", "h2", "h3", "bullet", "number", "check", "quote", "block", "diff", "divider"].includes(action);
  const line = block && start > 0 && body[start - 1] !== "\n" ? "\n" : "";
  const after = block && end < body.length && body[end] !== "\n" ? "\n" : "";
  const selected = body.slice(start, end) || placeholder;
  const before = body.slice(0, start) + line + prefix;
  return { body: before + selected + suffix + after + body.slice(end), start: before.length, end: before.length + selected.length };
}

export function FloatingToolbar({ onFormat, onAskAI, disabled }: {
  onFormat: (action: Format) => void; onAskAI: () => void; disabled: boolean;
}) {
  const [more, setMore] = useState(false);
  return (
    <div className="formatbar" role="group" aria-label="Formatting">
      {common.map((action) => {
        const [Icon, title] = formats[action];
        return (
          <button key={action} className={"icon-btn format-" + action}
            aria-label={title} title={title} onMouseDown={(e) => e.preventDefault()} onClick={() => onFormat(action)}>
            <Icon />
          </button>
        );
      })}
      <button className="icon-btn" aria-label="More formatting" title="More formatting" onClick={() => setMore(true)}>
        <Ellipsis />
      </button>
      <button className="text-btn rewrite" aria-label="Rewrite with assistant" title="Rewrite with assistant"
        disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onAskAI}>
        <TextQuote /> <span>Rewrite</span>
      </button>
      {more && <Dialog label="Formatting options" className="small-dialog" onClose={() => setMore(false)}>
        <div className="dialog-heading">
          <h2>Formatting</h2>
          <button className="icon-btn" aria-label="Close formatting" onClick={() => setMore(false)}><X /></button>
        </div>
        <div className="menu-list format-list">
          {(Object.keys(formats) as Format[]).map((action) => {
            const [Icon, title] = formats[action];
            return <button key={action} onClick={() => { setMore(false); onFormat(action); }}><Icon />{title}</button>;
          })}
        </div>
      </Dialog>}
    </div>
  );
}
