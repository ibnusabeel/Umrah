"use client";

import { useSearchParams } from "next/navigation";
import { DuaDetailClient } from "@/components/dua/DuaDetailClient";

/** Reads `?from=step:N` inside Suspense (static export has no server searchParams prop). */
export function DuaDetailFromParams({ id }: { id: string }) {
  const params = useSearchParams();
  const raw = params.get("from");
  const match = raw ? /^step:([1-8])$/.exec(raw) : null;
  return <DuaDetailClient id={id} fromStep={match ? Number(match[1]) : null} />;
}
