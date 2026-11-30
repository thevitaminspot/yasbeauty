"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  name: string;
  images: string[];
};

export function ProductGallery({ name, images }: Props) {
  const gallery = images.length > 0 ? images : [];
  const [active, setActive] = useState(0);
  const safeActive =
    gallery.length > 0 ? Math.min(active, gallery.length - 1) : 0;
  const current = gallery[safeActive] ?? "";
  const hasMultiple = gallery.length > 1;

  function step(delta: number) {
    if (!hasMultiple) return;
    setActive((prev) => (prev + delta + gallery.length) % gallery.length);
  }

  if (!current) {
    return (
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-paper-2 ring-1 ring-black/[0.04]" />
    );
  }

  return (
    <div className="min-w-0">
      <div className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-paper-2 ring-1 ring-black/[0.04]">
        <Image
          key={current}
          src={current}
          alt={name}
          fill
          className="object-cover transition-transform duration-500 ease-out"
          priority
          sizes="(max-width:1024px) 100vw, 55vw"
        />

        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="absolute left-3.5 top-1/2 z-[2] inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/90 text-ink shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-ink hover:bg-ink hover:text-paper focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeftIcon />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="absolute right-3.5 top-1/2 z-[2] inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/90 text-ink shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-ink hover:bg-ink hover:text-paper focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRightIcon />
            </button>

            <span
              aria-live="polite"
              className="pointer-events-none absolute bottom-3.5 right-3.5 z-[2] rounded-full border border-black/5 bg-white/90 px-3 py-1 text-[11px] font-medium tabular-nums text-ink shadow-xs backdrop-blur-sm"
            >
              {safeActive + 1} / {gallery.length}
            </span>
          </>
        ) : null}
      </div>

      {hasMultiple ? (
        <ul
          className="no-scrollbar mt-3.5 flex gap-2.5 overflow-x-auto pb-1 sm:mt-4 sm:grid sm:grid-cols-5 sm:gap-3 sm:overflow-visible sm:pb-0"
          aria-label="Product thumbnails"
        >
          {gallery.map((src, index) => {
            const selected = index === safeActive;
            return (
              <li
                key={`${src}-${index}`}
                className="w-16 shrink-0 sm:w-auto"
              >
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`View image ${index + 1} of ${gallery.length}`}
                  aria-pressed={selected}
                  className={`relative block aspect-square w-full overflow-hidden rounded-xl bg-paper-2 transition-all duration-200 ${
                    selected
                      ? "opacity-100 ring-2 ring-ink ring-offset-2 ring-offset-paper"
                      : "opacity-65 ring-1 ring-black/[0.06] hover:opacity-100"
                  }`}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="120px"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function ChevronLeftIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
    >
      <path d="M12.5 5 7.5 10l5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
    >
      <path d="M7.5 5 12.5 10l-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
