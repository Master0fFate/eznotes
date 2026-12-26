"use client";

import { Dialog } from "@/components/ui/Dialog";

export function DiffPreview({ oldText, newText, onAccept, onReject }: {
  oldText: string; newText: string; onAccept: () => void; onReject: () => void;
}) {
  return (
    <Dialog label="Review rewrite" className="rewrite-dialog" onClose={onReject}>
      <div className="dialog-heading"><h2>Review rewrite</h2></div>
      <div className="dialog-content compare">
        <section><h3>Original</h3><p>{oldText}</p></section>
        <section><h3>Proposed</h3><p>{newText}</p></section>
      </div>
      <div className="dialog-actions">
        <button className="text-btn" onClick={onReject}>Discard</button>
        <button className="primary-btn" onClick={onAccept}>Apply rewrite</button>
      </div>
    </Dialog>
  );
}
