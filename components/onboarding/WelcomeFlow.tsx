"use client";

import { ArrowUpRight, BookOpen, ClipboardList, ListChecks, PenLine } from "lucide-react";
import { useAppStore } from "@/lib/store/app-store";
import { useNotes } from "@/lib/db/use-notes";
import { newNote } from "@/lib/store/workspace";

const starters = [
  {
    title: "Checklist", icon: ListChecks,
    body: "- [ ] First task\n- [ ] Next task\n- [ ] Last task\n",
  },
  {
    title: "Meeting notes", icon: ClipboardList,
    body: "## Agenda\n\n- \n\n## Decisions\n\n- \n\n## Next steps\n\n- [ ] \n",
  },
  {
    title: "Markdown guide", icon: BookOpen,
    body: [
      "## Start writing", "",
      "Use **bold** or *italics* for emphasis. Try the formatting bar, then choose Preview.", "",
      "## Keep track", "",
      "- [x] Open a note", "- [ ] Add a #project tag", "- [ ] Pin this note to keep it at the top", "",
      "> Use Ctrl+K or Command+K to search your library.", "",
      "Open History to restore an earlier draft. Use Import & export to take your notes to another browser.",
    ].join("\n"),
  },
];

export function WelcomeFlow() {
  const { notes } = useNotes();
  const select = useAppStore((s) => s.setActiveNote);
  const recent = notes.slice(0, 3);

  return (
    <section className="start-screen">
      <div>
        <span className="paper-mark" aria-hidden="true"><PenLine size={30} strokeWidth={1.6} /></span>
        <h1>{notes.length ? "Continue writing" : "A blank page"}</h1>
        <p>{notes.length ? "Open a recent note or start a new one." : "Write in Markdown. Your notes save automatically in this browser."}</p>
        <button className="primary-btn" onClick={() => void newNote()}><PenLine />{notes.length ? "Start a new note" : "Write your first note"}</button>
        {recent.length > 0 && <h2>Recently edited</h2>}
        {recent.map((note) => (
          <button className="starter" key={note.id} onClick={() => select(note.id)}>
            <span>{note.title || "Untitled note"}</span><ArrowUpRight />
          </button>
        ))}
        <h2>Start with a template</h2>
        {starters.map(({ title, icon: Icon, body }) => (
          <button className="starter" key={title} onClick={() => void newNote(title, body)}>
            <Icon /><span>{title}</span><ArrowUpRight />
          </button>
        ))}
      </div>
    </section>
  );
}
