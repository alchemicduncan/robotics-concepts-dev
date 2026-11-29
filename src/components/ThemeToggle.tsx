"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "color-scheme";

function getSystemScheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredScheme(): "light" | "dark" | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function applyMeta(value: "light" | "dark" | null) {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]'
  );
  if (meta) {
    meta.content = value ?? "light dark";
  }
}

export function ThemeToggle() {
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      applyMeta(getStoredScheme());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const handleToggle = () => {
    const stored = getStoredScheme();
    const system = getSystemScheme();
    const rendered = stored ?? system;
    const target: "light" | "dark" = rendered === "dark" ? "light" : "dark";

    if (target === system) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Still apply to page even if storage is unavailable
      }
      applyMeta(null);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, target);
      } catch {
        // Still apply to page even if storage is unavailable
      }
      applyMeta(target);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="theme-toggle inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2 text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
    >
      <span className="icon-to-dark items-center gap-1.5">
        <Moon className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Switch to dark theme</span>
      </span>
      <span className="icon-to-light items-center gap-1.5">
        <Sun className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Switch to light theme</span>
      </span>
    </button>
  );
}
