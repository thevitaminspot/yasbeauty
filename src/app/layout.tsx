import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { isAuthEnabled } from "@/lib/auth-config";
import { ClerkRootProvider } from "@/components/clerk-root-provider";
import { getCanonicalSiteUrl } from "@/lib/site";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const siteUrl = getCanonicalSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default:
      "Yas Beauty Allure — Abuja PMU Studio, Chair Bookings & Nano Pigments",
    template: "%s | Yas Beauty Allure",
  },
  description:
    "Book nano brows, lip blush, permanent eyeliner, and artist training at our Abuja PMU studio — or shop professional semi-permanent nano pigments, lamination kits, and post-procedure aftercare.",
  keywords: [
    "Yas Beauty Allure",
    "Abuja PMU studio",
    "nano brows Abuja",
    "lip blush Abuja",
    "permanent eyeliner Abuja",
    "brow lamination Abuja",
    "PMU training Nigeria",
    "semi-permanent lip pigments Nigeria",
    "nano pigments",
    "PMU aftercare",
  ],
  authors: [{ name: "Yas Beauty Allure", url: siteUrl }],
  creator: "Yas Beauty Allure",
  publisher: "Yas Beauty Allure",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title:
      "Yas Beauty Allure — Abuja PMU Studio, Chair Bookings & Nano Pigments",
    description:
      "Reserve your Abuja PMU chair for nano brows, lip blush, eyeliner, or artist training — and shop our professional semi-permanent pigments and aftercare.",
    url: siteUrl,
    siteName: "Yas Beauty Allure",
    type: "website",
    locale: "en_NG",
    images: [
      {
        url: "/hero/noxe-smoky-v2.jpg",
        width: 1000,
        height: 1000,
        alt: "Yas Beauty Allure Abuja PMU studio and nano pigments",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Yas Beauty Allure — Abuja PMU Studio & Nano Pigments",
    description:
      "Book Abuja PMU appointments or shop semi-permanent lip and brow nano pigments, kits, and aftercare.",
    images: ["/hero/noxe-smoky-v2.jpg"],
  },
  icons: { icon: "/brand/yba-logo.png", apple: "/brand/yba-logo.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const authOn = isAuthEnabled();

  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${cormorant.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-paper text-ink antialiased">
        {authOn ? (
          <ClerkRootProvider>{children}</ClerkRootProvider>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
