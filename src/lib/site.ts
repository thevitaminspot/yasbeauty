export const site = {
  name: "Yas Beauty Allure",
  foundingYear: 2019,
  phone: "+234 814 224 6407",
  phoneHref: "+2348142246407",
  whatsapp: "2348142246407",
  email: "yasbeautyallure6@gmail.com",
  instagramHandle: "@yasbeautyallure",
  instagram: "https://instagram.com/yasbeautyallure",
  address: {
    street: "Quito 8, Maitama",
    city: "Abuja",
    region: "FCT",
    country: "Nigeria",
    label: "Quito 8, Maitama, Abuja",
    full: "Quito 8, Maitama, Abuja, Nigeria",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Quito+8%2C+Maitama%2C+Abuja%2C+Nigeria",
  },
};

export function getCanonicalSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim().replace(
    /\/$/,
    "",
  );
  if (prodHost) {
    return `https://${prodHost.replace(/^https?:\/\//i, "")}`;
  }
  const previewHost = process.env.VERCEL_URL?.trim().replace(/\/$/, "");
  if (previewHost) {
    return `https://${previewHost.replace(/^https?:\/\//i, "")}`;
  }
  return "https://www.yasbeautyallure.com";
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = getCanonicalSiteUrl();
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Safely serialize JSON-LD for `<script type="application/ld+json">` (prevents `</script>` XSS). */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function whatsappHref(message: string, phone = site.whatsapp) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function formatNairaLabel(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}
