"use client";

import { useId, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

type ProfileKind = "trapezoidal" | "quintic";

interface SamplePoint {
  t: number;
  q: number;
  v: number;
  a: number;
  j: number;
}

interface ProfileResult {
  T: number;
  samples: SamplePoint[];
  peakV: number;
  peakA: number;
  peakJ: number | null; // null represents Dirac impulse (infinite jerk)
  isTriangular: boolean;
  impulseTimes: Array<{ t: number; sign: 1 | -1 }>;
  limitingBound: "velocity" | "acceleration" | "both";
}

function computeProfile(
  deltaQ: number,
  vMax: number,
  aMax: number,
  kind: ProfileKind
): ProfileResult {
  const N = 160;
  const samples: SamplePoint[] = [];

  if (kind === "trapezoidal") {
    const dRamp = (vMax * vMax) / aMax;
    const isTriangular = deltaQ < dRamp;
    const tAcc = isTriangular ? Math.sqrt(deltaQ / aMax) : vMax / aMax;
    const tCruise = isTriangular ? 0 : (deltaQ - dRamp) / vMax;
    const T = 2 * tAcc + tCruise;
    const peakV = isTriangular ? aMax * tAcc : vMax;
    const peakA = aMax;

    for (let i = 0; i <= N; i++) {
      const t = (T * i) / N;
      let q = 0;
      let v = 0;
      let a = 0;
      if (t < tAcc) {
        q = 0.5 * aMax * t * t;
        v = aMax * t;
        a = aMax;
      } else if (t < tAcc + tCruise) {
        q = 0.5 * aMax * tAcc * tAcc + vMax * (t - tAcc);
        v = vMax;
        a = 0;
      } else {
        const tr = Math.max(0, T - t);
        q = deltaQ - 0.5 * aMax * tr * tr;
        v = aMax * tr;
        a = -aMax;
      }
      samples.push({ t, q, v, a, j: 0 });
    }

    const impulseTimes: Array<{ t: number; sign: 1 | -1 }> = isTriangular
      ? [
          { t: 0, sign: 1 },
          { t: tAcc, sign: -1 },
          { t: T, sign: 1 },
        ]
      : [
          { t: 0, sign: 1 },
          { t: tAcc, sign: -1 },
          { t: tAcc + tCruise, sign: -1 },
          { t: T, sign: 1 },
        ];

    return {
      T,
      samples,
      peakV,
      peakA,
      peakJ: null,
      isTriangular,
      impulseTimes,
      limitingBound: isTriangular ? "acceleration" : "both",
    };
  }

  // Minimum-jerk quintic scaled to satisfy both vMax and aMax
  const tForV = (1.875 * deltaQ) / vMax;
  const tForA = Math.sqrt(((10 / Math.sqrt(3)) * deltaQ) / aMax);
  const T = Math.max(tForV, tForA);

  let peakV = 0;
  let peakA = 0;
  let peakJ = 0;

  for (let i = 0; i <= N; i++) {
    const t = (T * i) / N;
    const tau = T > 0 ? t / T : 0;
    const tau2 = tau * tau;
    const tau3 = tau2 * tau;
    const tau4 = tau3 * tau;
    const tau5 = tau4 * tau;

    const q = deltaQ * (10 * tau3 - 15 * tau4 + 6 * tau5);
    const v = (deltaQ / T) * (30 * tau2 - 60 * tau3 + 30 * tau4);
    const a = (deltaQ / (T * T)) * (60 * tau - 180 * tau2 + 120 * tau3);
    const j = (deltaQ / (T * T * T)) * (60 - 360 * tau + 360 * tau2);

    peakV = Math.max(peakV, Math.abs(v));
    peakA = Math.max(peakA, Math.abs(a));
    peakJ = Math.max(peakJ, Math.abs(j));

    samples.push({ t, q, v, a, j });
  }

  const limitingBound =
    Math.abs(tForV - tForA) < 1e-3
      ? "both"
      : tForV > tForA
      ? "velocity"
      : "acceleration";

  return {
    T,
    samples,
    peakV,
    peakA,
    peakJ,
    isTriangular: false,
    impulseTimes: [],
    limitingBound,
  };
}

export function VelocityProfileSandbox() {
  const uid = useId();
  const [deltaQ, setDeltaQ] = useState<number>(2.5);
  const [vMax, setVMax] = useState<number>(1.5);
  const [aMax, setAMax] = useState<number>(2.0);
  const [kind, setKind] = useState<ProfileKind>("trapezoidal");

  const resetAll = () => {
    setDeltaQ(2.5);
    setVMax(1.5);
    setAMax(2.0);
    setKind("trapezoidal");
  };

  const profile = useMemo(
    () => computeProfile(deltaQ, vMax, aMax, kind),
    [deltaQ, vMax, aMax, kind]
  );

  // Chart layout constants (shared X time scale across all 4 charts)
  const chartW = 540;
  const chartH = 74;
  const padL = 56;
  const padR = 18;
  const padY = 10;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padY * 2;

  const toX = (t: number) =>
    padL + (profile.T > 0 ? (t / profile.T) * plotW : 0);

  const buildPath = (
    accessor: (s: SamplePoint) => number,
    minVal: number,
    maxVal: number
  ) => {
    const span = maxVal - minVal || 1;
    return profile.samples
      .map((s, i) => {
        const x = toX(s.t);
        const y = padY + (1 - (accessor(s) - minVal) / span) * plotH;
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  };

  const jBound =
    profile.peakJ !== null ? Math.max(profile.peakJ * 1.15, 1) : 10;

  const rows: Array<{
    key: string;
    label: string;
    unit: string;
    color: string;
    minVal: number;
    maxVal: number;
    refLines?: number[];
    pathD: string;
    isJerk?: boolean;
  }> = [
    {
      key: "pos",
      label: "Position q(t)",
      unit: "m",
      color: "var(--brand-accent)",
      minVal: 0,
      maxVal: Math.max(deltaQ * 1.08, 0.1),
      pathD: buildPath((s) => s.q, 0, Math.max(deltaQ * 1.08, 0.1)),
    },
    {
      key: "vel",
      label: "Speed v(t)",
      unit: "m/s",
      color: "var(--axis-y)",
      minVal: -0.1 * vMax,
      maxVal: vMax * 1.15,
      refLines: [0, vMax],
      pathD: buildPath((s) => s.v, -0.1 * vMax, vMax * 1.15),
    },
    {
      key: "acc",
      label: "Acceleration a(t)",
      unit: "m/s²",
      color: "#d97706",
      minVal: -aMax * 1.2,
      maxVal: aMax * 1.2,
      refLines: [-aMax, 0, aMax],
      pathD: buildPath((s) => s.a, -aMax * 1.2, aMax * 1.2),
    },
    {
      key: "jerk",
      label: "Jerk / Whiplash j(t)",
      unit: "m/s³",
      color: "var(--axis-x)",
      minVal: -jBound,
      maxVal: jBound,
      refLines: [0],
      pathD: buildPath((s) => s.j, -jBound, jBound),
      isJerk: true,
    },
  ];

  const vBoundOk = profile.peakV <= vMax + 1e-4;
  const aBoundOk = profile.peakA <= aMax + 1e-4;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Trajectory velocity profile"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setKind("trapezoidal")}
            aria-pressed={kind === "trapezoidal"}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              kind === "trapezoidal"
                ? "bg-[var(--brand-accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Trapezoidal
          </button>
          <button
            type="button"
            onClick={() => setKind("quintic")}
            aria-pressed={kind === "quintic"}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              kind === "quintic"
                ? "bg-[var(--brand-accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Smooth S-Curve (Minimum-Jerk / Quintic)
          </button>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Status & Bounds Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--ink-primary)]">
            Duration T ={" "}
            <strong className="text-[var(--brand-accent)]">
              {profile.T.toFixed(2)} s
            </strong>
          </span>
          {kind === "trapezoidal" && profile.isTriangular && (
            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] text-amber-700 dark:text-amber-300">
              Short trip: triangular speed (v_max not reached)
            </span>
          )}
          {kind === "quintic" && (
            <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--ink-secondary)]">
              Limited by: {profile.limitingBound}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span
            style={{ color: vBoundOk ? "var(--axis-y)" : "var(--axis-x)" }}
          >
            Peak speed: {profile.peakV.toFixed(2)}/{vMax.toFixed(2)} m/s
          </span>
          <span
            style={{ color: aBoundOk ? "var(--axis-y)" : "var(--axis-x)" }}
          >
            Peak accel: {profile.peakA.toFixed(2)}/{aMax.toFixed(2)} m/s²
          </span>
          <span
            style={{
              color: profile.peakJ === null ? "var(--axis-x)" : "var(--ink-secondary)",
            }}
          >
            Peak jerk:{" "}
            {profile.peakJ === null ? "∞ whiplash spikes" : `${profile.peakJ.toFixed(1)} m/s³`}
          </span>
        </div>
      </div>

      {/* Inline Whiplash / S-Curve Callout */}
      <div
        className={`border-b border-[var(--border-subtle)] px-4 py-2 text-xs ${
          kind === "trapezoidal"
            ? "bg-red-500/10 text-[var(--ink-primary)]"
            : "bg-emerald-500/10 text-[var(--ink-primary)]"
        }`}
      >
        {kind === "trapezoidal" ? (
          <>
            <strong>Why the red ∞ whiplash spikes?</strong> Trapezoidal profiles jump{" "}
            <em>instantaneously</em> from <span className="font-mono">0</span> to{" "}
            <span className="font-mono">max acceleration</span> — rattling gearboxes and sloshing open drinks. Switch to{" "}
            <strong>Smooth S-Curve</strong> to ramp acceleration gently!
          </>
        ) : (
          <>
            <strong>Smooth 5th-degree S-curve (smootherstep):</strong> Acceleration ramps smoothly from{" "}
            <span className="font-mono">0</span> instead of snapping on, eliminating{" "}
            <span className="font-mono">∞ whiplash spikes</span> so motors, gears, and payloads glide cleanly.
          </>
        )}
      </div>

      {/* Synchronized 4-Curve SVG Stack */}
      <div className="bg-engineering-grid p-3 space-y-2">
        {rows.map((row) => {
          const span = row.maxVal - row.minVal || 1;
          const zeroY = padY + (1 - (0 - row.minVal) / span) * plotH;

          return (
            <div
              key={row.key}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/95 px-2 py-1"
            >
              <div className="flex items-center justify-between px-1 text-[11px]">
                <span className="font-semibold text-[var(--ink-primary)]">
                  {row.label}
                </span>
                <span className="font-mono text-[var(--ink-muted)]">
                  {row.unit}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-[68px] w-full select-none"
                role="img"
                aria-label={`${row.label} trajectory plot`}
              >
                {/* Reference lines */}
                {row.refLines?.map((val, idx) => {
                  const y = padY + (1 - (val - row.minVal) / span) * plotH;
                  const isZero = val === 0;
                  return (
                    <g key={idx}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={padL + plotW}
                        y2={y}
                        stroke={isZero ? "var(--ink-muted)" : row.color}
                        strokeOpacity={isZero ? 0.35 : 0.4}
                        strokeDasharray={isZero ? undefined : "4 3"}
                        strokeWidth={1}
                      />
                      {!isZero && (
                        <text
                          x={padL - 5}
                          y={y + 3}
                          fontSize={9}
                          textAnchor="end"
                          fill="var(--ink-muted)"
                          fontFamily="monospace"
                        >
                          {val.toFixed(1)}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Y zero label */}
                <text
                  x={padL - 5}
                  y={Math.min(chartH - 6, Math.max(10, zeroY + 3))}
                  fontSize={9}
                  textAnchor="end"
                  fill="var(--ink-muted)"
                  fontFamily="monospace"
                >
                  0
                </text>

                {/* Curve */}
                <path
                  d={row.pathD}
                  fill="none"
                  stroke={row.color}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Impulse spikes on trapezoidal jerk */}
                {row.isJerk &&
                  profile.impulseTimes.map((imp, idx) => {
                    const x = toX(imp.t);
                    const yTop = imp.sign > 0 ? padY + 3 : chartH - padY - 3;
                    return (
                      <g key={idx}>
                        <line
                          x1={x}
                          y1={zeroY}
                          x2={x}
                          y2={yTop}
                          stroke="var(--axis-x)"
                          strokeWidth={2.2}
                          strokeDasharray="3 2"
                        />
                        <circle
                          cx={x}
                          cy={yTop}
                          r={3}
                          fill="var(--axis-x)"
                        />
                      </g>
                    );
                  })}

                {/* Time axis ticks at t=0 and t=T */}
                <line
                  x1={padL}
                  y1={padY}
                  x2={padL}
                  y2={chartH - padY}
                  stroke="var(--border-subtle)"
                />
                <line
                  x1={padL + plotW}
                  y1={padY}
                  x2={padL + plotW}
                  y2={chartH - padY}
                  stroke="var(--border-subtle)"
                  strokeDasharray="2 2"
                />
              </svg>
            </div>
          );
        })}

        <div className="flex justify-between px-14 font-mono text-[10px] text-[var(--ink-muted)]">
          <span>t = 0.00 s</span>
          <span>t = {(profile.T / 2).toFixed(2)} s</span>
          <span>t = {profile.T.toFixed(2)} s</span>
        </div>
      </div>

      {/* Sliders */}
      <div className="grid gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${uid}-vel-dq`} className="text-[var(--ink-secondary)]">
              Travel Distance (<span className="font-mono">Δq</span>)
            </label>
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              {deltaQ.toFixed(1)} m
            </span>
          </div>
          <input
            id={`${uid}-vel-dq`}
            type="range"
            min={0.4}
            max={6.0}
            step={0.1}
            value={deltaQ}
            onChange={(e) => setDeltaQ(Number(e.target.value))}
            className="w-full cursor-pointer"
          />
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${uid}-vel-vmax`} className="text-[var(--ink-secondary)]">
              Max Speed (<span className="font-mono">v_max</span>)
            </label>
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              {vMax.toFixed(1)} m/s
            </span>
          </div>
          <input
            id={`${uid}-vel-vmax`}
            type="range"
            min={0.5}
            max={4.0}
            step={0.1}
            value={vMax}
            onChange={(e) => setVMax(Number(e.target.value))}
            className="w-full cursor-pointer"
          />
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${uid}-vel-amax`} className="text-[var(--ink-secondary)]">
              Max Acceleration (<span className="font-mono">a_max</span>)
            </label>
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              {aMax.toFixed(1)} m/s²
            </span>
          </div>
          <input
            id={`${uid}-vel-amax`}
            type="range"
            min={0.5}
            max={6.0}
            step={0.1}
            value={aMax}
            onChange={(e) => setAMax(Number(e.target.value))}
            className="w-full cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
