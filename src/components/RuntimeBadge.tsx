import { RUNTIME_META, type SandboxRuntime } from "@/data/curriculum";

const RUNTIME_STYLES: Record<SandboxRuntime, string> = {
  "native-canvas":
    "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  marimo:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  threejs:
    "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  "mujoco-wasm":
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

export function RuntimeBadge({
  runtime,
  live = false,
}: {
  runtime: SandboxRuntime;
  live?: boolean;
}) {
  const meta = RUNTIME_META[runtime];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${RUNTIME_STYLES[runtime]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          live ? "bg-emerald-500" : "bg-current opacity-60"
        }`}
      />
      {meta.shortLabel}
      {live && <span className="opacity-80">· Live</span>}
    </span>
  );
}
