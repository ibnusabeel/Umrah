import { notFound } from "next/navigation";
import { QuizRunner } from "@/components/learn/QuizRunner";
import { lessonIds, lessonsById } from "@/lib/data";

// `dynamicParams = false` is omitted on purpose: Next 14.2 dev rejects it when
// `output: "export"` is set. The export only ships the ids below; the guard below covers the rest.
export function generateStaticParams() {
  return lessonIds();
}

/** `/learn/[id]/quiz/` — S-10 quiz question (T-032). */
export default function QuizPage({ params }: { params: { id: string } }) {
  if (!lessonsById.has(params.id)) notFound();
  return <QuizRunner id={params.id} />;
}
