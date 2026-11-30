"use client";

import { useId, useMemo, useState } from "react";
import { Lock, RotateCcw, Unlock } from "lucide-react";

type JointKind = "revolute" | "prismatic";

interface JointState {
  id: string;
  label: string;
  kind: JointKind;
  locked: boolean;
  value: number; // deg for revolute (-150..150), meters for prismatic (0.3..1.35)
}

type PresetId = "two-revolute" | "gantry-wrist" | "three-revolute";

const PRESETS: Record<PresetId, { label: string; joints: JointState[] }> = {
  "two-revolute": {
    label: "2-Hinge Arm (Revolute)",
    joints: [
      { id: "j1", label: "Joint 1", kind: "revolute", locked: false, value: 30 },
      { id: "j2", label: "Joint 2", kind: "revolute", locked: false, value: -45 },
    ],
  },
  "gantry-wrist": {
    label: "Linear Slider + Wrist (Prismatic)",
    joints: [
      { id: "j1", label: "Joint 1", kind: "prismatic", locked: false, value: 0.9 },
      { id: "j2", label: "Joint 2", kind: "revolute", locked: false, value: 40 },
    ],
  },
  "three-revolute": {
    label: "3-Hinge Flexible Arm",
    joints: [
      { id: "j1", label: "Joint 1", kind: "revolute", locked: false, value: 25 },
      { id: "j2", label: "Joint 2", kind: "revolute", locked: false, value: 35 },
      { id: "j3", label: "Joint 3", kind: "revolute", locked: false, value: -50 },
    ],
  },
};

const DEG = Math.PI / 180;
const FIXED_LINK = 0.72;

function forwardChain(joints: JointState[]) {
  let x = 0;
  let y = 0;
  let angle = 0;
  const pts: Array<{
    x: number;
    y: number;
    angle: number;
    kind: JointKind;
    locked: boolean;
    value: number;
  }> = [{ x, y, angle, kind: joints[0]?.kind ?? "revolute", locked: joints[0]?.locked ?? false, value: joints[0]?.value ?? 0 }];

  for (let i = 0; i < joints.length; i++) {
    const j = joints[i];
    if (j.kind === "revolute") {
      angle += j.value * DEG;
      x += FIXED_LINK * Math.cos(angle);
      y += FIXED_LINK * Math.sin(angle);
    } else {
      x += j.value * Math.cos(angle);
      y += j.value * Math.sin(angle);
    }
    pts.push({
      x,
      y,
      angle,
      kind: j.kind,
      locked: j.locked,
      value: j.value,
    });
  }
  return { pts, end: { x, y, phiDeg: Math.round((angle * 180) / Math.PI) } };
}

