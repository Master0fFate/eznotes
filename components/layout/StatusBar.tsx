"use client";

import { Check, HardDrive, LoaderCircle } from "lucide-react";
import { useMemo } from "react";
import { wordCount } from "@/lib/utils/markdown";

export function StatusBar({ body, updatedAt, pending, error }: {
  body: string; updatedAt: number; pending: boolean; error?: string;
}) {
  const count = useMemo(() => wordCount(body), [body]);
  const time = new Date(updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <footer className="statusbar">
      <span>{count} {count === 1 ? "word" : "words"}<span className="char-count"> · {body.length} characters</span></span>
      <span role="status" aria-live="polite">
        {error ? <><HardDrive /> Unsaved changes</> : pending ? <><LoaderCircle /> Saving…</> : <><Check /> Saved locally at {time}</>}
      </span>
    </footer>
  );
}
