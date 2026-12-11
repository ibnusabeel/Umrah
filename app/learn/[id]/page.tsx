import { notFound } from "next/navigation";
import { LessonReader } from "@/components/learn/LessonReader";
import { lessonIds, lessonsById } from "@/lib/data";

// `dynamicParams = false` is omitted on purpose: Next 14.2 dev rejects it when
// `output: "export"` is set. The export only ships the ids below; the guard below covers the rest.

/** Every lesson id is known at build time; an unknown id is a 404, never a blank reader. */
export function generateStaticParams() {
  return lessonIds();
}

/** `/learn/[id]/` — S-9 lesson reader (T-031). */
export default function LessonPage({ params }: { params: { id: string } }) {
  if (!lessonsById.has(params.id)) notFound();
  return <LessonReader id={params.id} />;
}