export function DofExplorerSandbox() {
  const uid = useId();
  const [preset, setPreset] = useState<PresetId>("two-revolute");
  const [joints, setJoints] = useState<JointState[]>(PRESETS["two-revolute"].joints);

  const activeDof = joints.filter((j) => !j.locked).length;

  const selectPreset = (id: PresetId) => {
    setPreset(id);
    setJoints(PRESETS[id].joints.map((j) => ({ ...j })));
  };

  const toggleLock = (idx: number) => {
    setJoints((prev) =>
      prev.map((j, i) => (i === idx ? { ...j, locked: !j.locked } : j))
    );
  };

  const changeKind = (idx: number, kind: JointKind) => {
    setJoints((prev) =>
      prev.map((j, i) =>
        i === idx
          ? {
              ...j,
              kind,
              value: kind === "revolute" ? 30 : 0.8,
            }
          : j
      )
    );
  };

  const changeValue = (idx: number, value: number) => {
    setJoints((prev) =>
      prev.map((j, i) => (i === idx ? { ...j, value } : j))
    );
  };

  const { pts, end } = useMemo(() => forwardChain(joints), [joints]);

  // Sample reachable manifold across unlocked joints
  const manifoldPoints = useMemo(() => {
    const samplesPerUnlocked = activeDof <= 1 ? 36 : activeDof === 2 ? 15 : 8;
    const gridValues = (j: JointState): number[] => {
      if (j.locked) return [j.value];
      const min = j.kind === "revolute" ? -145 : 0.3;
      const max = j.kind === "revolute" ? 145 : 1.35;
      const arr: number[] = [];
      for (let k = 0; k < samplesPerUnlocked; k++) {
        arr.push(min + ((max - min) * k) / (samplesPerUnlocked - 1));
      }
      return arr;
    };

    const lists = joints.map(gridValues);
    const out: Array<{ x: number; y: number }> = [];

    if (joints.length === 2) {
      for (const v0 of lists[0]) {
        for (const v1 of lists[1]) {
          const res = forwardChain([
            { ...joints[0], value: v0 },
            { ...joints[1], value: v1 },
          ]);
          out.push({ x: res.end.x, y: res.end.y });
        }
      }
    } else if (joints.length === 3) {
      for (const v0 of lists[0]) {
        for (const v1 of lists[1]) {
          for (const v2 of lists[2]) {
            const res = forwardChain([
              { ...joints[0], value: v0 },
              { ...joints[1], value: v1 },
              { ...joints[2], value: v2 },
            ]);
            out.push({ x: res.end.x, y: res.end.y });
          }
        }
      }
    }
    return out;
  }, [joints, activeDof]);

  const scale = 88;
  const cx = 190;
  const cy = 175;
  const toSvg = (p: { x: number; y: number }) => ({
    x: cx + p.x * scale,
    y: cy - p.y * scale,
  });

  const manifoldHint =
    activeDof === 0
      ? "0 DOF: Completely rigid structure — all joints are locked, so the tip is stuck at a single spot."
      : activeDof === 1
      ? "1 DOF: Only 1 joint moves — the tip can only trace a 1D curve or straight line."
      : activeDof === 2
      ? "2 DOF: The tip sweeps a 2D area, though its wrist angle at each (x, y) spot is fixed."
      : "Extra flexibility (3 DOF): can reach the same (x, y) from multiple wrist angles (kinematic redundancy).";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Robot linkage presets"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => selectPreset(id)}
              aria-pressed={preset === id}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                preset === id
                  ? "bg-[var(--brand-accent)] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {PRESETS[id].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => selectPreset(preset)}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Viewport */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1 text-xs">
            <span className="font-semibold text-[var(--ink-primary)]">
              Active Degrees of Freedom (DOF):{" "}
              <span className="font-mono text-[var(--brand-accent)]">{activeDof}</span>{" "}
              <span className="font-mono">/ {joints.length}</span>
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full bg-[var(--brand-accent)] opacity-50"
                  aria-hidden="true"
                />
                Reachable tip spots
              </span>
              <span className="font-mono">
                Tip: ({end.x.toFixed(2)}, {end.y.toFixed(2)}) m · {end.phiDeg}°
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 420 320"
            className="h-[280px] w-full select-none sm:h-[300px]"
            role="img"
            aria-label={`Linkage with ${activeDof} active degrees of freedom out of ${joints.length} joints, showing sampled reachable tip spots`}
          >
            {/* Subtle axes */}
            <line x1={20} y1={cy} x2={400} y2={cy} stroke="currentColor" opacity={0.16} />
            <line x1={cx} y1={15} x2={cx} y2={305} stroke="currentColor" opacity={0.16} />

            {/* Sampled reachable manifold */}
            {manifoldPoints.map((mp, idx) => {
              const s = toSvg(mp);
              return (
                <circle
                  key={idx}
                  cx={s.x}
                  cy={s.y}
                  r={activeDof === 0 ? 5 : 2.3}
                  fill="var(--brand-accent)"
                  opacity={activeDof === 0 ? 0.55 : 0.28}
                />
              );
            })}

            {/* Links */}
            {joints.map((j, idx) => {
              const a = toSvg(pts[idx]);
              const b = toSvg(pts[idx + 1]);
              if (j.kind === "prismatic") {
                return (
                  <g key={j.id}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="var(--ink-muted)"
                      strokeWidth={9}
                      strokeLinecap="round"
                      opacity={0.45}
                    />
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="var(--brand-accent)"
                      strokeWidth={3.5}
                      strokeDasharray="6 4"
                    />
                  </g>
                );
              }
              return (
                <line
                  key={j.id}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={idx % 2 === 0 ? "var(--ink-primary)" : "var(--brand-accent)"}
                  strokeWidth={6}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Joint glyphs */}
            {joints.map((j, idx) => {
              const p = toSvg(pts[idx]);
              const rotDeg = -(pts[idx].angle * 180) / Math.PI;
              if (j.kind === "prismatic") {
                return (
                  <g key={j.id} transform={`translate(${p.x}, ${p.y}) rotate(${rotDeg})`}>
                    <rect
                      x={-8}
                      y={-7}
                      width={16}
                      height={14}
                      rx={3}
                      fill={j.locked ? "var(--surface-subtle)" : "var(--surface-card)"}
                      stroke={j.locked ? "var(--axis-x)" : "var(--brand-accent)"}
                      strokeWidth={2.2}
                    />
                  </g>
                );
              }
              return (
                <circle
                  key={j.id}
                  cx={p.x}
                  cy={p.y}
                  r={6.5}
                  fill={j.locked ? "var(--surface-subtle)" : "var(--surface-card)"}
                  stroke={j.locked ? "var(--axis-x)" : "var(--ink-primary)"}
                  strokeWidth={2.4}
                />
              );
            })}

            {/* End-effector tip */}
            {(() => {
              const tip = toSvg(pts[pts.length - 1]);
              return (
                <circle
                  cx={tip.x}
                  cy={tip.y}
                  r={5.5}
                  fill="var(--brand-accent)"
                  stroke="var(--surface-card)"
                  strokeWidth={2}
                />
              );
            })()}
          </svg>

          <p className="rounded-lg bg-[var(--surface-card)]/90 px-3 py-2 text-xs text-[var(--ink-secondary)] border border-[var(--border-subtle)]">
            {manifoldHint}
          </p>
        </div>

        {/* Per-Joint Controls */}
        <div className="p-4 lg:col-span-5 space-y-3">
          {joints.map((j, idx) => {
            const selectId = `${uid}-dof-kind-${j.id}`;
            const sliderId = `${uid}-dof-slider-${j.id}`;
            return (
              <div
                key={j.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={selectId}
                      className="font-mono text-xs font-semibold text-[var(--ink-primary)]"
                    >
                      {j.label} Type
                    </label>
                    <select
                      id={selectId}
                      value={j.kind}
                      onChange={(e) => changeKind(idx, e.target.value as JointKind)}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 text-[11px] text-[var(--ink-primary)]"
                    >
                      <option value="revolute">Hinge (Revolute)</option>
                      <option value="prismatic">Linear Slider (Prismatic)</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleLock(idx)}
                    aria-pressed={j.locked}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                      j.locked
                        ? "bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30"
                        : "bg-[var(--surface-card)] text-[var(--ink-secondary)] border border-[var(--border-subtle)]"
                    }`}
                  >
                    {j.locked ? (
                      <>
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Locked
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3 w-3" aria-hidden="true" />
                        Unlocked
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <label htmlFor={sliderId} className="text-[var(--ink-secondary)]">
                      {j.kind === "revolute"
                        ? `${j.label} Hinge Angle (θ)`
                        : `${j.label} Slider Extension (d)`}
                    </label>
                    <span className="font-mono text-[var(--ink-primary)]">
                      {j.kind === "revolute" ? `${j.value}°` : `${j.value.toFixed(2)} m`}
                    </span>
                  </div>
                  <input
                    id={sliderId}
                    type="range"
                    disabled={j.locked}
                    min={j.kind === "revolute" ? -145 : 0.3}
                    max={j.kind === "revolute" ? 145 : 1.35}
                    step={j.kind === "revolute" ? 1 : 0.05}
                    value={j.value}
                    onChange={(e) => changeValue(idx, Number(e.target.value))}
                    className="w-full cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
