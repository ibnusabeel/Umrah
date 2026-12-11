import type { Config } from "tailwindcss";

/**
 * Every semantic value here is a CSS variable from styles/tokens.css (DESIGN.md §Design tokens).
 * Components must use these names ("bg-surface", "text-text-soft", "rounded-lg", "duration-base")
 * and must never write raw hex — that is what keeps light/dark and the contrast audit honest.
 *
 * v2 redesign: the palette is bg / surface / primary / gold / blush / sky / text / line, and the
 * two families are Sarabun (ui) and Hussaini Nastaleeq (ar).
 */
const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "var(--c-bg)", deep: "var(--c-bg-deep)" },
        surface: {
          DEFAULT: "var(--c-surface)",
          tint: "var(--c-surface-tint)",
          raised: "var(--c-surface-raised)",
        },
        primary: {
          DEFAULT: "var(--c-primary)",
          soft: "var(--c-primary-soft)",
          ink: "var(--c-primary-ink)",
          foreground: "var(--c-on-primary)",
        },
        gold: { DEFAULT: "var(--c-gold)", soft: "var(--c-gold-soft)", ink: "var(--c-gold-ink)" },
        blush: { DEFAULT: "var(--c-blush)", soft: "var(--c-blush-soft)", ink: "var(--c-blush-ink)" },
        sky: { soft: "var(--c-sky-soft)", ink: "var(--c-sky-ink)" },
        text: {
          DEFAULT: "var(--c-text)",
          soft: "var(--c-text-soft)",
          muted: "var(--c-text-muted)",
        },
        line: { DEFAULT: "var(--c-line)", strong: "var(--c-line-strong)" },
        border: "var(--c-border)",
        danger: "var(--c-danger-ink)",
        success: "var(--c-success-ink)",
        focus: "var(--c-focus)",
        overlay: "var(--c-overlay)",
        highlight: "var(--c-highlight)",
        celebrate: { DEFAULT: "var(--c-celebrate)", soft: "var(--c-celebrate-soft)" },
        storage: { DEFAULT: "var(--c-storage)", ink: "var(--c-storage-ink)" },
        brand: {
          DEFAULT: "var(--c-brand)",
          deep: "var(--c-brand-deep)",
          ink: "var(--c-brand-ink)",
          "ink-soft": "var(--c-brand-ink-soft)",
          "ink-muted": "var(--c-brand-ink-muted)",
          line: "var(--c-brand-line)",
          ring: "var(--c-brand-ring)",
        },
        /* v3 Noor: the constant night room behind the 3D objects, and the flat shelf edge. */
        night: { DEFAULT: "var(--c-night)", mid: "var(--c-night-2)" },
        lamp: "var(--c-lamp)",
        shelf: "var(--c-shelf)",
        halo: "var(--c-halo)",
        "hairline-gold": "var(--c-hairline-gold)",
      },
      fontFamily: {
        ui: "var(--font-ui)",
        ar: "var(--font-ar)",
      },
      fontWeight: {
        regular: "var(--fw-regular)",
        strong: "var(--fw-strong)",
        display: "var(--fw-display)",
      },
      fontSize: {
        // Weights resolve through CSS vars so html[lang="ar"] --fw-strong:400 is not inert.
        counter: ["var(--type-counter)", { lineHeight: "var(--type-counter-lh)", fontWeight: "var(--fw-display)" }],
        display: ["var(--type-display)", { lineHeight: "var(--type-display-lh)", fontWeight: "var(--fw-display)" }],
        h1: ["var(--type-h1)", { lineHeight: "var(--type-h1-lh)", fontWeight: "var(--fw-display)" }],
        h2: ["var(--type-h2)", { lineHeight: "var(--type-h2-lh)", fontWeight: "var(--fw-strong)" }],
        h3: ["var(--type-h3)", { lineHeight: "var(--type-h3-lh)", fontWeight: "var(--fw-strong)" }],
        reading: [
          "var(--type-reading)",
          { lineHeight: "var(--type-reading-lh)", letterSpacing: "var(--tracking-body)" },
        ],
        body: ["var(--type-body)", { lineHeight: "var(--type-body-lh)", letterSpacing: "var(--tracking-body)" }],
        bodysm: ["var(--type-body-sm)", { lineHeight: "var(--type-body-sm-lh)", letterSpacing: "var(--tracking-body)" }],
        label: ["var(--type-label)", { lineHeight: "var(--type-label-lh)", fontWeight: "var(--fw-strong)", letterSpacing: "var(--tracking-label)" }],
        caption: ["var(--type-caption)", { lineHeight: "var(--type-caption-lh)", letterSpacing: "var(--tracking-label)" }],
        "arabic-card": ["var(--type-arabic-card)", { lineHeight: "var(--type-arabic-card-lh)" }],
        "arabic-detail": ["var(--type-arabic-detail)", { lineHeight: "var(--type-arabic-detail-lh)" }],
        // S-4 +1 glyph: 46/600, a real face (not font-bold, which resolved to 600 only by accident).
        plus1: ["2.875rem", { lineHeight: "1", fontWeight: "var(--fw-display)" }],
      },
      spacing: {
        1: "var(--sp-1)",
        2: "var(--sp-2)",
        3: "var(--sp-3)",
        4: "var(--sp-4)",
        5: "var(--sp-5)",
        6: "var(--sp-6)",
        8: "var(--sp-8)",
        10: "var(--sp-10)",
        12: "var(--sp-12)",
        16: "var(--sp-16)",
        gutter: "var(--gutter)",
        nav: "var(--nav-bar-h)",
        appbar: "var(--app-bar-h)",
        rail: "var(--rail-w)",
        "sticky-bar": "var(--sticky-bar-h)",
      },
      borderRadius: {
        xs: "var(--r-xs)",
        sm: "var(--r-sm)",
        md: "var(--r-md)",
        lg: "var(--r-lg)",
        xl: "var(--r-xl)",
        "2xl": "var(--r-2xl)",
        full: "var(--r-full)",
      },
      boxShadow: {
        card: "var(--sh-card)",
        raised: "var(--sh-raised)",
        counter: "var(--sh-counter)",
        sheet: "var(--sh-sheet)",
        press: "var(--sh-press)",
        brand: "var(--sh-brand)",
        shelf: "var(--sh-shelf)",
        glow: "var(--sh-glow)",
      },
      transitionDuration: {
        fast: "var(--dur-fast)",
        base: "var(--dur-base)",
        slow: "var(--dur-slow)",
      },
      transitionTimingFunction: {
        out: "var(--ease-out)",
        "in-out": "var(--ease-in-out)",
        spring: "var(--ease-spring)",
      },
      zIndex: {
        nav: "var(--z-nav)",
        banner: "var(--z-banner)",
        sheet: "var(--z-sheet)",
        popover: "var(--z-popover)",
        toast: "var(--z-toast)",
      },
      maxWidth: {
        content: "var(--content-max)",
        prose: "var(--measure-body)",
        arabic: "var(--measure-arabic)",
      },
      minHeight: {
        touch: "var(--tap-min)",
        cell: "4.5rem",
        comfortable: "var(--tap-comfortable)",
        primary: "var(--tap-primary)",
        chip: "var(--tap-chip)",
      },
      minWidth: {
        touch: "var(--tap-min)",
      },
    },
  },
  plugins: [],
};
export default config;
