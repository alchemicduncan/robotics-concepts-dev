import { Cpu, FileCode2, Layers, Sliders } from "lucide-react";
import { RUNTIME_META, type SandboxSpec } from "@/data/curriculum";
import { RuntimeBadge } from "./RuntimeBadge";
import { KinematicsFrameSandbox } from "./KinematicsFrameSandbox";
import { DofExplorerSandbox } from "./sandboxes/DofExplorerSandbox";
import { CoordinateFrameSandbox } from "./sandboxes/CoordinateFrameSandbox";
import { TfTreeSandbox } from "./sandboxes/TfTreeSandbox";
import { InverseKinematicsSandbox } from "./sandboxes/InverseKinematicsSandbox";
import { PickAndPlaceSandbox } from "./sandboxes/PickAndPlaceSandbox";
import { UrdfCapsuleSandbox } from "./sandboxes/course2/UrdfCapsuleSandbox";
import { ManipulabilitySandbox } from "./sandboxes/course2/ManipulabilitySandbox";
import { MobileBaseSandbox } from "./sandboxes/course2/MobileBaseSandbox";
import { WorkspaceCSpaceSandbox } from "./sandboxes/course3/WorkspaceCSpaceSandbox";
import { PathfindingSandbox } from "./sandboxes/course3/PathfindingSandbox";
import { VelocityProfileSandbox } from "./sandboxes/course3/VelocityProfileSandbox";
import { GravityPidSandbox } from "./sandboxes/course4/GravityPidSandbox";
import { InertiaSwingSandbox } from "./sandboxes/course4/InertiaSwingSandbox";
import { ImpedanceControlSandbox } from "./sandboxes/course4/ImpedanceControlSandbox";
import { DeadReckoningSandbox } from "./sandboxes/course5/DeadReckoningSandbox";
import { EkfFusionSandbox } from "./sandboxes/course5/EkfFusionSandbox";
import { ParticleFilterSandbox } from "./sandboxes/course5/ParticleFilterSandbox";
import { ActionSpaceArenaSandbox } from "./sandboxes/course6/ActionSpaceArenaSandbox";
import { RewardShapingSandbox } from "./sandboxes/course6/RewardShapingSandbox";
import { SimToRealSandbox } from "./sandboxes/course6/SimToRealSandbox";

function renderImplementedSandbox(id: string) {
  switch (id) {
    // Course 1
    case "dof-explorer":
      return <DofExplorerSandbox />;
    case "coordinate-frames-lab":
      return <CoordinateFrameSandbox />;
    case "tf-tree-inspector":
      return <TfTreeSandbox />;
    case "pov-frame-switcher":
      return <KinematicsFrameSandbox />;
    case "iterative-ik-playground":
      return <InverseKinematicsSandbox />;
    case "pick-and-place-loop":
      return <PickAndPlaceSandbox />;
    // Course 2
    case "urdf-capsule-editor":
      return <UrdfCapsuleSandbox />;
    case "manipulability-ellipsoid":
      return <ManipulabilitySandbox />;
    case "mobile-base-arena":
      return <MobileBaseSandbox />;
    // Course 3
    case "workspace-cspace-mapper":
      return <WorkspaceCSpaceSandbox />;
    case "astar-vs-rrt":
      return <PathfindingSandbox />;
    case "velocity-profile-tuner":
      return <VelocityProfileSandbox />;
    // Course 4
    case "gravity-pid-tuner":
      return <GravityPidSandbox />;
    case "inertia-arm-swing-lab":
      return <InertiaSwingSandbox />;
    case "impedance-control-tester":
      return <ImpedanceControlSandbox />;
    // Course 5
    case "dead-reckoning-drift":
      return <DeadReckoningSandbox />;
    case "ekf-sensor-fusion":
      return <EkfFusionSandbox />;
    case "particle-filter-maze":
      return <ParticleFilterSandbox />;
    // Course 6
    case "action-space-arena":
      return <ActionSpaceArenaSandbox />;
    case "reward-shaping-lab":
      return <RewardShapingSandbox />;
    case "sim-to-real-mismatch":
      return <SimToRealSandbox />;
    default:
      return null;
  }
}

export function SandboxHost({ sandbox }: { sandbox: SandboxSpec }) {
  if (sandbox.implemented) {
    const liveView = renderImplementedSandbox(sandbox.id);
    if (liveView) {
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              {sandbox.title}
            </h3>
            <RuntimeBadge runtime={sandbox.runtime} live />
          </div>
          {liveView}
        </div>
      );
    }
  }

  const runtimeMeta = RUNTIME_META[sandbox.runtime];

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Sandbox Host Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          {sandbox.runtime === "marimo" ? (
            <FileCode2
              className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          ) : sandbox.runtime === "mujoco-wasm" ? (
            <Cpu
              className="h-4 w-4 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
          ) : (
            <Layers
              className="h-4 w-4 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
          )}
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {sandbox.title}
          </span>
        </div>
        <RuntimeBadge runtime={sandbox.runtime} />
      </div>

      {/* Host Viewport Slot */}
      <div className="grid divide-y md:grid-cols-12 md:divide-x md:divide-y-0 divide-[var(--border-subtle)]">
        <div className="bg-engineering-grid p-5 md:col-span-7 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {sandbox.description}
            </p>
            {sandbox.notebookPath && (
              <div className="inline-flex flex-wrap items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-800 dark:text-emerald-300">
                <span>marimo notebook mount:</span>
                <span className="font-semibold break-all">{sandbox.notebookPath}</span>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)]/85 p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              Runtime Mount Slot · {runtimeMeta.label}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-primary)]">Stack:</strong>{" "}
              {runtimeMeta.techStack}
              <br />
              <strong className="text-[var(--ink-primary)]">Integration:</strong>{" "}
              {runtimeMeta.embedStrategy}
            </p>
          </div>
        </div>

        {/* Planned Controls & Outputs Spec */}
        <div className="p-5 md:col-span-5 space-y-4">
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
              Interactive Controls
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink-secondary)]">
              {sandbox.controls.map((ctrl) => (
                <li key={ctrl} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--brand-accent)]"
                  />
                  <span>{ctrl}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Live Visual Outputs
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink-secondary)]">
              {sandbox.outputs.map((out) => (
                <li key={out} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500"
                  />
                  <span>{out}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
