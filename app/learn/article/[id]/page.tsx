import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/learn/ArticleReader";
import { articleIds, articlesById } from "@/lib/data";

/** Every article id is known at build time; an unknown id is a 404, never a blank reader. */
export function generateStaticParams() {
  return articleIds();
}

/** `/learn/article/[id]/` — long-form reflective reading (static page). */
export default function ArticlePage({ params }: { params: { id: string } }) {
  if (!articlesById.has(params.id)) notFound();
  return <ArticleReader id={params.id} />;
}
