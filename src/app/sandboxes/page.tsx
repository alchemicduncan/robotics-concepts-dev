import type { Metadata } from "next";
import { TOTAL_SANDBOXES } from "@/data/curriculum";
import { SandboxDirectoryClient } from "@/components/SandboxDirectoryClient";

export const metadata: Metadata = {
  title: "Interactive Labs",
  description: `Explore all ${TOTAL_SANDBOXES} hands-on browser sandboxes across coordinate frames, kinematics, motion planning, PID control, state estimation, and robot learning.`,
};

export default function SandboxesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-3xl space-y-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          Hands-On Browser Playground
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          {TOTAL_SANDBOXES} interactive labs you can poke, drag, and break
        </h1>
        <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
          Every lab runs right in your browser with zero setup. Filter by course
          or search for a concept — whether you want to see why robot arms get
          stuck at straight-out poses, race A* against random trees, or watch
          dead-reckoning sensors drift off course.
        </p>
      </div>

      <SandboxDirectoryClient />
    </div>
  );
}
