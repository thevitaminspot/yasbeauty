import Image from "next/image";
import Link from "next/link";
import { brandImages } from "@/lib/product-images";
import { ui } from "@/lib/ui";

/**
 * Hero: one pigment field, brand stack, two CTAs.
 * Mobile: bottom lockup. md+: centered on both axes.
 */
export function HomeHeroChroma() {
  return (
    <section className="hero-chroma relative -mt-[var(--header-h)] flex h-[100dvh] min-h-[32rem] flex-col overflow-hidden bg-ink text-paper md:min-h-[36rem] md:max-h-[52rem]">
      <div className="absolute inset-0" aria-hidden>
        <Image
          src={brandImages.collectionLips}
          alt=""
          fill
          priority
          className="hero-media object-cover object-[68%_28%] sm:object-[58%_32%] md:object-center"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/50 md:bg-gradient-to-b md:from-black/55 md:via-black/30 md:to-black/55" />
      </div>

      <div className="relative z-[1] mx-auto flex h-full w-full max-w-7xl flex-1 flex-col justify-end px-4 pt-[calc(var(--header-h)+0.75rem)] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-9 md:items-center md:justify-center md:pb-10 md:text-center">
        <p className="hero-chroma-edge pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 text-[10px] font-medium uppercase tracking-[0.32em] text-white/45 md:right-8 lg:block">
          Abuja · Est. 2019
        </p>

        <div className="hero-copy flex w-full max-w-3xl flex-col gap-0 md:items-center">
          <h1 className="font-serif text-[clamp(2.6rem,11vw,6.25rem)] font-medium leading-[0.88] tracking-[-0.04em] text-white">
            <span className="block">Yas Beauty</span>
            <span className="mt-1 block italic text-white/92">Allure</span>
          </h1>
          <span
            className="hero-chroma-rule mt-4 block h-px w-14 bg-white/70 sm:mt-5 sm:w-24 md:mx-auto"
            aria-hidden
          />
          <p className="mt-3 max-w-md text-sm leading-relaxed text-neutral-200 sm:mt-4 md:mx-auto">
            Lip and brow shades we mix in-chair — ready for your kit, or a seat
            in the studio.
          </p>
          <div className="mt-6 flex w-full flex-col gap-2.5 sm:mt-7 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-3 md:justify-center">
            <Link href="/shop" className={ui.btnPrimaryOnInk}>
              Shop pigments
            </Link>
            <Link href="/book" className={ui.btnSecondaryOnInk}>
              Book studio
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
