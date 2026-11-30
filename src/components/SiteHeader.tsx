"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/courses", label: "Curriculum" },
  { href: "/sandboxes", label: "Sandboxes" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-page)]/90 backdrop-blur-md">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-[var(--ink-primary)]"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <circle
                cx="6"
                cy="18"
                r="2.2"
                fill="currentColor"
                opacity="0.85"
              />
              <line
                x1="6"
                y1="18"
                x2="19"
                y2="18"
                stroke="var(--axis-x)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line
                x1="6"
                y1="18"
                x2="6"
                y2="5"
                stroke="var(--axis-y)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line
                x1="6"
                y1="18"
                x2="15"
                y2="9"
                stroke="var(--axis-z)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="2 2.5"
              />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-tight sm:text-base">
            Robotics Concepts
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-2">
          <ul className="hidden items-center gap-1 sm:flex">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className="site-nav-link rounded-md px-3 py-2 text-sm text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden h-5 w-px bg-[var(--border-subtle)] sm:block" />

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] sm:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </nav>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 sm:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className="site-nav-link block rounded-md px-3 py-2 text-sm text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </header>
  );
}
