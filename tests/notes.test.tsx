/**
 * Personal notes (`ub.notes.v1`, S-31).
 * Covers store persistence + salvage, the screen's compose/edit/delete flow, and the contract
 * that notes survive "reset all progress" (they are not journey state).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { NotesScreen } from "@/components/notes/NotesScreen";
import { NOTES_STORAGE_KEY, NOTE_MAX_LENGTH, useNotesStore } from "@/stores/notes";
import { useProgressStore } from "@/stores/progress";
import { salvageNotes } from "@/lib/migrations/persist-migrations";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const renderScreen = (lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <NotesScreen />
    </I18nProvider>,
  );

beforeEach(() => {
  window.localStorage.clear();
  useNotesStore.setState({ notes: [], hydrated: true });
  useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: true, hydratedAt: 1 });
});

describe("useNotesStore persistence", () => {
  it("adds, edits and removes notes and persists to ub.notes.v1", async () => {
    const first = useNotesStore.getState().addNote("นัดพบหน้านาฬิกา 06:00");
    const second = useNotesStore.getState().addNote("ซื้อพระเครื่องนำหมาด");
    expect(first).not.toBeNull();
    expect(useNotesStore.getState().notes.map((n) => n.text)).toEqual([second!.text, first!.text]);

    useNotesStore.getState().updateNote(first!.id, "นัดพบหน้านาฬิกา 06:30");
    expect(useNotesStore.getState().notes.find((n) => n.id === first!.id)?.text).toBe("นัดพบหน้านาฬิกา 06:30");

    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).state.notes).toHaveLength(2);

    useNotesStore.getState().removeNote(second!.id);
    expect(useNotesStore.getState().notes).toHaveLength(1);

    // Cold reload: fresh memory + saved snapshot -> rehydrate().
    const snapshot = window.localStorage.getItem(NOTES_STORAGE_KEY)!;
    useNotesStore.setState({ notes: [], hydrated: false });
    window.localStorage.setItem(NOTES_STORAGE_KEY, snapshot);
    await useNotesStore.persist.rehydrate();
    expect(useNotesStore.getState().hydrated).toBe(true);
    expect(useNotesStore.getState().notes.map((n) => n.text)).toEqual(["นัดพบหน้านาฬิกา 06:30"]);
  });

  it("ignores blank notes and clamps over-long text", () => {
    expect(useNotesStore.getState().addNote("   ")).toBeNull();
    expect(useNotesStore.getState().notes).toHaveLength(0);
    useNotesStore.getState().addNote("x".repeat(NOTE_MAX_LENGTH + 50));
    expect(useNotesStore.getState().notes[0].text).toHaveLength(NOTE_MAX_LENGTH);
  });

  it("keeps notes when all journey progress is reset", () => {
    useNotesStore.getState().addNote("โน้ตที่ต้องอยู่รอด");
    useProgressStore.getState().resetAllProgress();
    expect(useProgressStore.getState().tawaf).toBe(0);
    expect(useNotesStore.getState().notes.map((n) => n.text)).toEqual(["โน้ตที่ต้องอยู่รอด"]);
  });

  it("salvages a damaged payload: keeps valid text, repairs ids/timestamps, drops empties", () => {
    const out = salvageNotes({
      notes: [
        { id: "note-abc", createdAt: "2026-12-13T10:00:00.000Z", updatedAt: "2026-12-13T10:05:00.000Z", text: "  ข้อความ  " },
        { id: 42, createdAt: "not-a-date", updatedAt: "not-a-date", text: "รักษาข้อความนี้" },
        { text: "   " },
        "junk",
        null,
      ],
    });
    expect(out.notes?.map((n) => n.text)).toEqual(["ข้อความ", "รักษาข้อความนี้"]);
    expect(out.notes![1].id).toMatch(/^note-[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(Number.isFinite(Date.parse(out.notes![1].createdAt))).toBe(true);
  });
});

describe("NotesScreen", () => {
  it("shows the empty state and opens the composer from its CTA", () => {
    renderScreen();
    expect(screen.getByText("ยังไม่มีโน้ต")).toBeInTheDocument();
    expect(screen.queryByTestId("notes-textarea")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /เขียนโน้ตแรก/ }));
    expect(screen.getByTestId("notes-textarea")).toBeInTheDocument();
  });

  it("creates a note, shows it in the list and persists it", async () => {
    renderScreen();
    fireEvent.click(screen.getByTestId("notes-new"));
    const ta = screen.getByTestId("notes-textarea");
    expect(screen.getByTestId("notes-save")).toBeDisabled();
    fireEvent.change(ta, { target: { value: "ต้องเตรียมอิฮ์ราม 2 ชุด" } });
    fireEvent.click(screen.getByTestId("notes-save"));
    expect(await screen.findAllByTestId("notes-item")).toHaveLength(1);
    expect(screen.getByText("ต้องเตรียมอิฮ์ราม 2 ชุด")).toBeInTheDocument();
    expect(screen.getByTestId("notes-count")).toHaveTextContent("1 โน้ต");
    expect(JSON.parse(window.localStorage.getItem(NOTES_STORAGE_KEY)!).state.notes).toHaveLength(1);
  });

  it("edits a note in place and keeps the list sorted by last edit", async () => {
    useNotesStore.setState({
      notes: [
        { id: "note-a", createdAt: "2026-12-13T01:00:00.000Z", updatedAt: "2026-12-13T01:00:00.000Z", text: "โน้ต A" },
        { id: "note-b", createdAt: "2026-12-13T02:00:00.000Z", updatedAt: "2026-12-13T02:00:00.000Z", text: "โน้ต B" },
      ],
      hydrated: true,
    });
    renderScreen();
    const items = screen.getAllByTestId("notes-item");
    expect(items[0]).toHaveTextContent("โน้ต B");
    fireEvent.click(within(items[1]).getByTestId("notes-edit"));
    fireEvent.change(screen.getByTestId("notes-textarea"), { target: { value: "โน้ต A แก้แล้ว" } });
    fireEvent.click(screen.getByTestId("notes-save"));
    await waitFor(() => expect(screen.getAllByTestId("notes-item")[0]).toHaveTextContent("โน้ต A แก้แล้ว"));
  });

  it("deletes a note only after confirmation", async () => {
    useNotesStore.setState({
      notes: [{ id: "note-c", createdAt: "2026-12-14T01:00:00.000Z", updatedAt: "2026-12-14T01:00:00.000Z", text: "โน้ต C" }],
      hydrated: true,
    });
    renderScreen();
    fireEvent.click(screen.getByTestId("notes-delete"));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("ลบโน้ตนี้?");
    expect(screen.getByTestId("notes-item")).toHaveTextContent("โน้ต C");
    fireEvent.click(within(dialog).getByRole("button", { name: "ยกเลิก" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByTestId("notes-item")).toHaveTextContent("โน้ต C");
    fireEvent.click(screen.getByTestId("notes-delete"));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "ยืนยัน" }));
    await waitFor(() => expect(screen.queryByTestId("notes-item")).toBeNull());
    expect(useNotesStore.getState().notes).toHaveLength(0);
    expect(screen.getByText("ยังไม่มีโน้ต")).toBeInTheDocument();
  });

  it("renders in English and Arabic without a crash", () => {
    const { unmount } = renderScreen("en");
    expect(screen.getByText("No notes yet")).toBeInTheDocument();
    unmount();
    renderScreen("ar");
    expect(screen.getByText("لا توجد ملاحظات بعد")).toBeInTheDocument();
  });
});