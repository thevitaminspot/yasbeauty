import Link from "next/link";
import { ContactIconRow } from "@/components/contact-icons";
import { FooterAccountLinks } from "@/components/footer-account-links";
import { Logo } from "@/components/logo";
import { site } from "@/lib/site";

const shopLinks = [
  { href: "/shop", label: "All products" },
  { href: "/collections/lip-pigments", label: "Lip pigments" },
  { href: "/collections/brow-pigments", label: "Brow & liner" },
  { href: "/collections/aftercare", label: "Aftercare" },
  { href: "/collections/kits", label: "Kits & tools" },
] as const;

const studioLinks = [
  { href: "/services", label: "Services" },
  { href: "/book", label: "Book appointment" },
  { href: "/contact", label: "Contact" },
] as const;

const legalLinks = [
  { href: "/shipping", label: "Shipping & returns" },
  { href: "/privacy", label: "Privacy & cookies" },
  { href: "/terms", label: "Terms of service" },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-ink text-paper">
      <div className="mx-auto max-w-[1340px] px-4 py-14 sm:px-6 md:py-16 lg:px-10">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand + Abuja summary + social icons */}
          <div className="lg:col-span-4">
            <Logo variant="inverse" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-400">
              Sterile nano pigments for melanin-rich skin and private PMU
              appointments at {site.address.label} — est. 2019.
            </p>
            <ContactIconRow tone="onDark" className="mt-6" />
          </div>

          {/* Shop */}
          <div className="lg:col-span-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-neutral-500">
              Shop
            </p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {shopLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-neutral-300 transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Studio & Account */}
          <div className="lg:col-span-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-neutral-500">
              Studio &amp; Account
            </p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {studioLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-neutral-300 transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <FooterAccountLinks />
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-neutral-500">
              Policies
            </p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-neutral-300 transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1340px] flex-col gap-1 px-4 py-5 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <p>© 2026 {site.name}</p>
          <a
            href={site.address.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-neutral-300"
          >
            {site.address.full} ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
