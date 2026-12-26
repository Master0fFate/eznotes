import MiniSearch from "minisearch";
import type { NoteRecord } from "./schema";

export type Document = Pick<NoteRecord, "id" | "title" | "body">;

const index = new MiniSearch<Document>({
  fields: ["title", "body"],
  searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 2 } },
});
const indexed = new Map<string, Document>();

// Only update entries whose searchable text changed. Reopened searches reuse
// the previous index, including when a backup restored older timestamps.
export function searchIndex(query: string, notes?: Document[]): string[] {
  if (notes) {
    const ids = new Set(notes.map((n) => n.id));
    for (const [id, doc] of indexed) {
      if (ids.has(id)) continue;
      index.remove(doc);
      indexed.delete(id);
    }
    for (const { id, title, body } of notes) {
      const previous = indexed.get(id);
      if (previous?.title === title && previous.body === body) continue;
      if (previous) index.remove(previous);
      const next = { id, title, body };
      index.add(next);
      indexed.set(id, next);
    }
  }
  if (!query.trim()) return [];
  return index.search(query.trim()).slice(0, 40).map(({ id }) => String(id));
}
