"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { OfflinePrepList } from "@/components/offline/OfflinePrepList";
import { PrepProgressDialog, type PrepPhase } from "@/components/offline/PrepProgressDialog";
import { usePrepStore, type PrepMissing } from "@/stores/prep";
import {
  PREP_COUNTS,
  PREP_MANIFEST,
  PREP_SECTIONS,
  PREP_TOTAL,
  createBrowserPrepEnv,
  runPrepWalk,
  type PrepSection,
  type SectionResult,
} from "@/lib/prep";
import { routes } from "@/lib/routes";

/**
 * S-2 Prepare for offline (T-042; SPEC US-9 AC 2; DESIGN S-2 rev9).
 *
 * Text-only walk (D-010): 8 sections, coverage counts for du'as/places/lessons, and no audio pack,
 * row, or count. The primary starts the S-23 walk; S-2 then shows `prep.done` only when every id
 * verified, otherwise `prep.partial` names the missing counts.
 *
 * The store is advisory; S-16 re-probes live before claiming readiness (debate-4 C-1).
 */
const sectionMissing = (section: PrepSection, missing: PrepMissing): number => {
  if (section === "dua") return missing.dua;
  if (section === "places") return missing.places;
  if (section === "lessons") return missing.lessons;
  if (section === "assets") return 0;
  return missing.routes;
};

const sectionTotal = (section: PrepSection): number =>
  PREP_MANIFEST.filter((entry) => entry.section === section && entry.counted).length;

function sectionsFromStore(status: string, missing: PrepMissing): SectionResult[] {
  return PREP_SECTIONS.map((section) => {
    const total = sectionTotal(section);
    if (status === "none") return { section, total, matched: 0, missing: total, status: "pending" as const };
    const absent = Math.min(total, sectionMissing(section, missing));
    return {
      section,
      total,
      matched: total - absent,
      missing: absent,
      status: absent === 0 ? ("ready" as const) : ("partial" as const),
    };
  });
}

export default function PreparePage() {
  const { t } = useI18n();
  const storeStatus = usePrepStore((s) => s.status);
  const storeMissing = usePrepStore((s) => s.missing);
  const doneAt = usePrepStore((s) => s.doneAt);
  const setMissing = usePrepStore((s) => s.setMissing);
  const finishRun = usePrepStore((s) => s.finishRun);

  const env = useMemo(() => createBrowserPrepEnv(), []);
  const [mounted, setMounted] = useState(false);
  const [supported, setSupported] = useState(true);
  const [sections, setSections] = useState<SectionResult[]>(() => sectionsFromStore(storeStatus, storeMissing));
  const [phase, setPhase] = useState<PrepPhase | "idle">("idle");
  const [progress, setProgress] = useState<{ done: number; total: number; section: PrepSection | null }>({
    done: 0,
    total: PREP_TOTAL,
    section: null,
  });
  const [partial, setPartial] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSupported(env.supported);
  }, [env]);

  // Keep the advisory rows in step with a completed run from another mount.
  useEffect(() => {
    if (phase !== "idle") return;
    setSections(sectionsFromStore(storeStatus, storeMissing));
  }, [phase, storeStatus, storeMissing]);

  const start = async () => {
    setDone(false);
    setPartial(false);
    setPhase("running");
    setProgress({ done: 0, total: PREP_TOTAL, section: null });

    const accumulated = { dua: 0, places: 0, lessons: 0, routes: 0 };
    const result = await runPrepWalk({
      env,
      onProgress: (update) => setProgress({ done: update.done, total: update.total, section: update.section }),
      onSection: (section) => {
        setSections((current) => current.map((item) => (item.section === section.section ? section : item)));
        if (section.section === "dua") accumulated.dua = section.missing;
        else if (section.section === "places") accumulated.places = section.missing;
        else if (section.section === "lessons") accumulated.lessons = section.missing;
        else if (section.section !== "assets") accumulated.routes += section.missing;
        setMissing({ ...accumulated });
      },
    });

    setSections(result.sections);
    finishRun(result.ok);
    setMissing(result.missing);

    if (result.reason === "unsupported") {
      setSupported(false);
      setPhase("error");
      return;
    }
    if (result.reason === "network") {
      setPhase("network");
      return;
    }
    setPhase("idle");
    setDone(result.ok);
    setPartial(!result.ok);
  };

  const retry = () => {
    setPhase("idle");
    void start();
  };

  const ready = storeStatus === "ready" || done;
  const showPartial = partial || (storeStatus === "partial" && !ready);

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar titleKey="prep.title" back backHref={routes.offline} />

      <p className="text-body text-text-muted">{t("prep.body")}</p>
      <p data-testid="prep-coverage" className="text-label text-text">
        {t("prep.coverage", { duas: PREP_COUNTS.duas, places: PREP_COUNTS.places, lessons: PREP_COUNTS.lessons })}
      </p>

      {!supported ? (
        <p role="alert" className="rounded-md bg-gold-soft px-4 py-3 text-bodysm text-gold-ink">
          {t("prep.error.sw")}
        </p>
      ) : (
        <button
          type="button"
          data-testid="prep-start"
          onClick={start}
          disabled={phase === "running"}
          className="flex min-h-primary items-center justify-center gap-2 rounded-md bg-primary px-4 text-label text-primary-foreground disabled:opacity-60"
        >
          <Download aria-hidden className="size-5" />
          {t("prep.start")}
        </button>
      )}

      {ready && !partial ? (
        <div role="status" data-testid="prep-done" className="rounded-md bg-primary-soft px-4 py-3 text-primary">
          <p className="text-label font-strong">{t("prep.done")}</p>
          {doneAt ? <p className="mt-1 text-caption">{t("prep.doneAt", { date: formatDate(doneAt) })}</p> : null}
        </div>
      ) : null}

      {showPartial ? (
        <section data-testid="prep-partial" className="rounded-md bg-gold-soft px-4 py-3 text-gold-ink">
          <h2 className="text-label font-strong">{t("prep.partial")}</h2>
          <ul className="mt-2 space-y-1 text-bodysm">
            {storeMissing.dua > 0 ? <li>{t("prep.missing.dua", { n: storeMissing.dua })}</li> : null}
            {storeMissing.places > 0 ? <li>{t("prep.missing.section", { section: t("prep.section.places") })}</li> : null}
            {storeMissing.lessons > 0 ? <li>{t("prep.missing.section", { section: t("prep.section.lessons") })}</li> : null}
            {storeMissing.routes > 0 ? <li>{t("prep.missing.section", { section: t("prep.section.home") })}</li> : null}
          </ul>
        </section>
      ) : null}

      <OfflinePrepList sections={mounted ? sections : sectionsFromStore("none", storeMissing)} />

      <Link href={routes.offline} className="min-h-touch self-start text-label text-primary underline underline-offset-2">
        {t("prep.later")}
      </Link>

      <PrepProgressDialog
        open={phase === "running" || phase === "network" || phase === "error"}
        phase={phase === "idle" ? "running" : phase}
        done={progress.done}
        total={progress.total}
        section={progress.section}
        onRetry={retry}
      />
    </div>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
  } catch {
    return value;
  }
}
