import type { Metadata } from "next";
import { NotesScreen } from "@/components/notes/NotesScreen";

/** `/notes/` — personal notes (S-31). */
export const metadata: Metadata = { title: "My notes" };

export default function NotesPage() {
  return <NotesScreen />;
}
