"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Reveal } from "@/components/ui/reveal";
import { shadesForLine, type ShadeLine } from "@/lib/shade-palette";
import { ui } from "@/lib/ui";

const SHADE_NOTES: Record<string, string> = {
  "lip-amore":
    "Soft rose-petal lip blush calibrated to heal clean and natural on melanin-rich skin.",
  "lip-bloody-mary":
    "High-saturation classic red that settles plush and refined without turning harsh.",
  "lip-sweet-lips":
    "Luminous coral pink that lifts muted lip beds with a sunlit flush.",
  "lip-lapel":
    "Warm orange neutralizer for cancelling cool or dark lip undertones cleanly.",
  "lip-salamander":
    "Vibrant orange-red that warms cool tones and heals into confident coral-terracotta.",
  "brow-smoky-black":
    "Diffused charcoal engineered for crisp hair strokes without flat blue shift.",
  "brow-black-brown":
    "Balanced ash brown built for ombré powder and combo brows that resist red fading.",
  "brow-melanin-brown":
    "Rich warm espresso-brown tailored specifically for golden and deeper melanin tones.",
};

export function HomeShadeStudio() {
  const [line, setLine] = useState<ShadeLine>("lips");
  const shades = useMemo(() => shadesForLine(line), [line]);
  const [activeId, setActiveId] = useState(shades[0]?.id ?? "");

  const active = shades.find((s) => s.id === activeId) ?? shades[0] ?? null;

  function switchLine(nextLine: ShadeLine) {
    setLine(nextLine);
    const first = shadesForLine(nextLine)[0];
    if (first) setActiveId(first.id);
  }

  if (!active) return null;

  const note =
    SHADE_NOTES[active.id] ??
    "10ml gamma-ray sterilized nano pigment formulated to heal true on melanin-rich skin.";

  return (
    <section
      id="shade-studio"
      className={`${ui.sectionPadSoft} scroll-mt-20`}
    >
      <div className={ui.sectionShell}>
        {/* Header: Shade studio + 2-button pill toggle */}
        <Reveal className="flex flex-wrap items-center justify-between gap-4">
          <h2 className={ui.sectionTitle}>Shade studio</h2>

          <div
            className="inline-flex rounded-full border border-line bg-white p-1"
            role="tablist"
            aria-label="Pigment line"
          >
            {(
              [
                { id: "lips", label: "Lips" },
                { id: "brows", label: "Brows" },
              ] as const
            ).map((tab) => {
              const selected = line === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => switchLine(tab.id)}
                  className={`min-h-9 rounded-full px-5 py-1.5 text-xs font-medium transition-all duration-200 ${
                    selected
                      ? "bg-ink text-paper"
                      : "text-neutral-600 hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Clean 2-column showcase */}
        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left (6 cols): Clean bottle & swatch photograph */}
          <Reveal className="lg:col-span-6">
            <div className="relative aspect-square overflow-hidden rounded-3xl bg-white ring-1 ring-black/[0.05] sm:aspect-[4/3]">
              <Image
                key={active.id}
                src={active.image}
                alt={`${active.name} — ${active.shade}`}
                fill
                className="object-cover transition duration-500"
                sizes="(max-width:1024px) 100vw, 48vw"
              />
            </div>
          </Reveal>

          {/* Right (6 cols): Tactile swatch row + active shade details + CTA */}
          <Reveal delay={60} className="lg:col-span-6">
            <ul
              className="flex flex-wrap items-center gap-x-5 gap-y-4"
              role="listbox"
              aria-label={`${line} pigment shades`}
            >
              {shades.map((shade) => {
                const selected = shade.id === active.id;
                return (
                  <li key={shade.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => setActiveId(shade.id)}
                      className="group flex items-center gap-2.5 py-1 text-left transition"
                    >
                      <span
                        className={`size-6 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-110 ${
                          selected
                            ? "ring-2 ring-ink ring-offset-2 ring-offset-paper-2"
                            : "ring-1 ring-black/15"
                        }`}
                        style={{ backgroundColor: shade.hex }}
                        aria-hidden
                      />
                      <span
                        className={`text-xs tracking-[-0.005em] transition-colors ${
                          selected
                            ? "font-semibold text-ink"
                            : "font-medium text-neutral-500 group-hover:text-ink"
                        }`}
                      >
                        {shade.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 border-t border-line pt-8">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                {active.shade} · 10ml sterile
              </p>

              <h3 className="mt-2 font-sans text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
                {active.name}
              </h3>

              <p className="mt-1.5 font-serif text-xl italic text-neutral-600">
                {active.tagline}
              </p>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-600">
                {note}
              </p>

              <div className="mt-8">
                <Link
                  href={`/products/${active.slug}`}
                  className={`group ${ui.btnPrimary}`}
                >
                  <span>View {active.name}</span>
                  <span className={ui.ctaArrowCircle} aria-hidden>
                    →
                  </span>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
