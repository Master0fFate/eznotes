"use client";

import { Heading1, CheckSquare, Code, Minus, MessageSquareQuote } from "lucide-react";

interface SlashCommandMenuProps {
  onInsert: (value: string) => void;
}

const commands = [
  { label: "Heading", icon: Heading1, value: "\n## " },
  { label: "Checklist", icon: CheckSquare, value: "\n- [ ] " },
  { label: "Code block", icon: Code, value: "\n```\n\n```\n" },
  { label: "Divider", icon: Minus, value: "\n---\n" },
  { label: "Callout", icon: MessageSquareQuote, value: "\n> [!NOTE]\n> " },
];

export function SlashCommandMenu({ onInsert }: SlashCommandMenuProps) {
  return (
    <div className="surface rounded-xl p-3 shadow-sm border border-border bg-bgSecondary/90 backdrop-blur-md">
      <div className="mb-3 text-[10px] uppercase tracking-wider font-semibold text-textSecondary px-1">Insert Block</div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:flex md:flex-wrap">
        {commands.map((command) => (
          <button
            key={command.label}
            className="flex items-center gap-2 rounded-lg hover:bg-bgTertiary text-textSecondary hover:text-textPrimary px-2.5 py-2 text-left text-xs font-medium transition-colors"
            onClick={() => onInsert(command.value)}
          >
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-bgPrimary border border-border/50">
              <command.icon size={12} className="text-textSecondary" />
            </div>
            {command.label}
          </button>
        ))}
      </div>
    </div>
  );
}
