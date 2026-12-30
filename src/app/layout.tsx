import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { THEME_FOUC_SCRIPT } from "@concepts-run/kit";
import { ConceptsFooter } from "@concepts-run/kit/ui";
import { SiteHeader } from "@/components/SiteHeader";
import { getSiteNavLinks, getSubjects } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: {
    default: "Robotics Concepts — Interactive Robotics Fundamentals",
    template: "%s · Robotics Concepts",
  },
  description: "Build spatial and physical robotics intuition visually in the browser — from coordinate frames and kinematics to dynamics, SLAM, and modern robot learning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const subjects = getSubjects();
  const navLinks = getSiteNavLinks(subjects);

  return (
    <html
      lang="en"
      data-concepts-site="robotics"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <link
          rel="alternate"
          type="text/plain"
          title="llms.txt"
          href="/llms.txt"
        />
        <link
          rel="alternate"
          type="application/json"
          title="AI Agent Index"
          href="/agent/index.json"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_FOUC_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <SiteHeader navLinks={navLinks} />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <ConceptsFooter
          site="robotics"
          middleColumnTitle="On This Site"
          middleColumnContent={
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/blog"
                  className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--brand-accent)]"
                >
                  Blog
                </Link>
              </li>
              <li>
                <Link
                  href="/glossary"
                  className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--brand-accent)]"
                >
                  Glossary
                </Link>
              </li>
              <li>
                <Link
                  href="/resources"
                  className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--brand-accent)]"
                >
                  Resources
                </Link>
              </li>
              {subjects.map((subject) => (
                <li key={subject.slug}>
                  <Link
                    href={subject.href}
                    className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--brand-accent)]"
                  >
                    {subject.name}
                  </Link>
                </li>
              ))}
            </ul>
          }
        />
      </body>
    </html>
  );
}
