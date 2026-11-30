import type { Metadata } from "next";
import { HomeClients } from "@/components/home-clients";
import { HomeCollections } from "@/components/home-collections";
import { HomeContact } from "@/components/home-contact";
import { HomeHero } from "@/components/home-hero";
import { HomeShadeStudio } from "@/components/home-shade-studio";
import { HomeStudio } from "@/components/home-studio";
import { getProducts } from "@/lib/products";
import { homeStudioSlugs } from "@/lib/services";
import {
  absoluteUrl,
  getCanonicalSiteUrl,
  serializeJsonLd,
  site,
} from "@/lib/site";
import { getServices } from "@/lib/studio-services";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [products, services] = await Promise.all([
    getProducts(),
    getServices(),
  ]);

  const preferred = homeStudioSlugs
    .map((slug) => services.find((s) => s.slug === slug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const featuredServices = services.filter((s) => s.featured).slice(0, 4);
  const studio =
    preferred.length >= 3
      ? preferred
      : featuredServices.length >= 3
        ? featuredServices
        : services.slice(0, 4);

  const siteUrl = getCanonicalSiteUrl();
  const studioJsonLd = {
    "@context": "https://schema.org",
    "@type": ["BeautySalon", "LocalBusiness"],
    "@id": `${siteUrl}/#studio`,
    name: site.name,
    url: siteUrl,
    logo: absoluteUrl("/brand/yba-logo.png"),
    image: [
      absoluteUrl("/hero/noxe-smoky-v2.jpg"),
      absoluteUrl("/hero/studio-v2.jpg"),
    ],
    description:
      "Abuja permanent makeup (PMU) studio specializing in nano brows, lip blush, permanent eyeliner, artist training, and professional semi-permanent nano pigments.",
    foundingDate: String(site.foundingYear),
    telephone: site.phone,
    email: site.email,
    priceRange: "₦₦",
    sameAs: [site.instagram],
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      addressCountry: "NG",
    },
    hasMap: site.address.mapsUrl,
    areaServed: [
      { "@type": "City", name: "Abuja" },
      { "@type": "Country", name: "Nigeria" },
    ],
    potentialAction: {
      "@type": "ReserveAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/book`,
        actionPlatform: [
          "https://schema.org/DesktopWebPlatform",
          "https://schema.org/MobileWebPlatform",
        ],
      },
      result: {
        "@type": "Reservation",
        name: "PMU Studio Appointment",
      },
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Abuja PMU Studio Services",
      itemListElement: services.map((service) => ({
        "@type": "Offer",
        url: `${siteUrl}/book?service=${encodeURIComponent(service.slug)}`,
        priceCurrency: "NGN",
        price: service.fromPrice,
        itemOffered: {
          "@type": "Service",
          name: service.name,
          description: service.summary,
          image: absoluteUrl(service.image),
        },
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(studioJsonLd) }}
      />
      <HomeHero />
      <HomeCollections products={products} />
      <HomeShadeStudio />
      <HomeStudio services={studio} />
      <HomeClients />
      <HomeContact />
    </>
  );
}
