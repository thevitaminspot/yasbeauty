import type { MetadataRoute } from "next";
import { getCanonicalSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = getCanonicalSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/mail",
        "/account",
        "/api/",
        "/checkout",
        "/cart",
        "/sign-in",
        "/sign-up",
        "/search",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
