"use client";

import { useMemo, useState } from "react";
import { Play, RotateCcw, StepForward } from "lucide-react";

type StageId = 0 | 1 | 2 | 3 | 4;
type PolicyFrame = "joint" | "base-eef" | "wrist-cam";

const STAGES = [
  { id: 0, label: "1. Camera Detect", short: "Detect" },
  { id: 1, label: "2. TF Lookup", short: "TF Tree" },
  { id: 2, label: "3. Solve IK", short: "Solve IK" },
  { id: 3, label: "4. FK Verify & Grasp", short: "Grasp" },
  { id: 4, label: "5. Place at Drop", short: "Place" },
] as const;

const L1 = 0.95;
const L2 = 0.85;
const BASE = { x: -0.75, y: -0.35 };
const CAMERA = { x: 0.25, y: 1.05, theta: -Math.PI / 2 }; // looking straight down
const DROP_ZONE = { x: 0.55, y: -0.15 };

function solveArmIK(wx: number, wy: number) {
  const dx = wx - BASE.x;
  const dy = wy - BASE.y;
  const maxR = L1 + L2 - 0.02;
  const minR = Math.abs(L1 - L2) + 0.02;
  const r = Math.max(minR, Math.min(maxR, Math.hypot(dx, dy)));
  const ang = Math.atan2(dy, dx);
  const cos2 = Math.max(-1, Math.min(1, (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
  const t2 = -Math.acos(cos2); // elbow-up for tabletop reach
  const t1 = ang - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
  return { t1, t2 };
}

function fkArm(t1: number, t2: number) {
  const elbow = {
    x: BASE.x + L1 * Math.cos(t1),
    y: BASE.y + L1 * Math.sin(t1),
  };
  const tip = {
    x: elbow.x + L2 * Math.cos(t1 + t2),
    y: elbow.y + L2 * Math.sin(t1 + t2),
  };
  return { elbow, tip };
}

export function PickAndPlaceSandbox() {
  const [stage, setStage] = useState<StageId>(0);
  const [blockX, setBlockX] = useState(0.18);
  const [policyFrame, setPolicyFrame] = useState<PolicyFrame>("wrist-cam");

  const blockPick = useMemo(() => ({ x: blockX, y: -0.15 }), [blockX]);

  const pipeline = useMemo(() => {
    // 1. Camera-frame coordinates of block
    const dxCam = blockPick.x - CAMERA.x;
    const dyCam = blockPick.y - CAMERA.y;
    const c = Math.cos(CAMERA.theta);
    const s = Math.sin(CAMERA.theta);
    const blockInCam = {
      x: c * dxCam + s * dyCam,
      y: -s * dxCam + c * dyCam,
    };

    // 2. Base-frame coordinates of block
    const blockInBase = {
      x: blockPick.x - BASE.x,
      y: blockPick.y - BASE.y,
    };

    // 3. IK solutions for home, pick, and place
    const homeJoints = { t1: 1.35, t2: -1.45 };
    const pickJoints = solveArmIK(blockPick.x, blockPick.y);
    const placeJoints = solveArmIK(DROP_ZONE.x, DROP_ZONE.y);

    const activeJoints =
      stage <= 2 ? homeJoints : stage === 3 ? pickJoints : placeJoints;
    const pose = fkArm(activeJoints.t1, activeJoints.t2);

    const fkVerifyErr = Math.hypot(
      fkArm(pickJoints.t1, pickJoints.t2).tip.x - blockPick.x,
      fkArm(pickJoints.t1, pickJoints.t2).tip.y - blockPick.y
    );

    const activeBlock = stage === 4 ? DROP_ZONE : blockPick;

    return {
      blockInCam,
      blockInBase,
      pickJoints,
      placeJoints,
      activeJoints,
      pose,
      fkVerifyErr,
      activeBlock,
    };
  }, [blockPick, stage]);

  const scale = 105;
  const cx = 195;
  const cy = 155;
  const toSvg = (p: { x: number; y: number }) => ({
    x: cx + p.x * scale,
    y: cy - p.y * scale,
  });

  const baseSvg = toSvg(BASE);
  const elbowSvg = toSvg(pipeline.pose.elbow);
  const tipSvg = toSvg(pipeline.pose.tip);
  const camSvg = toSvg(CAMERA);
  const blockSvg = toSvg(pipeline.activeBlock);
  const dropSvg = toSvg(DROP_ZONE);

  const policyNote =
    policyFrame === "joint"
      ? `Policy outputs target joint deltas [Δθ₁, Δθ₂] directly. Simple at 50Hz, but brittle if the robot base moves.`
      : policyFrame === "base-eef"
      ? `Policy outputs end-effector deltas [Δx, Δy] in the Base frame (${pipeline.blockInBase.x.toFixed(2)}, ${pipeline.blockInBase.y.toFixed(2)}) m — Course 1 IK converts those to joint angles.`
      : `Policy observes and acts relative to the Camera/Wrist frame (${pipeline.blockInCam.x.toFixed(2)}, ${pipeline.blockInCam.y.toFixed(2)}) m — generalizes immediately when the table shifts.`;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Stage Stepper Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Pick and place pipeline stages">
          {STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStage(st.id)}
              aria-pressed={stage === st.id}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                stage === st.id
                  ? "bg-[var(--brand-accent)] text-white"
                  : st.id < stage
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)]"
              }`}
            >
              {st.short}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStage((s) => ((s < 4 ? s + 1 : 0) as StageId))}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--brand-accent)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
          >
            {stage < 4 ? (
              <>
                <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
                Next Stage
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Restart Loop
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setStage(0);
              setBlockX(0.18);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Tabletop Scene */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <svg viewBox="0 0 400 265" className="h-[250px] w-full select-none" role="img" aria-label="End-to-end tabletop pick and place scene">
            {/* Tabletop */}
            <rect x={45} y={toSvg({ x: 0, y: -0.22 }).y} width={310} height={14} rx={4} fill="var(--surface-subtle)" stroke="var(--border-strong)" strokeWidth={1.5} />

            {/* Drop zone pad */}
            <rect x={dropSvg.x - 18} y={dropSvg.y + 4} width={36} height={6} rx={2} fill="var(--axis-y)" opacity={0.45} />
            <text x={dropSvg.x} y={dropSvg.y + 24} textAnchor="middle" fontSize={10} fill="var(--ink-muted)" className="font-mono">
              Drop Zone
            </text>

            {/* Overhead camera & FOV */}
            <g transform={`translate(${camSvg.x}, ${camSvg.y})`}>
              <polygon
                points="0,0 -82,132 82,132"
                fill="var(--brand-accent)"
                fillOpacity={stage === 0 ? 0.18 : 0.06}
                stroke="var(--brand-accent)"
                strokeOpacity={stage === 0 ? 0.7 : 0.25}
                strokeDasharray="4 4"
              />
              <rect x={-12} y={-8} width={24} height={14} rx={3} fill="var(--ink-primary)" />
              <text x={18} y={4} fontSize={10} fill="var(--ink-muted)" className="font-mono">
                camera
              </text>
            </g>

            {/* TF lookup dashed chain when stage === 1 */}
            {stage === 1 && (
              <polyline
                points={`${camSvg.x},${camSvg.y} ${blockSvg.x},${blockSvg.y} ${baseSvg.x},${baseSvg.y}`}
                fill="none"
                stroke="#d97706"
                strokeWidth={2}
                strokeDasharray="5 4"
              />
            )}

            {/* Target block */}
            <rect
              x={blockSvg.x - 11}
              y={blockSvg.y - 11}
              width={22}
              height={22}
              rx={4}
              fill="#f97316"
              stroke="#ea580c"
              strokeWidth={1.8}
            />

            {/* Robot Arm */}
            <line x1={baseSvg.x} y1={baseSvg.y} x2={elbowSvg.x} y2={elbowSvg.y} stroke="var(--ink-primary)" strokeWidth={8} strokeLinecap="round" />
            <line x1={elbowSvg.x} y1={elbowSvg.y} x2={tipSvg.x} y2={tipSvg.y} stroke="var(--brand-accent)" strokeWidth={6} strokeLinecap="round" />
            <circle cx={baseSvg.x} cy={baseSvg.y} r={7} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.5} />
            <circle cx={elbowSvg.x} cy={elbowSvg.y} r={5.5} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.2} />
            <circle cx={tipSvg.x} cy={tipSvg.y} r={5} fill="var(--brand-accent)" stroke="var(--surface-card)" strokeWidth={2} />
          </svg>

          <div className="mt-1 flex items-center justify-between gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs">
            <label htmlFor="pp-block-x" className="shrink-0 text-[var(--ink-secondary)]">
              Slide block on table:
            </label>
            <input
              id="pp-block-x"
              type="range"
              min={-0.15}
              max={0.35}
              step={0.02}
              value={blockX}
              onChange={(e) => setBlockX(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
            <span className="font-mono shrink-0 text-[var(--ink-primary)]">{blockX.toFixed(2)}m</span>
          </div>
        </div>

        {/* Stage Telemetry & Neural Policy Frame Choice */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-xs space-y-2">
            <div className="text-[11px] font-semibold text-[var(--brand-accent)]">
              {STAGES[stage].label}
            </div>
            {stage === 0 && (
              <p className="text-[var(--ink-secondary)]">
                Camera detects block at ({pipeline.blockInCam.x.toFixed(2)},{" "}
                {pipeline.blockInCam.y.toFixed(2)}) m in <span className="text-[var(--ink-primary)]">camera</span> frame.
              </p>
            )}
            {stage === 1 && (
              <p className="text-[var(--ink-secondary)]">
                TF lookup <span className="text-[var(--ink-primary)]">T_base←cam · p_cam</span> maps block to (
                {pipeline.blockInBase.x.toFixed(2)}, {pipeline.blockInBase.y.toFixed(2)}) m in{" "}
                <span className="text-[var(--ink-primary)]">base</span> frame.
              </p>
            )}
            {stage === 2 && (
              <p className="text-[var(--ink-secondary)]">
                IK solves target joints: θ₁ ={" "}
                {((pipeline.pickJoints.t1 * 180) / Math.PI).toFixed(1)}°, θ₂ ={" "}
                {((pipeline.pickJoints.t2 * 180) / Math.PI).toFixed(1)}°.
              </p>
            )}
            {stage === 3 && (
              <p className="text-[var(--ink-secondary)]">
                FK verification confirms tip error ={" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  {(pipeline.fkVerifyErr * 1000).toFixed(2)} mm
                </span>
                . Gripper closes on block.
              </p>
            )}
            {stage === 4 && (
              <p className="text-[var(--ink-secondary)]">
                IK routes to Drop Zone ({DROP_ZONE.x.toFixed(2)}, {DROP_ZONE.y.toFixed(2)}) m. Pick-and-place complete.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 space-y-2.5">
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              How a Learned Policy Uses These Frames
            </p>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(
                [
                  { id: "joint", label: "Joint Angles" },
                  { id: "base-eef", label: "Base EEF Δ" },
                  { id: "wrist-cam", label: "Camera-Relative" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPolicyFrame(opt.id)}
                  aria-pressed={policyFrame === opt.id}
                  className={`rounded px-2 py-1 font-medium transition-colors ${
                    policyFrame === opt.id
                      ? "bg-[var(--brand-accent)] text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              {policyNote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
