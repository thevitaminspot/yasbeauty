import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Extracts the Clerk Frontend API origin (e.g. https://clerk.yasbeautyallure.com)
 * from NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY so custom production Clerk domains are
 * automatically permitted by Content-Security-Policy.
 */
function resolveClerkFrontendOrigin(): string | null {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  if (!key) return null;
  const match = key.match(/^pk_(?:test|live)_([A-Za-z0-9+/=_-]+)$/);
  if (!match) return null;
  try {
    const decoded = Buffer.from(match[1], "base64")
      .toString("utf8")
      .replace(/\$$/, "")
      .trim();
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(decoded)) {
      return `https://${decoded}`;
    }
  } catch {
    return null;
  }
  return null;
}

const clerkCustomOrigins = Array.from(
  new Set(
    [
      "https://clerk.yasbeautyallure.com",
      "https://accounts.yasbeautyallure.com",
      resolveClerkFrontendOrigin(),
    ].filter((origin): origin is string => Boolean(origin)),
  ),
).join(" ");

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://js.paystack.co https://*.clerk.accounts.dev https://*.clerk.com ${clerkCustomOrigins} https://challenges.cloudflare.com https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://res.cloudinary.com https://img.clerk.com https://images.clerk.dev",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self'${isDev ? " ws: wss:" : ""} https://api.cloudinary.com https://api.paystack.co https://checkout.paystack.com https://standard.paystack.co https://*.clerk.accounts.dev https://*.clerk.com ${clerkCustomOrigins} https://clerk-telemetry.com https://vitals.vercel-insights.com https://va.vercel-scripts.com`,
  `frame-src 'self' https://checkout.paystack.com https://standard.paystack.co https://js.paystack.co https://*.clerk.accounts.dev https://*.clerk.com ${clerkCustomOrigins} https://challenges.cloudflare.com`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.paystack.com https://standard.paystack.co",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
    qualities: [75, 100],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/(brand|hero|products|services|clients)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/api/admin/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, max-age=0",
          },
        ],
      },
      {
        source: "/api/paystack/verify",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, max-age=0",
          },
        ],
      },
    ];
  },
  experimental: {
    agentUpgrade: "security",
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
