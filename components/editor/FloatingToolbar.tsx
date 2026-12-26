"use client";

import {
  Bold, Italic, Underline, Strikethrough,
  Heading1, Heading2, Heading3,
  List, ListOrdered, CheckSquare,
  Quote, Code, FileCode2, Minus, Link, Sparkles
} from "lucide-react";

export type FormatType =
  | "bold" | "italic" | "underline" | "strikethrough"
  | "h1" | "h2" | "h3"
  | "list-bullet" | "list-number" | "checklist"
  | "quote" | "code" | "codeblock" | "codeblock-diff"
  | "link" | "divider";

interface FloatingToolbarProps {
  onAskAI: () => void;
  onFormat: (format: FormatType) => void;
  disabled?: boolean;
}

function Button({ format, onFormat, icon: Icon, title }: {
  format: FormatType;
  onFormat: FloatingToolbarProps["onFormat"];
  icon: React.ElementType;
  title: string;
}) {
  return (
    <button
      type="button"
      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-bgTertiary text-textSecondary hover:text-textPrimary transition-colors"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onFormat(format)}
      title={title}
      aria-label={title}
    >
      <Icon size={14} />
    </button>
  );
}

const Divider = () => <div className="w-[1px] h-4 bg-border mx-1" />;

export function FloatingToolbar({ onAskAI, onFormat, disabled }: FloatingToolbarProps) {
  return (
    <div className="surface z-10 flex flex-wrap items-center gap-1 rounded-xl p-1.5 text-xs shadow-sm border border-border bg-bgSecondary/90 backdrop-blur-md transition-all">
      <Button onFormat={onFormat} format="bold" icon={Bold} title="Bold" />
      <Button onFormat={onFormat} format="italic" icon={Italic} title="Italic" />
      <Button onFormat={onFormat} format="underline" icon={Underline} title="Underline" />
      <Button onFormat={onFormat} format="strikethrough" icon={Strikethrough} title="Strikethrough" />

      <Divider />

      <Button onFormat={onFormat} format="h1" icon={Heading1} title="Heading 1" />
      <Button onFormat={onFormat} format="h2" icon={Heading2} title="Heading 2" />
      <Button onFormat={onFormat} format="h3" icon={Heading3} title="Heading 3" />

      <Divider />

      <Button onFormat={onFormat} format="list-bullet" icon={List} title="Bullet List" />
      <Button onFormat={onFormat} format="list-number" icon={ListOrdered} title="Numbered List" />
      <Button onFormat={onFormat} format="checklist" icon={CheckSquare} title="Checklist" />
      <Button onFormat={onFormat} format="divider" icon={Minus} title="Divider" />

      <Divider />

      <Button onFormat={onFormat} format="quote" icon={Quote} title="Blockquote" />
      <Button onFormat={onFormat} format="code" icon={Code} title="Inline Code" />
      <Button onFormat={onFormat} format="codeblock" icon={FileCode2} title="Code Block (JS/TS)" />

      <button
        type="button"
        className="flex items-center gap-1 rounded-lg hover:bg-bgTertiary text-textSecondary hover:text-textPrimary transition-colors px-2 h-8"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onFormat("codeblock-diff")}
        aria-label="Diff Code Block"
        title="Diff Code Block"
      >
        <span className="font-mono text-[10px] font-bold">diff</span>
      </button>

      <Divider />

      <Button onFormat={onFormat} format="link" icon={Link} title="Link" />

      <div className="flex-grow" />

      <button
        type="button"
        className="flex max-h-8 items-center gap-1.5 rounded-lg bg-accent/10 hover:bg-accent/20 px-3 py-1.5 font-medium text-accent transition-colors disabled:opacity-50 disabled:pointer-events-none"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onAskAI}
        disabled={disabled}
      >
        <Sparkles size={14} className="fill-accent/20" /> Ask AI
      </button>
    </div>
  );
}
