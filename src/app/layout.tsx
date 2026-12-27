import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { SITE_URL, profile } from "@/content/profile";
import "./globals.css";

const anybody = localFont({
  src: "../fonts/anybody.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
  variable: "--font-anybody",
  display: "swap",
  adjustFontFallback: false,
});
const schibsted = localFont({ src: "../fonts/schibsted.woff2", weight: "400 900", variable: "--font-schibsted", display: "swap" });

const title = "Melek Moalla, AI engineer you can play with";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s, by Melek Moalla" },
  description: profile.description,
  applicationName: profile.name,
  authors: [{ name: profile.name, url: profile.github }],
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: profile.name, title, description: profile.description, url: "/", locale: "en_US" },
  twitter: { card: "summary_large_image", title, description: profile.description },
};

export const viewport: Viewport = { themeColor: "#141b4d" };

const personLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${SITE_URL}/#person`,
  name: profile.name,
  url: `${SITE_URL}/`,
  image: {
    "@type": "ImageObject",
    "@id": `${SITE_URL}/#portrait`,
    contentUrl: `${SITE_URL}/melek-portrait.webp`,
    caption: "Portrait of Melek Moalla",
    width: 800,
    height: 1000,
  },
  email: `mailto:${profile.email}`,
  jobTitle: "AI engineering student",
  affiliation: { "@type": "CollegeOrUniversity", name: profile.school },
  address: { "@type": "PostalAddress", addressCountry: "TN" },
  sameAs: [profile.github, profile.linkedin],
  knowsAbout: ["Machine learning", "Reinforcement learning", "Computer vision", "TinyML", "AI agents"],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anybody.variable} ${schibsted.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="top">
          <Link href="/">Melek Moalla</Link>
          <nav aria-label="Main">
            <Link href="/#work">Projects</Link>
            <Link href="/#about">About</Link>
            <a href={profile.cv}>CV</a>
            <Link href="/#contact">Contact</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
