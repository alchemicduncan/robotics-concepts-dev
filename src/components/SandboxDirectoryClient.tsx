"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  COURSES,
  RUNTIME_META,
  getAllSandboxes,
  type SandboxRuntime,
} from "@/data/curriculum";
import { SandboxHost } from "@/components/SandboxHost";

const RUNTIME_FILTERS: Array<{ id: "all" | SandboxRuntime; label: string }> = [
  { id: "all", label: "All runtimes" },
  { id: "native-canvas", label: RUNTIME_META["native-canvas"].shortLabel },
  { id: "marimo", label: RUNTIME_META.marimo.shortLabel },
  { id: "threejs", label: RUNTIME_META.threejs.shortLabel },
  { id: "mujoco-wasm", label: RUNTIME_META["mujoco-wasm"].shortLabel },
];

export function SandboxDirectoryClient() {
  const allSandboxes = useMemo(() => getAllSandboxes(), []);
  const [runtimeFilter, setRuntimeFilter] = useState<"all" | SandboxRuntime>(
    "all"
  );
  const [courseFilter, setCourseFilter] = useState<number | "all">("all");

  const filtered = useMemo(() => {
    return allSandboxes.filter((sb) => {
      if (runtimeFilter !== "all" && sb.runtime !== runtimeFilter) return false;
      if (courseFilter !== "all" && sb.courseNumber !== courseFilter)
        return false;
      return true;
    });
  }, [allSandboxes, runtimeFilter, courseFilter]);

  return (
    <div className="mt-8 space-y-6">
      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by runtime">
          {RUNTIME_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRuntimeFilter(opt.id)}
              aria-pressed={runtimeFilter === opt.id}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                runtimeFilter === opt.id
                  ? "bg-[var(--brand-accent)] text-white"
                  : "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="course-filter" className="text-[var(--ink-muted)]">
            Course:
          </label>
          <select
            id="course-filter"
            value={courseFilter}
            onChange={(e) =>
              setCourseFilter(
                e.target.value === "all" ? "all" : Number(e.target.value)
              )
            }
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
          >
            <option value="all">All 6 courses</option>
            {COURSES.map((c) => (
              <option key={c.id} value={c.number}>
                Course {c.number}: {c.shortTitle}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-xs text-[var(--ink-muted)]">
        Showing <strong className="text-[var(--ink-primary)]">{filtered.length}</strong>{" "}
        of {allSandboxes.length} interactive sandboxes
      </p>

      {/* Sandbox List */}
      <div className="space-y-6">
        {filtered.map((sb) => (
          <div key={sb.id} className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
              <Link
                href={`/courses/${sb.courseSlug}`}
                className="font-mono hover:text-[var(--brand-accent)] hover:underline"
              >
                Course 0{sb.courseNumber} · Module {sb.courseNumber}.
                {sb.moduleNumber}
              </Link>
            </div>
            <SandboxHost sandbox={sb} />
          </div>
        ))}
      </div>
    </div>
  );
}
