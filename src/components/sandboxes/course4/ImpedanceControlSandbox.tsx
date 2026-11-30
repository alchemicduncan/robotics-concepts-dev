"use client";

import { useMemo, useState } from "react";
import { RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";

type ControlMode = "stiff" | "compliant";

const L1 = 0.45; // m
const L2 = 0.45; // m
const TARGET_X = 0.6; // m
const TARGET_Y = 0.12; // m
const EFF_MASS = 1.6; // kg effective end-effector mass
const STIFF_K = 4000; // N/m
const STIFF_B = 24; // N*s/m
const MAX_FORCE = 180; // N actuator saturation limit

function solveElbowUpIk(x: number, y: number) {
  const rSq = x * x + y * y;
  const cosQ2 = Math.max(-1, Math.min(1, (rSq - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
  const q2 = -Math.acos(cosQ2);
  const q1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  const elbowX = L1 * Math.cos(q1);
  const elbowY = L1 * Math.sin(q1);
  return { elbowX, elbowY, tipX: x, tipY: y };
}

function buildSpringPath(x1: number, y1: number, x2: number, y2: number, coils = 6) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return `M ${x1} ${y1} L ${x2} ${y2}`;

  const ux = dx / dist;
  const uy = dy / dist;
  const nx = -uy;
  const ny = ux;
  const amp = 5.5;

  const pts: string[] = [`M ${x1.toFixed(1)} ${y1.toFixed(1)}`];
  const steps = coils * 2;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sign = i % 2 === 1 ? 1 : -1;
    const px = x1 + dx * t + nx * amp * sign;
    const py = y1 + dy * t + ny * amp * sign;
    pts.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  pts.push(`L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  return pts.join(" ");
}

export function ImpedanceControlSandbox() {
  const [mode, setMode] = useState<ControlMode>("stiff");
  const [wallX, setWallX] = useState(0.55); // m (starts 50 mm inside target)
  const [stiffnessK, setStiffnessK] = useState(220); // N/m
  const [dampingB, setDampingB] = useState(28); // N*s/m

  const analysis = useMemo(() => {
    const inContact = wallX < TARGET_X;
    const deflectionM = inContact ? TARGET_X - wallX : 0;
    const deflectionMm = deflectionM * 1000;
    const eeX = inContact ? wallX : TARGET_X;
    const eeY = TARGET_Y;

    const kActive = mode === "stiff" ? STIFF_K : stiffnessK;
    const bActive = mode === "stiff" ? STIFF_B : dampingB;

    const steadyForce = Math.min(MAX_FORCE, kActive * deflectionM);

    // Simulate a brief 0.30 m/s approach impact against the compliant wall
    // to show how damping B shapes peak impact force & damping ratio zeta
    let peakImpactForce = steadyForce;
    if (inContact) {
      const dt = 0.002;
      let x = wallX - 0.002;
      let v = 0.3; // m/s tapping into wall
      const kWall = 12000; // N/m rigid surface compliance
      for (let i = 0; i < 400; i++) {
        const fWall = x > wallX ? kWall * (x - wallX) : 0;
        const fCtrl = Math.max(
          -MAX_FORCE,
          Math.min(MAX_FORCE, kActive * (TARGET_X - x) - bActive * v)
        );
        const accel = (fCtrl - fWall) / EFF_MASS;
        v += accel * dt;
        x += v * dt;
        if (fWall > peakImpactForce) peakImpactForce = fWall;
      }
      peakImpactForce = Math.min(MAX_FORCE, peakImpactForce);
    }

    const dampingRatio = bActive / (2 * Math.sqrt(kActive * EFF_MASS));
    const ik = solveElbowUpIk(eeX, eeY);

    let safetyLabel = "Clear — No Contact";
    let safetyTone: "neutral" | "safe" | "warn" | "danger" = "neutral";
    if (inContact) {
      if (steadyForce <= 35) {
        safetyLabel = "Gentle / Safe Contact";
        safetyTone = "safe";
      } else if (steadyForce <= 85) {
        safetyLabel = "Firm Contact Force";
        safetyTone = "warn";
      } else {
        safetyLabel = "Force Overload Risk!";
        safetyTone = "danger";
      }
    }

    return {
      inContact,
      deflectionMm,
      eeX,
      eeY,
      kActive,
      bActive,
      steadyForce,
      peakImpactForce,
      dampingRatio,
      ik,
      safetyLabel,
      safetyTone,
    };
  }, [mode, wallX, stiffnessK, dampingB]);

  // SVG world mapping (meters -> pixels)
  const round2 = (v: number) => Math.round(v * 100) / 100;
  const originX = 52;
  const originY = 186;
  const scale = 330; // px per meter
  const toSvg = (xm: number, ym: number) => ({
    x: round2(originX + xm * scale),
    y: round2(originY - ym * scale),
  });

  const shoulderSvg = toSvg(0, 0);
  const elbowSvg = toSvg(analysis.ik.elbowX, analysis.ik.elbowY);
  const tipSvg = toSvg(analysis.ik.tipX, analysis.ik.tipY);
  const targetSvg = toSvg(TARGET_X, TARGET_Y);
  const wallSvgX = toSvg(wallX, 0).x;

  const forceArrowLen = analysis.inContact
    ? round2(Math.min(82, 14 + (analysis.steadyForce / MAX_FORCE) * 68))
    : 0;

  const badgeStyle =
    analysis.safetyTone === "safe"
      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
      : analysis.safetyTone === "warn"
      ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
      : analysis.safetyTone === "danger"
      ? "border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300"
      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Mode toggle header with plain-English subtitles */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Contact control mode"
          className="flex flex-wrap items-stretch gap-2"
        >
          <button
            type="button"
            onClick={() => setMode("stiff")}
            aria-pressed={mode === "stiff"}
            className={`rounded-lg px-3 py-1.5 text-left transition-colors ${
              mode === "stiff"
                ? "bg-[var(--axis-x)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <div className="text-xs font-semibold">
              Rigid Position Lock (Stiff)
            </div>
            <div
              className={`text-[10px] ${
                mode === "stiff" ? "text-white/85" : "text-[var(--ink-muted)]"
              }`}
            >
              Fights obstacles with huge force
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode("compliant")}
            aria-pressed={mode === "compliant"}
            className={`rounded-lg px-3 py-1.5 text-left transition-colors ${
              mode === "compliant"
                ? "bg-[var(--brand-accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <div className="text-xs font-semibold">
              Soft Virtual Spring (Compliant Impedance)
            </div>
            <div
              className={`text-[10px] ${
                mode === "compliant" ? "text-white/85" : "text-[var(--ink-muted)]"
              }`}
            >
              Gives way gently on contact
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setMode("stiff");
            setWallX(0.55);
            setStiffnessK(220);
            setDampingB(28);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Viewport */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              Hand-to-Wall Contact Interaction
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}
            >
              {analysis.safetyTone === "danger" ? (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {analysis.safetyLabel}
            </span>
          </div>

          <svg
            viewBox="0 0 380 230"
            className="h-[225px] w-full select-none rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/85"
            role="img"
            aria-label={`Robot arm in ${
              mode === "stiff" ? "Rigid Position Lock" : "Soft Virtual Spring"
            } mode pressing against wall with ${analysis.steadyForce.toFixed(1)} Newtons of contact force`}
          >
            {/* Floor line */}
            <line
              x1={16}
              y1={originY}
              x2={364}
              y2={originY}
              stroke="var(--ink-muted)"
              opacity={0.25}
            />

            {/* Nominal Target Crosshair */}
            <g transform={`translate(${targetSvg.x}, ${targetSvg.y})`}>
              <circle
                r={8}
                fill="none"
                stroke="var(--axis-y)"
                strokeWidth={1.8}
                strokeDasharray="3 2"
              />
              <line x1={-11} y1={0} x2={11} y2={0} stroke="var(--axis-y)" strokeWidth={1.2} />
              <line x1={0} y1={-11} x2={0} y2={11} stroke="var(--axis-y)" strokeWidth={1.2} />
              <text
                x={0}
                y={-15}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--axis-y)"
                className="font-mono font-semibold"
              >
                Target (0.60m)
              </text>
            </g>

            {/* Virtual Wall */}
            <g>
              <rect
                x={wallSvgX}
                y={22}
                width={20}
                height={176}
                rx={2}
                fill="var(--surface-subtle)"
                stroke="var(--ink-secondary)"
                strokeWidth={1.8}
              />
              {[36, 56, 76, 96, 116, 136, 156, 176].map((hy) => (
                <line
                  key={hy}
                  x1={wallSvgX + 2}
                  y1={hy}
                  x2={wallSvgX + 18}
                  y2={hy - 12}
                  stroke="var(--ink-muted)"
                  strokeWidth={1.2}
                  opacity={0.5}
                />
              ))}
              <text
                x={wallSvgX + 10}
                y={212}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--ink-secondary)"
                className="font-mono"
              >
                Wall (x={wallX.toFixed(2)}m)
              </text>
            </g>

            {/* Virtual Spring connecting tip to target */}
            {analysis.inContact && (
              <path
                d={buildSpringPath(tipSvg.x, tipSvg.y, targetSvg.x, targetSvg.y, 6)}
                fill="none"
                stroke="var(--brand-accent)"
                strokeWidth={2}
              />
            )}

            {/* 2-Link Robot Arm */}
            <line
              x1={shoulderSvg.x}
              y1={shoulderSvg.y}
              x2={elbowSvg.x}
              y2={elbowSvg.y}
              stroke="var(--ink-primary)"
              strokeWidth={8}
              strokeLinecap="round"
            />
            <line
              x1={elbowSvg.x}
              y1={elbowSvg.y}
              x2={tipSvg.x}
              y2={tipSvg.y}
              stroke="var(--brand-accent)"
              strokeWidth={7}
              strokeLinecap="round"
            />

            {/* Joints */}
            <circle
              cx={shoulderSvg.x}
              cy={shoulderSvg.y}
              r={8}
              fill="var(--surface-card)"
              stroke="var(--ink-primary)"
              strokeWidth={2.5}
            />
            <circle
              cx={elbowSvg.x}
              cy={elbowSvg.y}
              r={6.5}
              fill="var(--surface-card)"
              stroke="var(--ink-primary)"
              strokeWidth={2.2}
            />
            <circle
              cx={tipSvg.x}
              cy={tipSvg.y}
              r={6.5}
              fill={analysis.inContact ? "var(--axis-x)" : "var(--brand-accent)"}
              stroke="var(--surface-card)"
              strokeWidth={2}
            />

            {/* Contact Force Vector pushing into the wall */}
            {analysis.inContact && forceArrowLen > 0 && (
              <g>
                <line
                  x1={tipSvg.x}
                  y1={tipSvg.y}
                  x2={tipSvg.x + forceArrowLen}
                  y2={tipSvg.y}
                  stroke="var(--axis-x)"
                  strokeWidth={3}
                />
                <polygon
                  points={`${tipSvg.x + forceArrowLen + 6},${tipSvg.y} ${tipSvg.x + forceArrowLen - 3},${tipSvg.y - 5} ${tipSvg.x + forceArrowLen - 3},${tipSvg.y + 5}`}
                  fill="var(--axis-x)"
                />
                <text
                  x={tipSvg.x + forceArrowLen / 2}
                  y={tipSvg.y + 18}
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--axis-x)"
                  className="font-mono font-semibold"
                >
                  F = {analysis.steadyForce.toFixed(1)} N
                </text>
              </g>
            )}
          </svg>

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-3 py-2">
              <div className="text-[11px] text-[var(--ink-muted)]">Steady Push Force</div>
              <div className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {analysis.steadyForce.toFixed(1)} N
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-3 py-2">
              <div className="text-[11px] text-[var(--ink-muted)]">
                Spring Squish (Δx)
              </div>
              <div className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {analysis.deflectionMm.toFixed(0)} mm
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-3 py-2">
              <div className="text-[11px] text-[var(--ink-muted)]">
                Initial Tap Spike
              </div>
              <div className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {analysis.peakImpactForce.toFixed(1)} N
              </div>
            </div>
          </div>
        </div>

        {/* Sliders & Impedance Readout */}
        <div className="p-4 lg:col-span-5 space-y-3.5">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor="wall-pos" className="font-medium text-[var(--ink-primary)]">
                  Obstacle Wall Position (x_wall)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {wallX.toFixed(2)} m
                </span>
              </div>
              <input
                id="wall-pos"
                type="range"
                min={0.45}
                max={0.68}
                step={0.01}
                value={wallX}
                onChange={(e) => setWallX(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            {mode === "stiff" && (
              <p
                id="imp-stiff-locked-note"
                className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] leading-snug text-[var(--ink-primary)]"
              >
                Switch to <strong>Soft Virtual Spring</strong> mode above to unlock{" "}
                <strong>Stiffness (K)</strong> and <strong>Damping (B)</strong> sliders.
              </p>
            )}

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor="imp-k" className="font-medium text-[var(--ink-primary)]">
                  Virtual Spring Stiffness (K)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {mode === "stiff" ? `${STIFF_K} (locked)` : `${stiffnessK}`} N/m
                </span>
              </div>
              <input
                id="imp-k"
                type="range"
                min={50}
                max={800}
                step={10}
                disabled={mode === "stiff"}
                aria-describedby={mode === "stiff" ? "imp-stiff-locked-note" : undefined}
                value={stiffnessK}
                onChange={(e) => setStiffnessK(Number(e.target.value))}
                className="w-full cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor="imp-b" className="font-medium text-[var(--ink-primary)]">
                  Virtual Shock Absorber (B)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {mode === "stiff" ? `${STIFF_B} (locked)` : `${dampingB}`} N·s/m
                </span>
              </div>
              <input
                id="imp-b"
                type="range"
                min={4}
                max={80}
                step={2}
                disabled={mode === "stiff"}
                aria-describedby={mode === "stiff" ? "imp-stiff-locked-note" : undefined}
                value={dampingB}
                onChange={(e) => setDampingB(Number(e.target.value))}
                className="w-full cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--ink-secondary)]">
                Active Spring Stiffness (K_eff)
              </span>
              <span className="font-mono text-[var(--ink-primary)]">
                {analysis.kActive} N/m
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-secondary)]">
                Bounce Factor (Damping Ratio ζ)
              </span>
              <span className="font-mono text-[var(--ink-primary)]">
                {analysis.dampingRatio.toFixed(2)}{" "}
                {analysis.dampingRatio < 0.7 ? "(bouncy)" : "(cushioned)"}
              </span>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              ζ &lt; 0.7 bounces against hard surfaces; ζ ≥ 0.7 cushions the initial tap smoothly.
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] px-3 py-2 space-y-1">
            <div className="font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
              F = K·(x_target − x) − B·ẋ &nbsp;|&nbsp; τ = g(q) + J(q)ᵀ F
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
              <strong className="text-[var(--ink-secondary)]">Plain English:</strong>{" "}
              Hand force = virtual spring pull toward target minus velocity brake;{" "}
              <span className="font-mono">J(q)ᵀ F</span> converts that gentle hand force into joint motor torques.
            </p>
          </div>
        </div>
      </div>

      {/* Takeaway footer */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-4 py-2 text-xs text-[var(--ink-secondary)]">
        <strong className="font-semibold text-[var(--ink-primary)]">Takeaway:</strong>{" "}
        When a wall sits 50 mm in front of the target,{" "}
        <span className="font-medium text-[var(--ink-primary)]">Rigid Position Lock</span>{" "}
        slams to its 180 N limit, whereas{" "}
        <span className="font-medium text-[var(--ink-primary)]">Soft Virtual Spring</span>{" "}
        yields safely like a human wrist wiping a table.
      </div>
    </div>
  );
}
