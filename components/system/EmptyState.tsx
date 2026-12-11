import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * C-15 EmptyState (DESIGN §Component library).
 * Heading + body + optional primary/secondary actions. Not an alert; never steals focus.
 * The copy arrives already interpolated from the caller (the deck names the query/filter), so this
 * component never invents strings (WC-5).
 */
export type EmptyStateAction = { label: string; onClick?: () => void; href?: string };

export type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  body?: string;
  primary?: EmptyStateAction;
  secondary?: EmptyStateAction;
  className?: string;
};

const actionClass =
  "inline-flex min-h-touch items-center justify-center rounded-full px-5 text-label font-strong transition-[transform,background-color] duration-fast active:scale-[.97] motion-reduce:transform-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus";

function EmptyAction({ action, variant }: { action: EmptyStateAction; variant: "primary" | "secondary" }) {
  const cls = cn(
    actionClass,
    variant === "primary"
      ? "bg-primary text-primary-foreground shadow-card"
      : "border border-line-strong bg-surface text-primary-ink hover:bg-primary-soft",
  );
  if (action.href) {
    return (
      <Link href={action.href} className={cls} onClick={action.onClick}>
        {action.label}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={action.onClick}>
      {action.label}
    </button>
  );
}

export function EmptyState({ icon: Icon, title, body, primary, secondary, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-4 py-10 text-center", className)}>
      {Icon ? (
        <span aria-hidden className="relative grid size-16 place-items-center rounded-full border border-line-strong bg-primary-soft shadow-card">
          <Icon className="size-7 text-primary-ink" />
        </span>
      ) : null}
      <h2 className="max-w-prose text-balance text-h3 text-text">{title}</h2>
      {body ? <p className="max-w-prose text-body text-text-soft text-pretty">{body}</p> : null}
      {primary || secondary ? (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          {primary ? <EmptyAction action={primary} variant="primary" /> : null}
          {secondary ? <EmptyAction action={secondary} variant="secondary" /> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Direction-aware chevron for "go deeper" links/rows (never a literal "›" in copy). */
export function ForwardChevron({ className }: { className?: string }) {
  return <ChevronLeft aria-hidden className={cn("size-5 rtl:-scale-x-100", className)} />;
}
