import type { SandboxSpec } from "@/data/curriculum";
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

function renderImplementedSandbox(sandboxId: string) {
  switch (sandboxId) {
    case "pov-frame-switcher":
      return <KinematicsFrameSandbox />;
    case "dof-explorer":
      return <DofExplorerSandbox />;
    case "coordinate-frames-lab":
      return <CoordinateFrameSandbox />;
    case "tf-tree-inspector":
      return <TfTreeSandbox />;
    case "iterative-ik-playground":
      return <InverseKinematicsSandbox />;
    case "pick-and-place-loop":
      return <PickAndPlaceSandbox />;
    case "urdf-capsule-editor":
      return <UrdfCapsuleSandbox />;
    case "manipulability-ellipsoid":
      return <ManipulabilitySandbox />;
    case "mobile-base-arena":
      return <MobileBaseSandbox />;
    case "workspace-cspace-mapper":
      return <WorkspaceCSpaceSandbox />;
    case "astar-vs-rrt":
      return <PathfindingSandbox />;
    case "velocity-profile-tuner":
      return <VelocityProfileSandbox />;
    case "gravity-pid-tuner":
      return <GravityPidSandbox />;
    case "inertia-arm-swing-lab":
      return <InertiaSwingSandbox />;
    case "impedance-control-tester":
      return <ImpedanceControlSandbox />;
    case "dead-reckoning-drift":
      return <DeadReckoningSandbox />;
    case "ekf-sensor-fusion":
      return <EkfFusionSandbox />;
    case "particle-filter-maze":
      return <ParticleFilterSandbox />;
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

export function SandboxHost({
  sandbox,
  showDescription = false,
}: {
  sandbox: SandboxSpec;
  showDescription?: boolean;
}) {
  const liveView = sandbox.implemented
    ? renderImplementedSandbox(sandbox.id)
    : null;

  if (!liveView) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 text-sm text-[var(--ink-secondary)]">
        <p className="font-semibold text-[var(--ink-primary)]">
          {sandbox.title}
        </p>
        <p className="mt-1">{sandbox.description}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[var(--ink-primary)]">
          {sandbox.title}
        </h3>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:text-blue-300">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-emerald-500"
          />
          Interactive Browser Lab · Live
        </span>
      </div>
      {showDescription && (
        <p className="text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
          {sandbox.description}
        </p>
      )}
      {liveView}
    </div>
  );
}
