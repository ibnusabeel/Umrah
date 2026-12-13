import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./persist";
import { salvageNotes } from "@/lib/migrations/persist-migrations";

export const NOTES_STORAGE_KEY = "ub.notes.v1";

export type NoteItem = {
  id: string;
  /** ISO timestamp; also the creation moment shown in the list. */
  createdAt: string;
  updatedAt: string;
  text: string;
};

export type NotesState = {
  notes: NoteItem[];
  hydrated: boolean;
  addNote: (text: string) => NoteItem | null;
  updateNote: (id: string, text: string) => void;
  removeNote: (id: string) => void;
};

/** Longest note we accept (characters). Guards the 5 MB origin quota shared by every store. */
export const NOTE_MAX_LENGTH = 2000;

const now = () => new Date().toISOString();

const clean = (text: string): string => text.replace(/\r\n?/g, "\n").trim().slice(0, NOTE_MAX_LENGTH);

const usedIds = new Set<string>();

/** `note-<time36>-<rand>`; a suffix is added on the (astronomically rare) in-session collision. */
export const newNoteId = (): string => {
  const time = Date.now().toString(36);
  let candidate = `note-${time}-${Math.random().toString(36).slice(2, 8)}`;
  for (let i = 1; usedIds.has(candidate); i++) candidate = `note-${time}-${Math.random().toString(36).slice(2, 8)}-${i}`;
  usedIds.add(candidate);
  return candidate;
};

/**
 * `ub.notes.v1` — personal notes. Kept apart from `ub.progress.v1` (counters) and
 * `ub.bookmarks.v1` (saved du'as): a note is the pilgrim's own words, so it must survive
 * "reset all progress" and never be counted as journey state.
 */
export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],
      hydrated: false,

      addNote: (text) => {
        const body = clean(text);
        if (!body) return null;
        const stamp = now();
        const item: NoteItem = { id: newNoteId(), createdAt: stamp, updatedAt: stamp, text: body };
        set((s) => ({ notes: [item, ...s.notes] }));
        return item;
      },

      updateNote: (id, text) =>
        set((s) => ({
          notes: s.notes.map((n) => (n.id === id ? { ...n, text: clean(text), updatedAt: now() } : n)),
        })),

      removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
    }),
    {
      name: NOTES_STORAGE_KEY,
      storage: persistStorage(),
      version: 1,
      skipHydration: true,
      partialize: (s) => ({ notes: s.notes }),
      migrate: (persisted) => salvageNotes(persisted) as NotesState,
      merge: (persisted, current) => ({ ...current, ...salvageNotes(persisted) }),
      onRehydrateStorage: () => () => {
        useNotesStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Newest first. */
export const selectNotes = (state: NotesState): NoteItem[] => state.notes;
