import Image from "next/image";
import Link from "next/link";
import { ClientWorkStrip } from "@/components/client-work-strip";
import { ServicePrice } from "@/components/service-price";
import { Reveal } from "@/components/ui/reveal";
import { bookingDepositNaira } from "@/lib/booking-deposit";
import { editorialImages } from "@/lib/product-images";
import { formatNairaLabel, site } from "@/lib/site";
import { getServices } from "@/lib/studio-services";
import { ui } from "@/lib/ui";

export const metadata = {
  title: "Studio Services",
  description:
    "Book nano brows, lip blush, permanent eyeliner, consultations, and PMU training at Yas Beauty Allure Abuja.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const studioServices = await getServices();

  return (
    <div className="bg-paper">
      <section className="border-b border-line bg-paper">
        <div
          className={`${ui.pageShell} grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16`}
        >
          <div className="hero-copy min-w-0">
            <p className={ui.eyebrow}>Abuja PMU Studio</p>
            <h1 className={`${ui.pageTitle} max-w-[14ch]`}>
              Private chair work,{" "}
              <span className={ui.titleMuted}>healed to last.</span>
            </h1>
            <p className={ui.pageLede}>
              Procedures and hands-on training performed with the exact Yas
              Beauty Allure pigments we stock — mapped to your features, held
              with a booking deposit, and confirmed directly by our studio.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/book" className={`${ui.btnPrimary} group`}>
                <span>Book a chair</span>
                <span className={ui.ctaArrowCircle} aria-hidden>
                  →
                </span>
              </Link>
              <Link
                href="/book?service=consultation"
                className={ui.btnSecondary}
              >
                Book a consultation
              </Link>
            </div>

            <div className="mt-8 rounded-2xl bg-paper-2 p-5 sm:max-w-lg sm:p-6">
              <dl className="grid gap-5 sm:grid-cols-2 sm:gap-6">
                <div>
                  <dt className={ui.eyebrowPlain}>Deposits</dt>
                  <dd className="mt-2 text-sm font-medium text-ink">
                    ₦15,000 procedures · ₦250,000 training
                  </dd>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Applied toward your appointment total.
                  </p>
                </div>
                <div>
                  <dt className={ui.eyebrowPlain}>Studio</dt>
                  <dd className="mt-2 text-sm font-medium text-ink">
                    {site.address.label}
                  </dd>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    <a
                      href={site.address.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
                    >
                      Directions ↗
                    </a>{" "}
                    ·{" "}
                    <a
                      href={`mailto:${site.email}`}
                      className="underline decoration-neutral-300 underline-offset-4 transition hover:text-ink hover:decoration-ink"
                    >
                      Email studio
                    </a>
                  </p>
                </div>
              </dl>
            </div>
          </div>

          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-paper-2 sm:aspect-[5/4] lg:aspect-[4/5]">
            <Image
              src={editorialImages.studioInterior1}
              alt="Yas Beauty Allure private PMU studio in Abuja"
              fill
              priority
              className="hero-media object-cover"
              sizes="(max-width:1024px) 100vw, 46vw"
            />
          </div>
        </div>
      </section>

      <section className={ui.sectionPad}>
        <div className={ui.sectionShell}>
          <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className={ui.eyebrow}>Service Menu</p>
              <h2 className={`${ui.sectionTitle} mt-4`}>
                Chair work & training,{" "}
                <span className={ui.titleMuted}>
                  {studioServices.length} offerings.
                </span>
              </h2>
            </div>
            <Link
              href="/book"
              className={`${ui.btnGhost} w-fit sm:inline-flex`}
            >
              Skip to booking →
            </Link>
          </Reveal>

          <ul className="mt-10 grid gap-5 lg:grid-cols-2">
            {studioServices.map((service, index) => (
              <li key={service.id} className="flex">
                <Reveal delay={Math.min(index, 5) * 45} className="flex w-full">
                  <article className="group flex w-full flex-col gap-5 rounded-3xl border border-line bg-white p-4 transition-colors duration-200 hover:border-neutral-300 sm:flex-row sm:items-stretch sm:gap-6 sm:p-5">
                    <Link
                      href={`/book?service=${service.slug}`}
                      className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-paper-2 sm:aspect-[4/5] sm:w-40 md:w-44"
                    >
                      <Image
                        src={service.image}
                        alt={service.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        sizes="(max-width:640px) 100vw, 180px"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full bg-paper-2 px-3 py-1 text-[11px] font-medium text-neutral-700">
                            {service.duration}
                          </span>
                          <span className="text-xs text-muted tabular-nums">
                            {formatNairaLabel(bookingDepositNaira(service))}{" "}
                            deposit
                          </span>
                        </div>

                        <h3 className="mt-3 font-sans text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
                          <Link
                            href={`/book?service=${service.slug}`}
                            className="transition hover:opacity-70"
                          >
                            {service.name}
                          </Link>
                        </h3>

                        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                          {service.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                        <p className={ui.price}>
                          <ServicePrice service={service} />
                        </p>
                        <Link
                          href={`/book?service=${service.slug}`}
                          className={`${ui.btnSecondary} !min-h-10 !px-5 !py-2 text-xs`}
                        >
                          Book now →
                        </Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>

          <ClientWorkStrip limit={6} />
        </div>
      </section>
    </div>
  );
}
