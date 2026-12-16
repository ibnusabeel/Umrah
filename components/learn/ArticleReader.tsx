"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, List } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ErrorState } from "@/components/system/ErrorState";
import { IllustrationFrame } from "@/components/content/IllustrationFrame";
import { ArabicText } from "@/components/dua/ArabicText";
import { pendingLangNameKey, toContentLang } from "@/lib/content";
import { articlesById } from "@/lib/data";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Long-form article reader for /learn/article/[id]/.
 *
 * Reading aids are deliberately quiet: an optional sticky chapter strip (jump links), a thin
 * progress bar driven by scroll, and a chapter-by-chapter layout with a numbered badge and its own
 * 4:3 illustration. No blocking controls, no quiz — the page is meant to be read slowly.
 * Everything renders statically (TH text ships in the HTML); hooks only add navigation polish.
 */
export function ArticleReader({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const article = articlesById.get(id);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>("");
  const [tocOpen, setTocOpen] = useState(false);

  const contentLang = toContentLang(lang);
  const sections = useMemo(
    () => (article ? [...article.sections].sort((a, b) => a.order - b.order) : []),
    [article],
  );

  useEffect(() => {
    if (!article) return;
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setProgress(ratio);
      let current = sections[0]?.id ?? "";
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= 160) current = section.id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [article, sections]);

  if (!article) {
    return (
      <ErrorState
        title={t("sys.error.title")}
        body={t("sys.error.body")}
        home={{ label: t("sys.error.home"), href: routes.learn }}
      />
    );
  }

  const title = contentLang === "EN" ? article.titleEN ?? article.titleTH : article.titleTH;
  const subtitle = contentLang === "EN" ? article.subtitleEN ?? article.subtitleTH : article.subtitleTH;
  const pendingKey = pendingLangNameKey(contentLang);
  const pending = pendingKey !== null && (contentLang === "AR" || !article.titleEN);
  const sectionTitle = (thText: string) => thText;

  const jump = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(sectionId);
    setTocOpen(false);
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar
        title={t("articles.eyebrow")}
        back
        backHref={routes.learn}
        right={
          sections.length > 1 ? (
            <button
              type="button"
              onClick={() => setTocOpen(true)}
              aria-label={t("articles.toc")}
              aria-expanded={tocOpen}
              className="grid size-11 place-items-center rounded-full border border-line bg-surface text-text shadow-card transition-colors duration-fast hover:bg-surface-tint"
            >
              <List aria-hidden className="size-5" />
            </button>
          ) : null
        }
      />

      <header className="flex flex-col gap-2">
        <p className="text-caption font-strong uppercase tracking-label text-primary">{t("articles.eyebrow")}</p>
        <h1 className="max-w-prose text-balance text-h2 text-text">{title}</h1>
        <p className="max-w-prose text-body text-text-soft">{subtitle}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-muted">
          <span>{t("articles.minutes", { n: article.estimatedMinutes })} · {t("articles.chapters", { n: sections.length })}</span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-tint">
              <span className="block h-full rounded-full bg-primary transition-[width] duration-150 ease-out" style={{ width: (progress * 100).toFixed(1) + "%" }} />
            </span>
            <span data-testid="article-progress">{t("articles.progress", { n: Math.round(progress * 100) })}</span>
          </span>
        </div>
      </header>

      <IllustrationFrame
        src={article.hero}
        altKey="articles.illustration"
        aspect="16 / 9"
        fallbackIcon={BookOpen}
        fallbackLabelKey="lesson.image.fallback"
      />

      {pending && pendingKey ? (
        <p className="text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
      ) : null}

      {/* Chapter contents — collapsible sheet opened from the AppBar TOC button. */}
      {sections.length > 1 && tocOpen ? (
        <nav aria-label={t("articles.toc")} className="rounded-lg border border-line bg-surface p-3 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-caption font-strong uppercase tracking-label text-text-muted">
              <List aria-hidden className="size-3.5" />
              {t("articles.toc")}
            </div>
            <button
              type="button"
              onClick={() => setTocOpen(false)}
              className="rounded-full border border-line bg-surface-tint px-3 py-1 text-caption font-strong text-text-soft"
            >
              {t("action.close")}
            </button>
          </div>
          <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {sections.map((section, index) => {
              const active = activeId === section.id;
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => jump(section.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-bodysm transition-colors duration-fast",
                      active ? "bg-primary-soft text-primary-ink" : "text-text-soft hover:bg-surface-tint hover:text-text",
                    )}
                  >
                    <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full text-caption font-strong", active ? "bg-primary text-primary-foreground" : "bg-surface-tint text-text-muted")}>
                      {index + 1}
                    </span>
                    <span className="min-w-0">{sectionTitle(section.titleTH)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      ) : null}

      <div data-testid="article-body" className="flex flex-col gap-8">
        {sections.map((section, index) => (
          <section key={section.id} id={section.id} aria-labelledby={section.id + "-title"} className="scroll-mt-36 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-line bg-gold-soft text-label font-strong text-gold-ink shadow-card">
                {section.order}
              </span>
              <div className="min-w-0">
                <p className="text-caption uppercase tracking-label text-text-muted">{t("articles.chapter", { n: section.order })}</p>
                <h2 id={section.id + "-title"} className="mt-0.5 text-balance text-h3 text-text">{sectionTitle(section.titleTH)}</h2>
              </div>
            </div>

            <IllustrationFrame
              src={section.illustration}
              altKey="articles.illustration"
              aspect="4 / 3"
              fallbackIcon={BookOpen}
              fallbackLabelKey="lesson.image.fallback"
              className="max-w-sm"
            />

            <div className="flex max-w-prose flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card sm:p-5">
              {section.blocks.map((block, blockIndex) =>
                block.type === "p" ? (
                  <p key={blockIndex} className="text-reading text-text text-pretty">
                    {block.textTH}
                  </p>
                ) : (
                  <figure key={blockIndex} className="rounded-lg border border-line bg-surface p-4 shadow-card">
                    <figcaption className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption font-strong uppercase tracking-label text-gold-ink">
                      <span>{block.labelTH}</span>
                      {block.referenceTH ? <span className="font-normal normal-case tracking-normal text-text-muted">{t("articles.ref")}: {block.referenceTH}</span> : null}
                    </figcaption>
                    <div className="mt-3 rounded-md border border-line bg-surface-tint p-3">
                      <ArabicText size="card">{block.arabic}</ArabicText>
                    </div>
                    {block.transliterationTH ? (
                      <p lang="th" className="mt-3 text-body text-text-soft">{block.transliterationTH}</p>
                    ) : null}
                    <p className="mt-2 border-s-2 border-gold ps-3 text-body text-text">{block.translationTH}</p>
                  </figure>
                ),
              )}
            </div>

            {index < sections.length - 1 ? (
              <div className="mt-2 flex max-w-prose justify-end">
                <button
                  type="button"
                  onClick={() => jump(sections[index + 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-caption font-strong text-primary shadow-card transition-transform duration-fast hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
                >
                  {t("articles.next")}
                  <ArrowRight aria-hidden className="size-3.5 rtl:-scale-x-100" />
                </button>
              </div>
            ) : null}
          </section>
        ))}
      </div>

      <footer className="flex max-w-prose flex-col gap-2 rounded-lg border border-line bg-surface-tint p-4">
        <p className="text-caption font-strong uppercase tracking-label text-text-muted">{t("articles.source")}</p>
        <p lang="ar" dir="rtl" className="text-bodysm leading-relaxed text-text">{article.sourceTH}</p>
        <p className="mt-1 text-caption text-text-muted">{t("articles.end")} · {t("articles.reviewPending")}</p>
      </footer>
    </div>
  );
}
