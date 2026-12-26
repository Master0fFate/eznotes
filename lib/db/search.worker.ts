import { searchIndex, type Document } from "./search-index";

type Request = { serial: number; query: string; notes?: Document[] };

self.onmessage = ({ data }: MessageEvent<Request>) => {
  const { serial, query, notes } = data;
  const ids = searchIndex(query, notes);
  if (query.trim()) self.postMessage({ serial, ids });
};
