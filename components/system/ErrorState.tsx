import Link from "next/link";
import { CircleAlert } from "lucide-react";

const BANNED = [
  { pattern: /something went wrong/i, label: "Something went wrong" },
  { pattern: /เกิดข้อผิดพลาด/, label: "เกิดข้อผิดพลาด" },
  { pattern: /حدث خطأ/, label: "حدث خطأ" },
];

/** C-17 rule (DESIGN §C-17): a generic error string is a copy bug, not a fallback. */
export function isBannedErrorCopy(text: string): boolean {
  return BANNED.some(({ pattern }) => pattern.test(text));
}

/**
 * C-17 ErrorState (DESIGN §Component library).
 * Title + body must name the next action. `sys.error.*` copy is used by the boundary; per-screen
 * errors pass their own key text (`guide.error`, `dua.error`, …).
 */
export type ErrorStateProps = {
  title: string;
  body: string;
  retry?: { label: string; onClick: () => void };
  home?: { label: string; href?: string };
};

export function ErrorState({ title, body, retry, home }: ErrorStateProps) {
  // Dev-time guard: mirror of the C-17 rule. Never rendered, never thrown in production.
  if (process.env.NODE_ENV !== "production" && (isBannedErrorCopy(title) || isBannedErrorCopy(body))) {
    throw new Error("ErrorState received a banned generic error string (DESIGN C-17).");
  }
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span aria-hidden className="grid size-16 place-items-center rounded-full bg-gold-soft">
        <CircleAlert className="size-7 text-gold-ink" />
      </span>
      <h2 className="max-w-prose text-h3 text-text">{title}</h2>
      <p className="max-w-prose text-body text-text-muted">{body}</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        {retry ? (
          <button
            type="button"
            onClick={retry.onClick}
            className="inline-flex min-h-touch items-center rounded-sm bg-primary px-4 text-label text-primary-foreground"
          >
            {retry.label}
          </button>
        ) : null}
        {home ? (
          <Link
            href={home.href ?? "/"}
            className="inline-flex min-h-touch items-center rounded-sm border border-border px-4 text-label text-primary"
          >
            {home.label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
