import { notFound } from "next/navigation";
import { PlaceDetail } from "@/components/places/PlaceDetail";
import { placeIds, placesById } from "@/lib/data";

// `dynamicParams = false` is omitted on purpose: Next 14.2 dev rejects it when
// `output: "export"` is set. The export only ships the ids below; the guard below covers the rest.
export function generateStaticParams() {
  return placeIds();
}

/** `/places/[id]/` — S-13 place detail (T-033). */
export default function PlaceDetailPage({ params }: { params: { id: string } }) {
  if (!placesById.has(params.id)) notFound();
  return <PlaceDetail id={params.id} />;
}
