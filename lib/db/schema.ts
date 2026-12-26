import Dexie, { type Table } from "dexie";

export interface NotebookRecord {
  id: string;
  title: string;
  parentId?: string | null;
  order: number;
  color?: string;
  createdAt: number;
  updatedAt: number;
}

export interface NoteRecord {
  id: string;
  notebookId?: string | null;
  parentId?: string | null;
  title: string;
  body: string;
  tags: string[];
  pinned: boolean;
  favorite: boolean;
  trashedAt?: number | null;
  color?: string;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface VersionRecord {
  id: string;
  noteId: string;
  body: string;
  description: string;
  createdAt: number;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export class EzNotesDB extends Dexie {
  notebooks!: Table<NotebookRecord, string>;
  notes!: Table<NoteRecord, string>;
  versions!: Table<VersionRecord, string>;
  settings!: Table<SettingRecord, string>;

  constructor() {
    super("eznotes-db");
    this.version(1).stores({
      notebooks: "id,parentId,order,updatedAt",
      notes: "id,parentId,notebookId,updatedAt,*tags,pinned,favorite,trashedAt",
      versions: "id,noteId,createdAt",
      settings: "key",
    });
    // Add indices for missing orderBy attributes to prevent Dexie runtime exceptions
    this.version(2).stores({
      notebooks: "id,parentId,order,updatedAt",
      notes: "id,parentId,notebookId,order,updatedAt,*tags,pinned,favorite,trashedAt",
      versions: "id,noteId,createdAt",
      settings: "key",
    });
    this.version(3).stores({
      versions: "id,noteId,createdAt,[noteId+createdAt]",
    });
  }
}

export const db = new EzNotesDB();
