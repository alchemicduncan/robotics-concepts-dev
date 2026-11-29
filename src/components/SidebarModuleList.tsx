"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import type { ModuleSpec } from "@/data/curriculum";
import { useProgress } from "./ProgressProvider";

export function SidebarModuleList({
  courseSlug,
  courseNumber,
  modules,
  currentModuleId,
}: {
  courseSlug: string;
  courseNumber: number;
  modules: ModuleSpec[];
  currentModuleId: string;
}) {
  const { hydrated, isModuleComplete } = useProgress();

  return (
    <ol className="space-y-1">
      {modules.map((item) => {
        const isCurrent = item.id === currentModuleId;
        const done = hydrated && isModuleComplete(item.id);
        return (
          <li key={item.id}>
            <Link
              href={`/courses/${courseSlug}/${item.slug}`}
              aria-current={isCurrent ? "page" : undefined}
              className={`site-nav-link flex items-baseline justify-between gap-2 rounded-md px-2.5 py-2 text-xs transition-colors ${
                isCurrent
                  ? "text-[var(--ink-primary)]"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <span className="flex items-baseline gap-2">
                <span className="font-mono text-[11px] opacity-75">
                  {courseNumber}.{item.number}
                </span>
                <span className="leading-snug">{item.title}</span>
              </span>
              {done && (
                <Check
                  className="h-3.5 w-3.5 shrink-0 self-center text-emerald-600 dark:text-emerald-400"
                  aria-label="Completed"
                />
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
