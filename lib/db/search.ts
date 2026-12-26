import type { NoteRecord } from "./schema";

type Reply = { serial: number; ids: string[] };
let worker: Worker | undefined;
let blocked = false;
let lastNotes: NoteRecord[] | undefined;
let request = 0;
let expire: number | undefined;

function release() {
  worker?.terminate();
  worker = undefined;
  lastNotes = undefined;
}

// There is only one search dialog. Warm the index when it opens, send a
// snapshot only when the library changes, and discard outdated responses.
export function searchNotes(query: string, notes: NoteRecord[], results: (ids: string[]) => void) {
  const serial = ++request;
  window.clearTimeout(expire);
  const local = async () => {
    if (!query.trim()) return;
    const { searchIndex } = await import("./search-index");
    if (serial === request) results(searchIndex(query, notes));
  };
  const fallback = () => {
    release();
    blocked = true;
    void local();
  };
  if (blocked) void local();
  else {
    try {
      worker ??= new Worker(new URL("./search.worker.ts", import.meta.url));
      worker.onerror = (error) => { error.preventDefault(); fallback(); };
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (data.serial === serial && serial === request) results(data.ids);
      };
      const snapshot = notes === lastNotes ? undefined : notes.map(({ id, title, body }) => ({ id, title, body }));
      worker.postMessage({ serial, query, notes: snapshot });
      lastNotes = notes;
    } catch {
      // Some browser privacy settings and site policies disable workers.
      fallback();
    }
  }
  return () => {
    request++;
    expire = window.setTimeout(release, 120000);
  };
}
