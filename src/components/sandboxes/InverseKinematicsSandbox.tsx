"use client";

import { useId, useMemo, useRef, useState } from "react";
import { AlertTriangle, RotateCcw, StepForward } from "lucide-react";

type SolverMode = "geometric" | "ccd";
type ElbowBranch = "down" | "up";

const L1 = 1.05;
const L2 = 0.85;
const DEG = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function fk2(t1Deg: number, t2Deg: number) {
  const r1 = t1Deg * DEG;
  const r12 = (t1Deg + t2Deg) * DEG;
  const elbow = { x: L1 * Math.cos(r1), y: L1 * Math.sin(r1) };
  const tip = {
    x: elbow.x + L2 * Math.cos(r12),
    y: elbow.y + L2 * Math.sin(r12),
  };
  return { elbow, tip };
}

function solveGeometricIK(tx: number, ty: number, branch: ElbowBranch) {
  const r = Math.hypot(tx, ty);
  const maxR = L1 + L2;
  const minR = Math.abs(L1 - L2);
  const unreachable = r > maxR || r < minR;

  // Clamp radius inside reachable annulus so angles stay valid
  const clampedR = Math.max(minR + 1e-4, Math.min(maxR - 1e-4, r || 1e-4));
  const targetAngle = Math.atan2(ty, tx);

  const cos2Raw =
    (clampedR * clampedR - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const cos2 = Math.max(-1, Math.min(1, cos2Raw));
  const t2Rad = (branch === "up" ? -1 : 1) * Math.acos(cos2);

  const k1 = L1 + L2 * Math.cos(t2Rad);
  const k2 = L2 * Math.sin(t2Rad);
  const t1Rad = targetAngle - Math.atan2(k2, k1);

  const t1Deg = t1Rad * RAD_TO_DEG;
  const t2Deg = t2Rad * RAD_TO_DEG;
  const { elbow, tip } = fk2(t1Deg, t2Deg);
  const nearSingularity = Math.abs(Math.sin(t2Rad)) < 0.14;

  return {
    t1Deg,
    t2Deg,
    elbow,
    tip,
    unreachable,
    nearSingularity,
    error: Math.hypot(tip.x - tx, tip.y - ty),
  };
}

function runCCDIterations(tx: number, ty: number, iterations: number) {
  let t1 = 115;
  let t2 = -125;
  const history: number[] = [];

  const recordErr = () => {
    const { tip } = fk2(t1, t2);
    history.push(Math.hypot(tip.x - tx, tip.y - ty));
  };
  recordErr();

  for (let iter = 0; iter < iterations; iter++) {
    // Joint 2 (elbow): align elbow->tip with elbow->target
    const step2 = fk2(t1, t2);
    const aTip2 = Math.atan2(step2.tip.y - step2.elbow.y, step2.tip.x - step2.elbow.x);
    const aTgt2 = Math.atan2(ty - step2.elbow.y, tx - step2.elbow.x);
    let d2 = (aTgt2 - aTip2) * RAD_TO_DEG;
    d2 = ((d2 + 540) % 360) - 180;
    t2 += d2;

    // Joint 1 (shoulder): align base->tip with base->target
    const step1 = fk2(t1, t2);
    const aTip1 = Math.atan2(step1.tip.y, step1.tip.x);
    const aTgt1 = Math.atan2(ty, tx);
    let d1 = (aTgt1 - aTip1) * RAD_TO_DEG;
    d1 = ((d1 + 540) % 360) - 180;
    t1 += d1;

    recordErr();
  }

  const finalPose = fk2(t1, t2);
  return {
    t1Deg: ((t1 + 540) % 360) - 180,
    t2Deg: ((t2 + 540) % 360) - 180,
    elbow: finalPose.elbow,
    tip: finalPose.tip,
    error: history[history.length - 1],
    history,
  };
}

export function InverseKinematicsSandbox() {
  const uid = useId();
  const [mode, setMode] = useState<SolverMode>("geometric");
  const [branch, setBranch] = useState<ElbowBranch>("down");
  const [target, setTarget] = useState({ x: 1.25, y: 0.75 });
  const [ccdIter, setCcdIter] = useState(1);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const geoPrimary = useMemo(
    () => solveGeometricIK(target.x, target.y, branch),
    [target, branch]
  );
  const geoAlt = useMemo(
    () => solveGeometricIK(target.x, target.y, branch === "down" ? "up" : "down"),
    [target, branch]
  );
  const ccdResult = useMemo(
    () => runCCDIterations(target.x, target.y, ccdIter),
    [target, ccdIter]
  );

  const active = mode === "geometric" ? geoPrimary : ccdResult;
  const isUnreachable = geoPrimary.unreachable;
  const isSingularity =
    mode === "geometric"
      ? geoPrimary.nearSingularity
      : Math.abs(Math.sin(ccdResult.t2Deg * DEG)) < 0.14;

  const scale = 82;
  const cx = 210;
  const cy = 185;
  const toSvg = (p: { x: number; y: number }) => ({
    x: cx + p.x * scale,
    y: cy - p.y * scale,
  });

  const updateTargetFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * 420;
    const vy = ((clientY - rect.top) / rect.height) * 340;
    const x = Math.max(-2.2, Math.min(2.2, (vx - cx) / scale));
    const y = Math.max(-1.6, Math.min(1.9, (cy - vy) / scale));
    setTarget({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
  };

  const reset = () => {
    setTarget({ x: 1.25, y: 0.75 });
    setBranch("down");
    setCcdIter(1);
  };

  const elbowSvg = toSvg(active.elbow);
  const tipSvg = toSvg(active.tip);
  const tgtSvg = toSvg(target);
  const altElbowSvg = toSvg(geoAlt.elbow);
  const altTipSvg = toSvg(geoAlt.tip);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Inverse kinematics solver mode"
          className="inline-flex flex-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
        >
          <button
            type="button"
            onClick={() => setMode("geometric")}
            aria-pressed={mode === "geometric"}
            className={`rounded-md px-3 py-1 font-medium transition-colors ${
              mode === "geometric"
                ? "bg-[var(--brand-accent)] text-white"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Exact Trig Formula (Closed-Form)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("ccd");
              setCcdIter(1);
            }}
            aria-pressed={mode === "ccd"}
            className={`rounded-md px-3 py-1 font-medium transition-colors ${
              mode === "ccd"
                ? "bg-[var(--brand-accent)] text-white"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Step-by-Step Loop (Iterative CCD)
          </button>
        </div>

        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Interactive Canvas */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1 text-xs">
            <span className="font-mono text-[var(--ink-muted)]">
              Drag orange crosshair or use Target sliders
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {isUnreachable && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Unreachable — Outside arm reach
                </span>
              )}
              {!isUnreachable && isSingularity && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Near Singularity — Arm stretched nearly straight
                </span>
              )}
            </div>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 420 340"
            className="h-[295px] w-full select-none touch-none cursor-crosshair"
            role="img"
            aria-label="2-link inverse kinematics playground with draggable target crosshair"
            onPointerDown={(e) => {
              setDragging(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              updateTargetFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (dragging) updateTargetFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDragging(false)}
          >
            {/* Grid */}
            <line x1={15} y1={cy} x2={405} y2={cy} stroke="currentColor" opacity={0.18} />
            <line x1={cx} y1={15} x2={cx} y2={325} stroke="currentColor" opacity={0.18} />

            {/* Reachable workspace boundary */}
            <circle
              cx={cx}
              cy={cy}
              r={(L1 + L2) * scale}
              fill="var(--brand-accent)"
              fillOpacity={0.06}
              stroke="var(--brand-accent)"
              strokeOpacity={0.45}
              strokeDasharray="5 4"
            />
            <circle
              cx={cx}
              cy={cy}
              r={Math.abs(L1 - L2) * scale}
              fill="var(--surface-page)"
              fillOpacity={0.85}
              stroke="var(--brand-accent)"
              strokeOpacity={0.45}
              strokeDasharray="3 3"
            />

            {/* Ghost alternate elbow branch in Geometric mode */}
            {mode === "geometric" && !isUnreachable && (
              <g opacity={0.28}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={altElbowSvg.x}
                  y2={altElbowSvg.y}
                  stroke="var(--ink-secondary)"
                  strokeWidth={4}
                  strokeDasharray="4 4"
                />
                <line
                  x1={altElbowSvg.x}
                  y1={altElbowSvg.y}
                  x2={altTipSvg.x}
                  y2={altTipSvg.y}
                  stroke="var(--ink-secondary)"
                  strokeWidth={4}
                  strokeDasharray="4 4"
                />
                <circle cx={altElbowSvg.x} cy={altElbowSvg.y} r={4} fill="var(--ink-secondary)" />
              </g>
            )}

            {/* Primary solved arm */}
            <line
              x1={cx}
              y1={cy}
              x2={elbowSvg.x}
              y2={elbowSvg.y}
              stroke="var(--ink-primary)"
              strokeWidth={7}
              strokeLinecap="round"
            />
            <line
              x1={elbowSvg.x}
              y1={elbowSvg.y}
              x2={tipSvg.x}
              y2={tipSvg.y}
              stroke="var(--brand-accent)"
              strokeWidth={5.5}
              strokeLinecap="round"
            />

            <circle cx={cx} cy={cy} r={6.5} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.5} />
            <circle cx={elbowSvg.x} cy={elbowSvg.y} r={5.5} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.2} />
            <circle cx={tipSvg.x} cy={tipSvg.y} r={5} fill="var(--brand-accent)" stroke="var(--surface-card)" strokeWidth={2} />

            {/* Target crosshair */}
            <g transform={`translate(${tgtSvg.x}, ${tgtSvg.y})`}>
              <circle r={11} fill="none" stroke={isUnreachable ? "#dc2626" : "#f97316"} strokeWidth={2} />
              <line x1={-15} y1={0} x2={15} y2={0} stroke={isUnreachable ? "#dc2626" : "#f97316"} strokeWidth={1.5} />
              <line x1={0} y1={-15} x2={0} y2={15} stroke={isUnreachable ? "#dc2626" : "#f97316"} strokeWidth={1.5} />
            </g>
          </svg>
        </div>

        {/* Solver Controls & Convergence */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between">
                <label htmlFor={`${uid}-ik-tx`} className="text-[var(--ink-secondary)]">
                  Target X (<span className="font-mono">x</span>)
                </label>
                <span className="font-mono">{target.x.toFixed(2)} m</span>
              </div>
              <input
                id={`${uid}-ik-tx`}
                type="range"
                min={-2.1}
                max={2.1}
                step={0.05}
                value={target.x}
                onChange={(e) => setTarget((t) => ({ ...t, x: Number(e.target.value) }))}
                className="w-full cursor-pointer"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between">
                <label htmlFor={`${uid}-ik-ty`} className="text-[var(--ink-secondary)]">
                  Target Y (<span className="font-mono">y</span>)
                </label>
                <span className="font-mono">{target.y.toFixed(2)} m</span>
              </div>
              <input
                id={`${uid}-ik-ty`}
                type="range"
                min={-1.5}
                max={1.85}
                step={0.05}
                value={target.y}
                onChange={(e) => setTarget((t) => ({ ...t, y: Number(e.target.value) }))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          {mode === "geometric" ? (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 space-y-2.5">
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                2 Ways to Reach Target (Elbow-Down vs. Elbow-Up)
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(
                  [
                    { id: "down", label: "Elbow-Down" },
                    { id: "up", label: "Elbow-Up" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBranch(opt.id)}
                    aria-pressed={branch === opt.id}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      branch === opt.id
                        ? "bg-[var(--brand-accent)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                Dashed links show the second valid elbow pose that reaches the exact same hand point.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={`${uid}-ik-ccd-iter`} className="text-xs font-semibold text-[var(--ink-primary)]">
                  Loop Steps (<span className="font-mono">CCD</span>):{" "}
                  <span className="font-mono text-[var(--brand-accent)]">{ccdIter}</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCcdIter(0)}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                  >
                    Reset to Step 0
                  </button>
                  <button
                    type="button"
                    onClick={() => setCcdIter((n) => Math.min(20, n + 1))}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  >
                    <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
                    +1 Step
                  </button>
                </div>
              </div>
              <input
                id={`${uid}-ik-ccd-iter`}
                type="range"
                min={0}
                max={20}
                value={ccdIter}
                onChange={(e) => setCcdIter(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
              {/* Convergence bars */}
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-[var(--ink-muted)]">
                  <span>TIP ERROR PER STEP (M)</span>
                  <span>
                    Step 0: {ccdResult.history[0]?.toFixed(2)}m → Step {ccdIter}:{" "}
                    {active.error.toFixed(3)}m
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`CCD convergence chart from step 0 error ${ccdResult.history[0]?.toFixed(2)} meters down to ${active.error.toFixed(3)} meters at step ${ccdIter}`}
                  className="flex h-12 items-end gap-1 rounded bg-[var(--surface-card)] p-1.5 border border-[var(--border-subtle)]"
                >
                  {ccdResult.history.map((err, i) => {
                    const maxErr = Math.max(...ccdResult.history, 0.01);
                    const pct = Math.max(8, Math.round((err / maxErr) * 100));
                    return (
                      <div
                        key={i}
                        className="flex-1 rounded-t bg-[var(--brand-accent)]/80"
                        style={{ height: `${pct}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Solved Angles & Error Readout */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-xs space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded bg-[var(--surface-card)] p-1.5">
                <div className="font-sans text-[10px] text-[var(--ink-muted)]">Shoulder (θ₁)</div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {active.t1Deg.toFixed(1)}°
                </div>
              </div>
              <div className="rounded bg-[var(--surface-card)] p-1.5">
                <div className="font-sans text-[10px] text-[var(--ink-muted)]">Elbow (θ₂)</div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {active.t2Deg.toFixed(1)}°
                </div>
              </div>
              <div className="rounded bg-[var(--surface-card)] p-1.5">
                <div className="font-sans text-[10px] text-[var(--ink-muted)]">Tip Error</div>
                <div className="font-semibold text-[var(--brand-accent)]">
                  {active.error.toFixed(3)}m
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
