import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@world-map/core/styles.css";
import "./globals.css";
import { AppHeader } from "@/components/shell/AppHeader";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site-url";
import { ServiceWorkerRegister } from "@/components/shell/ServiceWorkerRegister";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_TITLE}`,
  },
  description: SITE_DESCRIPTION,
  keywords: ["philosophy", "quotes", "thinkers", "atlas", "verse relay", "collage", "source criticism"],
  openGraph: {
    type: "website",
    siteName: SITE_TITLE,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [{ url: "/images/hero-library.jpg", alt: "A candlelit scholar's library" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/images/hero-library.jpg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#ece1c8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Browser extensions (e.g. LanguageTool's data-lt-installed) inject attributes into <html>
  // before hydration. React documents suppressHydrationWarning for exactly this; it applies
  // to this element's attributes only, not to children.
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Public+Sans:wght@400;500;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,500;1,8..60,400&display=swap"
        />
      </head>
      <body className="min-h-dvh">
        <ServiceWorkerRegister />
        <AppHeader />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-12 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-outline-quiet px-4 py-6 pb-24 font-label text-xs text-outline sm:px-6 md:pb-6 lg:px-8">
          The Scholar&apos;s Library ·{" "}
          <Link href="/cabinet" className="hover:text-gold">Cabinet</Link> ·{" "}
          <Link href="/daily" className="hover:text-gold">Daily challenge</Link> ·{" "}
          <Link href="/review" className="hover:text-gold">Review</Link> ·{" "}
          <Link href="/classroom" className="hover:text-gold">Classroom</Link> ·{" "}
          <a href="/THIRD_PARTY_NOTICES.md" className="hover:text-gold">
            third-party notices
          </a>
        </footer>
      </body>
    </html>
  );
}
