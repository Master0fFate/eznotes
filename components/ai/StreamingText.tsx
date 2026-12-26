"use client";

export function StreamingText({ text }: { text: string }) {
  return <section className="stream" aria-busy="true">{text || "Waiting for a response…"}</section>;
}
