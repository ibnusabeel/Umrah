import { notFound } from "next/navigation";
import { QuizResult } from "@/components/learn/QuizResult";
import { lessonIds, lessonsById } from "@/lib/data";

// `dynamicParams = false` is omitted on purpose: Next 14.2 dev rejects it when
// `output: "export"` is set. The export only ships the ids below; the guard below covers the rest.
export function generateStaticParams() {
  return lessonIds();
}

/** `/learn/[id]/result/` — S-11 quiz result (T-032). Guarded client-side; see QuizResult. */
export default function QuizResultPage({ params }: { params: { id: string } }) {
  if (!lessonsById.has(params.id)) notFound();
  return <QuizResult id={params.id} />;
}
