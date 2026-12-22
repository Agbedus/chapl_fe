import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { ConsentBanner } from "@/components/consent";
import { ThemeProvider } from "@/components/theme-provider";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
});

const TITLE = `${SITE_NAME} — one church, every branch, every name`;

// `metadataBase` is where links in previews resolve: shared pages say
// `/s/{id}`, and a chat app needs the whole address. A page that sets its
// own title or picture overrides these; every other page shares them.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: SITE_DESCRIPTION },
};

// `cover` lets the page run under a phone's notch and home indicator, which
// is what makes `env(safe-area-inset-bottom)` non-zero — the tab bar pads by
// it so it is not sitting on top of the swipe-up bar. The theme colour is
// `--paper` in each scheme, so a phone's address bar is the page's own.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1115" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolage.variable} ${instrument.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        {/* The first thing a keyboard reaches: past the navigation to the
            page itself. Every layout's content is a <main id="main">. */}
        <a href="#main" className="skip-link">Skip to content</a>
        <ThemeProvider>
          {children}
          <ConsentBanner />
        </ThemeProvider>
      </body>
    </html>
  );
}
