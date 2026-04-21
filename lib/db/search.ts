import MiniSearch from "minisearch";
import { NoteRecord } from "./schema";

export interface SearchResult {
  id: string;
  title: string;
  snippet: string;
}

let index = new MiniSearch<{ id: string; title: string; body: string }>({
  fields: ["title", "body"],
  storeFields: ["title", "body"],
  searchOptions: { fuzzy: 0.2, prefix: true },
});

export function rebuildSearchIndex(notes: NoteRecord[]) {
  index = new MiniSearch({
    fields: ["title", "body"],
    storeFields: ["title", "body"],
    searchOptions: { fuzzy: 0.2, prefix: true },
  });

  index.addAll(notes.map((n) => ({ id: n.id, title: n.title, body: n.body })));
}

export function searchNotes(query: string): SearchResult[] {
  if (!query.trim()) return [];
  return index.search(query).map((hit) => ({
    id: String(hit.id),
    title: String(hit.title),
    snippet: String(hit.body).slice(0, 140),
  }));
}
