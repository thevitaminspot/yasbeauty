import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { brandImages } from "@/lib/product-images";
import { site, whatsappHref } from "@/lib/site";
import { ui } from "@/lib/ui";

const channels = [
  {
    key: "whatsapp",
    label: "WhatsApp",
    value: site.phone,
    note: "Fastest reply",
    href: whatsappHref("Hi Yas Beauty Allure."),
    external: true,
  },
  {
    key: "instagram",
    label: "Instagram",
    value: site.instagramHandle,
    note: "Recent work",
    href: site.instagram,
    external: true,
  },
  {
    key: "email",
    label: "Email",
    value: site.email,
    note: "Orders & wholesale",
    href: `mailto:${site.email}`,
    external: false,
  },
  {
    key: "phone",
    label: "Phone",
    value: site.phone,
    note: "Studio line",
    href: `tel:${site.phoneHref}`,
    external: false,
  },
] as const;

/** Closing contact band — tonal paper-2 separation with framed studio portrait & direct channel directory */
export function HomeContact() {
  return (
    <section
      id="contact"
      className="border-t border-line bg-paper-2 py-14 sm:py-16 md:py-24"
    >
      <div className={ui.sectionShell}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-stretch lg:gap-14">
          <Reveal className="flex flex-col border border-line bg-surface">
            <div className="relative aspect-[4/3] w-full flex-1 overflow-hidden bg-neutral-100 sm:aspect-[16/10] lg:aspect-auto lg:min-h-[24rem]">
              <Image
                src={brandImages.studio}
                alt="Yas Beauty Allure Abuja studio"
                fill
                className="object-cover object-center"
                sizes="(max-width:1024px) 100vw, 45vw"
              />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-neutral-400">
                  Studio
                </p>
                <p className="mt-1 font-serif text-xl italic text-ink">
                  {site.address.full}
                </p>
              </div>
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-neutral-500">
                Est. 2019 · By appointment
              </p>
            </div>
          </Reveal>

          <Reveal
            delay={80}
            className="flex flex-col justify-between gap-10"
          >
            <div>
              <p className={ui.eyebrow}>Contact</p>
              <h2 className={`${ui.sectionTitle} mt-3`}>Talk to the studio</h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-600">
                Wholesale kits, pigment questions, or a chair booking — WhatsApp
                is the fastest line. Prefer a written note? Use the contact
                form.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a
                  href={whatsappHref("Hi Yas Beauty Allure.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${ui.btnPrimary} w-full sm:w-auto`}
                >
                  WhatsApp us
                </a>
                <Link
                  href="/contact"
                  className={`${ui.btnSecondary} w-full sm:w-auto`}
                >
                  Write a note
                </Link>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-neutral-500">
                Direct lines
              </p>
              <ul className="mt-3 divide-y divide-line border border-line bg-surface">
                {channels.map((channel) => (
                  <li key={channel.key}>
                    <a
                      href={channel.href}
                      target={channel.external ? "_blank" : undefined}
                      rel={channel.external ? "noopener noreferrer" : undefined}
                      className="group flex items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-ink hover:text-paper sm:px-5"
                    >
                      <span className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
                        <span className="w-24 shrink-0 text-[10px] font-medium uppercase tracking-[0.22em] text-neutral-500 transition-colors group-hover:text-neutral-400">
                          {channel.label}
                        </span>
                        <span className="truncate text-sm font-medium text-ink transition-colors group-hover:text-paper">
                          {channel.value}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="hidden text-[10px] uppercase tracking-[0.18em] text-neutral-400 transition-colors group-hover:text-neutral-400 sm:inline">
                          {channel.note}
                        </span>
                        <span
                          className="text-xs text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-paper"
                          aria-hidden
                        >
                          {channel.external ? "↗" : "→"}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
