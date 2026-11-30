/**
 * Shared monochrome luxury design tokens & component classes.
 * Primary palette: crisp pure white (#ffffff), soft stone surface (#f6f6f7), obsidian black (#0a0a0a).
 * Geometry: generous 16px–24px cards, full-pill CTAs/eyebrows/chips, wide airy spacing rhythm.
 */
export const ui = {
  /* Containers & vertical cadence */
  pageShell:
    "mx-auto max-w-[1340px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-24",
  pageShellNarrow:
    "mx-auto max-w-2xl px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-10 lg:py-28",
  sectionShell: "mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10",
  sectionPad: "bg-paper py-16 sm:py-20 lg:py-28",
  sectionPadSoft: "bg-paper-2 py-16 sm:py-20 lg:py-28",
  sectionPadInk: "bg-ink py-16 text-paper sm:py-20 lg:py-28",

  /* Eyebrows & Pills */
  eyebrow:
    "inline-flex items-center gap-2 rounded-full border border-line bg-paper-2 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.04em] text-neutral-700",
  eyebrowOnInk:
    "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.04em] text-neutral-200",
  eyebrowPlain:
    "text-[11px] font-medium uppercase tracking-[0.18em] text-muted",

  /* Typography — Geometric sans primary + two-tone muted tail + subtle serif italic accents */
  pageTitle:
    "mt-4 font-sans text-[clamp(2.1rem,6vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink",
  sectionTitle:
    "font-sans text-[clamp(1.75rem,4.2vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink",
  sectionTitleOnInk:
    "font-sans text-[clamp(1.75rem,4.2vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-paper",
  titleMuted: "font-normal text-muted",
  titleMutedOnInk: "font-normal text-neutral-400",
  titleSerifAccent: "font-serif font-normal italic tracking-[-0.01em]",
  pageLede:
    "mt-4 max-w-xl text-[15px] leading-relaxed text-neutral-600 sm:text-base",
  pageLedeOnInk:
    "mt-4 max-w-xl text-[15px] leading-relaxed text-neutral-400 sm:text-base",
  price:
    "text-base font-semibold tabular-nums tracking-[-0.015em] text-ink sm:text-[17px]",

  /* Buttons — Full-pill monochrome chrome */
  btnPrimary:
    "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-ink bg-ink px-6 py-3 text-[13px] font-medium tracking-[-0.01em] text-paper transition-all duration-200 hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:px-7",
  btnSecondary:
    "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-neutral-300 bg-white px-6 py-3 text-[13px] font-medium tracking-[-0.01em] text-ink transition-all duration-200 hover:border-ink hover:bg-ink hover:text-paper active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:px-7",
  btnPrimaryOnInk:
    "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white bg-white px-6 py-3 text-[13px] font-medium tracking-[-0.01em] text-ink transition-all duration-200 hover:bg-neutral-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:px-7",
  btnSecondaryOnInk:
    "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-[13px] font-medium tracking-[-0.01em] text-paper transition-all duration-200 hover:border-white hover:bg-white/15 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:px-7",
  btnGhost:
    "inline-flex min-h-11 items-center justify-center gap-1.5 text-[13px] font-medium text-neutral-700 underline-offset-4 transition hover:text-ink hover:underline",
  btnGhostOnInk:
    "inline-flex min-h-11 items-center justify-center gap-1.5 text-[13px] font-medium text-neutral-300 underline-offset-4 transition hover:text-white hover:underline",

  /* Shot-3 style circular arrow inside pill CTA */
  ctaArrowCircle:
    "inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs transition-transform duration-200 group-hover:translate-x-0.5",
  ctaArrowCircleOnLight:
    "inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-ink/10 text-xs transition-transform duration-200 group-hover:translate-x-0.5",

  /* Forms & Panels */
  fieldLabel:
    "block text-xs font-medium tracking-[-0.005em] text-neutral-700",
  fieldInput:
    "mt-2 box-border w-full min-w-0 max-w-full rounded-xl border border-line-strong bg-white px-4 py-3 text-base font-normal text-ink outline-none transition placeholder:text-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/5 sm:text-sm",
  panel:
    "min-w-0 overflow-hidden rounded-2xl border border-line bg-surface p-5 sm:p-7 md:p-8",
  panelSoft:
    "min-w-0 overflow-hidden rounded-2xl bg-paper-2 p-5 sm:p-7 md:p-8",

  /* Chips & Filter Pills */
  chip: "inline-flex min-h-10 items-center rounded-full px-4 py-2 text-xs font-medium tracking-[-0.005em] transition-all duration-200 sm:px-5",
  chipActive: "bg-ink text-paper",
  chipIdle:
    "border border-line bg-white text-neutral-700 hover:border-ink hover:text-ink",
} as const;
