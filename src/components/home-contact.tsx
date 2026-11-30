import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { brandImages } from "@/lib/product-images";
import { site, whatsappHref } from "@/lib/site";
import { ui } from "@/lib/ui";

const channels = [
  {
    key: "studio",
    label: "Studio",
    value: site.address.label,
    href: site.address.mapsUrl,
    external: true,
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    value: site.phone,
    href: whatsappHref("Hi Yas Beauty Allure."),
    external: true,
  },
  {
    key: "instagram",
    label: "Instagram",
    value: site.instagramHandle,
    href: site.instagram,
    external: true,
  },
  {
    key: "email",
    label: "Email",
    value: site.email,
    href: `mailto:${site.email}`,
    external: false,
  },
  {
    key: "phone",
    label: "Phone",
    value: site.phone,
    href: `tel:${site.phoneHref}`,
    external: false,
  },
] as const;

export function HomeContact() {
  return (
    <section id="contact" className={ui.sectionPad}>
      <div className={ui.sectionShell}>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Left (5 cols): Framed studio visual */}
          <Reveal className="flex lg:col-span-5">
            <div className="relative flex w-full flex-col overflow-hidden rounded-3xl bg-paper-2 ring-1 ring-black/[0.05]">
              <div className="relative aspect-[4/3] w-full flex-1 lg:aspect-auto lg:min-h-[380px]">
                <Image
                  src={brandImages.studioBar}
                  alt="Yas Beauty Allure brow brushes and studio tools"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width:1024px) 100vw, 42vw"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
                  aria-hidden
                />
                <a
                  href={site.address.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/map absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/92 px-4 py-3 backdrop-blur-md ring-1 ring-black/[0.06] transition hover:bg-white"
                >
                  <p className="font-sans text-sm font-semibold tracking-[-0.015em] text-ink">
                    {site.address.label}
                  </p>
                  <p className="text-[11px] font-medium text-muted transition group-hover/map:text-ink">
                    Directions ↗
                  </p>
                </a>
              </div>
            </div>
          </Reveal>

          {/* Right (7 cols): Calm concierge copy + minimal channel list */}
          <Reveal
            delay={60}
            className="flex flex-col justify-between gap-8 lg:col-span-7"
          >
            <div>
              <h2 className={ui.sectionTitle}>Talk to the studio</h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-neutral-600">
                Shade guidance, wholesale artist kits, or Abuja chair bookings —
                message us directly.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href={whatsappHref("Hi Yas Beauty Allure.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group ${ui.btnPrimary}`}
                >
                  <span>WhatsApp us</span>
                  <span className={ui.ctaArrowCircle} aria-hidden>
                    ↗
                  </span>
                </a>
                <Link href="/contact" className={ui.btnSecondary}>
                  Contact form
                </Link>
              </div>
            </div>

            <ul className="divide-y divide-line border-y border-line">
              {channels.map((channel) => (
                <li key={channel.key}>
                  <a
                    href={channel.href}
                    target={channel.external ? "_blank" : undefined}
                    rel={channel.external ? "noopener noreferrer" : undefined}
                    className="group flex items-center justify-between gap-4 py-4 transition"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-6">
                      <span className="w-24 shrink-0 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                        {channel.label}
                      </span>
                      <span className="truncate text-sm font-medium text-ink transition-opacity group-hover:opacity-70 sm:text-[15px]">
                        {channel.value}
                      </span>
                    </span>
                    <span
                      className="shrink-0 text-sm text-neutral-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-ink"
                      aria-hidden
                    >
                      {channel.external ? "↗" : "→"}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
