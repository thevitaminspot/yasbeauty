import Image from "next/image";
import Link from "next/link";
import { brandImages } from "@/lib/product-images";
import { ui } from "@/lib/ui";

/**
 * Full-bleed Yas Beauty Allure pink lip-pigment hero.
 * Full viewport height below 2xl; fixed 780px height at 2xl and higher.
 */
export function HomeHeroChroma() {
  return (
    <section
      aria-label="Yas Beauty Allure Abuja Studio and Nano Pigments"
      className="relative flex min-h-[calc(100svh-var(--header-h))] flex-col overflow-hidden bg-ink text-paper 2xl:h-[780px] 2xl:min-h-[780px] 2xl:max-h-[780px]"
    >
      <div className="absolute inset-0" aria-hidden>
        <Image
          src={brandImages.collectionLips}
          alt=""
          fill
          priority
          className="hero-media object-cover object-[68%_28%] sm:object-[58%_32%] md:object-center"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/32 to-black/45 md:bg-gradient-to-b md:from-black/48 md:via-black/28 md:to-black/52" />
      </div>

      <div className="relative z-[1] mx-auto flex w-full max-w-[1340px] flex-1 flex-col justify-end px-4 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-12 md:items-center md:justify-center md:py-16 md:text-center lg:px-10">
        <div className="hero-copy flex w-full max-w-2xl flex-col md:items-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-white/80">
            Abuja PMU Studio · Est. 2019
          </p>

          <h1 className="mt-4 font-serif text-[clamp(2.85rem,10vw,6.25rem)] font-medium leading-[0.9] tracking-[-0.03em] text-white">
            <span className="block">Yas Beauty</span>
            <span className="mt-1 block italic text-white/95">Allure</span>
          </h1>

          <span
            className="mt-5 block h-px w-16 bg-white/65 sm:mt-6 sm:w-20 md:mx-auto"
            aria-hidden
          />

          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/90 sm:mt-5 sm:text-base md:mx-auto">
            Bespoke nano brows, lip blush, and permanent eyeliner in Abuja —
            crafted with our own sterile, melanin-tested nano pigments.
          </p>

          <p className="mt-2 text-xs tracking-[0.04em] text-white/70 md:mx-auto">
            Reserve a private chair, or shop the exact shades we pour.
          </p>

          <div className="mt-7 flex w-full flex-col gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:flex-wrap md:justify-center">
            <Link
              href="/book"
              className={`group ${ui.btnPrimaryOnInk} w-full sm:w-auto`}
            >
              <span>Book an appointment</span>
              <span className={ui.ctaArrowCircleOnLight} aria-hidden>
                →
              </span>
            </Link>
            <Link
              href="/shop"
              className={`${ui.btnSecondaryOnInk} w-full sm:w-auto`}
            >
              Shop pigments
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
