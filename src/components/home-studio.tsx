import Image from "next/image";
import Link from "next/link";
import { ServicePrice } from "@/components/service-price";
import { Reveal } from "@/components/ui/reveal";
import type { StudioService } from "@/lib/services";
import { ui } from "@/lib/ui";

export function HomeStudio({ services }: { services: StudioService[] }) {
  const featured = services.slice(0, 3);
  if (featured.length === 0) return null;

  return (
    <section id="studio" className={ui.sectionPad}>
      <div className={ui.sectionShell}>
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl min-w-0">
            <p className={ui.eyebrow}>Studio</p>
            <h2 className={`${ui.sectionTitle} mt-3`}>Book a chair</h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-neutral-600 sm:mt-4">
              Signature Abuja PMU appointments using the exact Yas Beauty Allure
              pigments we sell — mapping and aftercare included.
            </p>
          </div>
          <Link href="/services" className={`${ui.btnGhost} w-fit shrink-0`}>
            All services →
          </Link>
        </Reveal>

        <ul className="mt-10 grid grid-cols-1 gap-8 md:mt-12 md:grid-cols-3 md:gap-7">
          {featured.map((service, index) => (
            <li key={service.id} className="flex">
              <Reveal delay={index * 60} className="flex w-full">
                <article className="group flex w-full flex-col border border-line bg-surface">
                  <Link
                    href={`/book?service=${service.slug}`}
                    className="relative block aspect-[4/5] w-full overflow-hidden bg-paper-2"
                  >
                    <Image
                      src={service.image}
                      alt={service.name}
                      fill
                      className="object-cover transition duration-700 group-hover:scale-[1.03]"
                      sizes="(max-width:768px) 100vw, 33vw"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3 text-[10px] font-medium uppercase tracking-[0.22em] text-neutral-500">
                      <span className="tabular-nums">0{index + 1}</span>
                      <span>{service.duration}</span>
                    </div>

                    <h3 className="mt-3 font-serif text-2xl italic leading-tight text-ink sm:text-[1.65rem]">
                      <Link
                        href={`/book?service=${service.slug}`}
                        className="transition group-hover:opacity-70"
                      >
                        {service.name}
                      </Link>
                    </h3>

                    <p className="mt-2.5 flex-1 text-sm leading-relaxed text-neutral-600">
                      {service.summary}
                    </p>

                    <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-line pt-4">
                      <p className="text-sm font-medium tabular-nums text-ink">
                        <ServicePrice service={service} prefix="From " />
                      </p>
                      <Link
                        href={`/book?service=${service.slug}`}
                        className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink underline-offset-4 transition group-hover:underline"
                      >
                        Book →
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal
          delay={100}
          className="mt-10 flex flex-col gap-5 border-t border-line pt-8 sm:mt-12 md:flex-row md:items-center md:justify-between"
        >
          <div className="max-w-lg">
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-neutral-500">
              Not sure what to book?
            </p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Start with a 30-minute studio consultation to review your goals,
              undertone, and healing plan before booking a full procedure.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/book?service=consultation"
              className={`${ui.btnPrimary} w-full sm:w-auto`}
            >
              Book a consultation
            </Link>
            <Link
              href="/services"
              className={`${ui.btnSecondary} w-full sm:w-auto`}
            >
              View full menu
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
