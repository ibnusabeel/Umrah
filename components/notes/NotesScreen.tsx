"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, NotebookPen, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { EmptyState } from "@/components/system/EmptyState";
import { ConfirmSheet } from "@/components/system/ConfirmSheet";
import { Button } from "@/components/ui/button";
import { useStorageFailure } from "@/lib/use-storage-failure";
import { NOTE_MAX_LENGTH, useNotesStore, type NoteItem } from "@/stores/notes";

type Draft = { mode: "new" } | { mode: "edit"; id: string };

const LOCALE: Record<"th" | "en" | "ar", string> = { th: "th-TH", en: "en-GB", ar: "ar-SA-u-nu-latn" };

const formatStamp = (iso: string, lang: "th" | "en" | "ar"): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(LOCALE[lang], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

/**
 * S-31 Personal notes. The pilgrim's own words live in `ub.notes.v1`, apart from counters and
 * bookmarks, so "reset all progress" never touches them. Storage failures keep the note on
 * screen (WC-2) and are explained by the at-risk line instead of a dead composer.
 */
export function NotesScreen() {
  const { t, lang } = useI18n();
  const notes = useNotesStore((s) => s.notes);
  const addNote = useNotesStore((s) => s.addNote);
  const updateNote = useNotesStore((s) => s.updateNote);
  const removeNote = useNotesStore((s) => s.removeNote);
  const storageFailed = useStorageFailure();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [text, setText] = useState("");
  const [pendingDelete, setPendingDelete] = useState<NoteItem | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const deleteBtnRef = useRef<HTMLButtonElement | null>(null);

  /** Newest first; equal stamps keep insertion order (stable sort). */
  const sorted = useMemo(() => [...notes].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)), [notes]);
  const editingNote = draft?.mode === "edit" ? notes.find((n) => n.id === draft.id) ?? null : null;
  const dirty = text.trim().length > 0 && text.trim() !== (editingNote?.text ?? "");
  const nearLimit = text.length >= NOTE_MAX_LENGTH * 0.9;

  useEffect(() => {
    if (draft) queueMicrotask(() => textareaRef.current?.focus());
  }, [draft]);

  const closeDraft = () => {
    setDraft(null);
    setText("");
  };

  const openNew = () => {
    setText("");
    setDraft({ mode: "new" });
  };

  const openEdit = (note: NoteItem) => {
    setText(note.text);
    setDraft({ mode: "edit", id: note.id });
  };

  const submit = () => {
    if (!draft) return;
    const body = text.trim();
    if (!body) return;
    if (draft.mode === "new") {
      addNote(body);
      toast(t("notes.saved"));
    } else {
      updateNote(draft.id, body);
      toast(t("notes.updated"));
    }
    closeDraft();
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    removeNote(pendingDelete.id);
    toast(t("notes.deleted"));
    if (draft && draft.mode === "edit" && draft.id === pendingDelete.id) closeDraft();
    setPendingDelete(null);
  };

  return (
    <div className="flex flex-col gap-4 pt-1">
      <AppBar titleKey="notes.title" back titleAs="div" className="-mx-gutter px-gutter" />

      <div className="flex items-center gap-3">
        <h2 id="notes-list-heading" className="min-w-0 flex-1 text-caption font-strong uppercase tracking-label text-text-muted">
          {t("notes.list.label")}
        </h2>
        <span className="text-caption text-text-muted" data-testid="notes-count">{t("notes.count", { n: sorted.length })}</span>
        <Button size="sm" onClick={openNew} data-testid="notes-new">
          <NotebookPen aria-hidden className="size-4" />
          {t("notes.compose.label")}
        </Button>
      </div>

      {storageFailed ? (
        <p role="alert" className="rounded-sm border border-warning/60 bg-warning-soft px-3 py-2 text-bodysm text-warning-ink">
          {t("notes.storage.atRisk")}
        </p>
      ) : null}

      {draft ? (
        <form
          key={draft.mode === "edit" ? draft.id : "new"}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          aria-labelledby="notes-compose-title"
          className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card"
        >
          <label htmlFor="notes-textarea" id="notes-compose-title" className="text-label font-strong text-text">
            {draft.mode === "new" ? t("notes.compose.label") : t("notes.editing")}
          </label>
          <textarea
            id="notes-textarea"
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, NOTE_MAX_LENGTH))}
            maxLength={NOTE_MAX_LENGTH}
            rows={5}
            placeholder={t("notes.compose.placeholder")}
            aria-describedby="notes-compose-hint"
            data-testid="notes-textarea"
            className="min-h-[7rem] w-full resize-y rounded-sm border border-border bg-surface px-3 py-2 text-body text-text placeholder:text-text-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
          <div id="notes-compose-hint" className="flex items-center justify-between gap-3 text-caption">
            <span className="text-text-muted">{t("notes.compose.hint", { n: NOTE_MAX_LENGTH })}</span>
            <span className={nearLimit ? "font-strong text-warning-ink" : "text-text-muted"}>
              {text.length}/{NOTE_MAX_LENGTH}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {draft.mode === "edit" ? (
              <Button
                type="button"
                variant="ghost"
                className="me-auto text-danger hover:bg-danger-soft hover:text-danger"
                onClick={() => setPendingDelete(editingNote)}
                data-testid="notes-delete-in-editor"
              >
                <Trash2 aria-hidden className="size-4" />
                {t("notes.delete")}
              </Button>
            ) : null}
            <Button type="button" variant="ghost" onClick={closeDraft}>
              {t("notes.cancel")}
            </Button>
            <Button type="submit" disabled={!dirty} data-testid="notes-save">
              <Check aria-hidden className="size-4" />
              {t("notes.save")}
            </Button>
          </div>
        </form>
      ) : null}

      {sorted.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title={t("notes.empty.title")}
          body={t("notes.empty.body")}
          primary={{ label: t("notes.empty.action"), onClick: openNew }}
        />
      ) : (
        <ul aria-labelledby="notes-list-heading" className="flex flex-col gap-3">
          {sorted.map((note) => (
            <li key={note.id} data-testid="notes-item" className="rounded-lg border border-line bg-surface p-4 shadow-card">
              <p className="whitespace-pre-wrap break-words text-body text-text">{note.text}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-caption text-text-muted">
                  {note.updatedAt !== note.createdAt
                    ? t("notes.item.created", { date: formatStamp(note.createdAt, lang), time: formatStamp(note.updatedAt, lang) })
                    : t("notes.item.updated", { date: formatStamp(note.createdAt, lang) })}
                </span>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(note)} aria-label={t("notes.edit")} data-testid="notes-edit">
                    <Pencil aria-hidden className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      deleteBtnRef.current = e.currentTarget;
                      setPendingDelete(note);
                    }}
                    aria-label={t("notes.delete")}
                    data-testid="notes-delete"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmSheet
        open={!!pendingDelete}
        title={t("notes.delete.title")}
        body={t("notes.delete.body")}
        confirmLabel={t("action.confirm")}
        cancelLabel={t("action.cancel")}
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
        returnFocusRef={deleteBtnRef}
      />
    </div>
  );
}
