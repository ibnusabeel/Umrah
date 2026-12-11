"use client";

import { cn } from "@/lib/utils";

/**
 * Abstract line-art diagrams for the janazah guide (S-25).
 *
 * Deliberate choices:
 *  - No faces, no realistic bodies, no photographs: a funeral is a moment of grief, and imagery of
 *    people would be intrusive rather than instructive.
 *  - Pure geometry with design tokens (`--c-*`), so light/dark theme and the sage palette carry over
 *    automatically and nothing needs a raster asset (the app ships none — see IllustrationFrame).
 *  - `aria-hidden`: every figure sits beside text that already says the same thing, so the drawing
 *    must never be the only carrier of meaning.
 */
export type JanazahFigureKind = "rows" | "takbir" | "folded" | "salam";

const INK = "var(--c-primary)";
const SOFT = "var(--c-primary-soft)";
const GOLD = "var(--c-gold)";
const LINE = "var(--c-line)";

const person = (x: number, y: number, scale = 1, opacity = 1) => (
  <g key={`${x}-${y}`} opacity={opacity}>
    <circle cx={x} cy={y} r={5 * scale} fill={SOFT} stroke={INK} strokeWidth={2} />
    <path
      d={`M${x - 7 * scale} ${y + 13 * scale} q${7 * scale} -6 ${14 * scale} 0`}
      fill={SOFT}
      stroke={INK}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </g>
);

const ground = (y = 176) => <line x1={56} y1={y} x2={264} y2={y} stroke={LINE} strokeWidth={2} strokeLinecap="round" />;

const svgProps = {
  viewBox: "0 0 320 200",
  className: "h-auto w-full",
  "aria-hidden": true as const,
  focusable: "false" as const,
};

function Rows() {
  const rows = [
    { y: 104, xs: [104, 132, 160, 188, 216] },
    { y: 134, xs: [90, 118, 146, 174, 202, 230] },
    { y: 164, xs: [104, 132, 160, 188, 216] },
  ];
  return (
    <svg {...svgProps}>
      {/* qiblah wall with a mihrab arch — the direction everything faces */}
      <path d="M40 30 H118 M202 30 H280" stroke={LINE} strokeWidth={2} strokeLinecap="round" />
      <path d="M132 30 v-12 a28 28 0 0 1 56 0 v12" fill="none" stroke={GOLD} strokeWidth={2.5} strokeLinejoin="round" />
      {/* the bier, placed between the rows and the qiblah */}
      <rect x={124} y={44} width={72} height={24} rx={6} fill={SOFT} stroke={INK} strokeWidth={2.5} />
      <line x1={136} y1={56} x2={184} y2={56} stroke={INK} strokeWidth={2} strokeLinecap="round" opacity={0.5} />
      {/* imam: the one figure with a gold ring, at the head of the front row */}
      <circle cx={160} cy={104} r={16} fill="none" stroke={GOLD} strokeWidth={2} strokeDasharray="3 5" />
      {rows.map((row) => row.xs.map((x) => person(x, row.y, row.y === 104 ? 1.15 : 1, row.y === 164 ? 0.65 : 1)))}
      {ground(186)}
    </svg>
  );
}

function Standing({ folded, turned }: { folded: boolean; turned: boolean }) {
  const headX = turned ? 172 : 160;
  return (
    <svg {...svgProps}>
      {/* head — a plain outline, no face */}
      <circle cx={headX} cy={54} r={17} fill={SOFT} stroke={INK} strokeWidth={2.5} />
      {turned ? (
        <>
          <path d={`M${headX + 14} 30 a18 18 0 0 1 6 14`} fill="none" stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" />
          <path d={`M${headX + 19} 40 l3 6 -6 -1`} fill="none" stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}
      {/* body */}
      <path
        d="M160 72 q-26 4 -26 26 v54 q0 10 10 10 h32 q10 0 10 -10 v-54 q0 -22 -26 -26 z"
        fill={SOFT}
        stroke={INK}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {folded ? (
        <>
          {/* arms folded on the chest: right hand over left */}
          <path d="M138 92 q22 6 22 22" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M182 92 q-22 6 -22 22" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M150 114 h20" stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* hands raised to ear height for the opening takbir */}
          <path d="M138 84 q-16 -18 -22 -38" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M182 84 q16 -18 22 -38" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={114} cy={43} r={7} fill={SOFT} stroke={INK} strokeWidth={2.5} />
          <circle cx={206} cy={43} r={7} fill={SOFT} stroke={INK} strokeWidth={2.5} />
        </>
      )}
      {/* legs and feet: without them the torso floats above the ground line */}
      <path d="M150 158 v16 M170 158 v16" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <path d="M143 175 h14 M163 175 h14" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      {ground()}
    </svg>
  );
}

export function JanazahFigure({ kind, className }: { kind: JanazahFigureKind; className?: string }) {
  return (
    <div
      data-testid={`janazah-figure-${kind}`}
      className={cn("rounded-md border border-line/70 bg-surface/70 p-2", className)}
    >
      {kind === "rows" ? <Rows /> : <Standing folded={kind !== "takbir"} turned={kind === "salam"} />}
    </div>
  );
}