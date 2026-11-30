import Image from "next/image";
import Link from "next/link";
import { ServicePrice } from "@/components/service-price";
import { Reveal } from "@/components/ui/reveal";
import type { StudioService } from "@/lib/services";
import { site } from "@/lib/site";
import { ui } from "@/lib/ui";

export function HomeStudio({ services }: { services: StudioService[] }) {
  const featured = services.slice(0, 3);
  if (featured.length === 0) return null;

  return (
    <section id="studio" className={ui.sectionPad}>
      <div className={ui.sectionShell}>
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className={ui.sectionTitle}>Abuja Studio</h2>
            <p className="mt-2 text-sm text-muted">
              <a
                href={site.address.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 transition hover:text-ink"
              >
                <span>{site.address.label}</span>
                <span aria-hidden>↗</span>
              </a>
            </p>
          </div>

          <Link
            href="/services"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink transition hover:opacity-65"
          >
            <span>View all services</span>
            <span aria-hidden>→</span>
          </Link>
        </Reveal>

        <ul className="mt-10 grid grid-cols-1 gap-8 md:mt-12 md:grid-cols-3 lg:gap-9">
          {featured.map((service, index) => (
            <li key={service.id} className="flex">
              <Reveal delay={index * 60} className="flex w-full">
                <article className="group flex w-full flex-col">
                  <Link
                    href={`/book?service=${service.slug}`}
                    className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-paper-2 ring-1 ring-black/[0.04]"
                  >
                    <Image
                      src={service.image}
                      alt={service.name}
                      fill
                      className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                      sizes="(max-width:768px) 100vw, 33vw"
                    />
                  </Link>

                  <div className="mt-4 flex flex-1 flex-col">
                    <p className="text-xs font-medium text-muted">
                      {service.duration}
                    </p>

                    <h3 className="mt-1 font-sans text-lg font-semibold tracking-[-0.02em] text-ink sm:text-xl">
                      <Link
                        href={`/book?service=${service.slug}`}
                        className="transition group-hover:opacity-70"
                      >
                        {service.name}
                      </Link>
                    </h3>

                    <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-neutral-600">
                      {service.summary}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5">
                      <p className="text-sm font-semibold tabular-nums tracking-[-0.015em] text-ink sm:text-[15px]">
                        <ServicePrice service={service} prefix="From " />
                      </p>
                      <Link
                        href={`/book?service=${service.slug}`}
                        className="inline-flex items-center gap-1 text-[13px] font-medium text-ink transition hover:opacity-65"
                      >
                        <span>Book</span>
                        <span aria-hidden>→</span>
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
