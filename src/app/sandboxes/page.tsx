import type { Metadata } from "next";
import { TOTAL_SANDBOXES } from "@/data/curriculum";
import { SandboxDirectoryClient } from "@/components/SandboxDirectoryClient";

export const metadata: Metadata = {
  title: "Interactive Sandboxes",
  description: `Explore all ${TOTAL_SANDBOXES} interactive robotics sandboxes across native Canvas/SVG, marimo Python/WASM notebooks, Three.js 3D scenes, and MuJoCo WASM.`,
};

export default function SandboxesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-3xl space-y-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          Multi-Runtime Sandbox Directory
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          {TOTAL_SANDBOXES} interactive sandboxes across 4 browser runtimes
        </h1>
        <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
          Filter by runtime to see which labs are built as lightweight native
          Canvas/SVG widgets, which ones will mount as reactive{" "}
          <span className="font-mono text-sm text-[var(--ink-primary)]">
            marimo
          </span>{" "}
          WASM notebooks, and where 3D or MuJoCo physics takes over.
        </p>
      </div>

      <SandboxDirectoryClient />
    </div>
  );
}
