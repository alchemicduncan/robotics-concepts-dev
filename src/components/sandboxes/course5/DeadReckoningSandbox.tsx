"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

type LoopShape = "square" | "oval";

const DEG = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapAngle(rad: number) {
  let a = rad;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

interface SimStep {
  t: number;
  tx: number;
  ty: number;
  tTheta: number;
  ex: number;
  ey: number;
  eTheta: number;
  posErr: number;
  hdgErrDeg: number;
}

function simulateLoop(
  shape: LoopShape,
  slipPct: number,
  gyroBiasDeg: number,
  noiseLevel: number
) {
  const rng = mulberry32(20260501);
  const randNormal = () => {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  const dt = 0.2;
  const steps: SimStep[] = [];
  const trueIncrements: Array<{ ds: number; dTheta: number }> = [];

  if (shape === "square") {
    const sideLen = 3.2;
    const straightSteps = 24;
    const turnSteps = 6;
    const ds = sideLen / straightSteps;
    const dTurn = Math.PI / 2 / turnSteps;
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < straightSteps; i++) {
        trueIncrements.push({ ds, dTheta: 0 });
      }
      for (let i = 0; i < turnSteps; i++) {
        trueIncrements.push({ ds: 0, dTheta: dTurn });
      }
    }
  } else {
    const total = 120;
    const rx = 2.0;
    const ry = 1.35;
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= total; i++) {
      const phi = (i / total) * 2 * Math.PI;
      pts.push({ x: rx * Math.sin(phi), y: -ry * Math.cos(phi) });
    }
    let prevHeading = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    for (let i = 0; i < total; i++) {
      const dx = pts[i + 1].x - pts[i].x;
      const dy = pts[i + 1].y - pts[i].y;
      const ds = Math.hypot(dx, dy);
      const nextHeading = Math.atan2(dy, dx);
      const dTheta = i === 0 ? 0 : wrapAngle(nextHeading - prevHeading);
      prevHeading = nextHeading;
      trueIncrements.push({ ds, dTheta });
    }
  }

  let tx = shape === "square" ? -1.6 : 0;
  let ty = shape === "square" ? -1.6 : -1.35;
  let tTheta = 0;

  let ex = tx;
  let ey = ty;
  let eTheta = tTheta;
  let totalDist = 0;

  steps.push({
    t: 0,
    tx,
    ty,
    tTheta,
    ex,
    ey,
    eTheta,
    posErr: 0,
    hdgErrDeg: 0,
  });

  const gyroBiasRadPerStep = gyroBiasDeg * DEG * dt;
  const slipFactor = 1 + slipPct / 100;
  const asymPull = (slipPct / 100) * 0.14;

  for (let i = 0; i < trueIncrements.length; i++) {
    const { ds, dTheta } = trueIncrements[i];
    totalDist += ds;

    // Ground truth update
    const tMid = tTheta + dTheta * 0.5;
    tx += ds * Math.cos(tMid);
    ty += ds * Math.sin(tMid);
    tTheta = wrapAngle(tTheta + dTheta);

    // Dead-reckoned measurement with wheel error, gyro bias, and zero-mean noise
    const nDist = randNormal() * noiseLevel * 0.025;
    const nAng = randNormal() * noiseLevel * (1.2 * DEG);

    const dsMeas = Math.max(0, ds * slipFactor + (ds > 0 ? nDist : nDist * 0.25));
    const dThetaMeas = dTheta + gyroBiasRadPerStep + asymPull * ds + nAng;

    const eMid = eTheta + dThetaMeas * 0.5;
    ex += dsMeas * Math.cos(eMid);
    ey += dsMeas * Math.sin(eMid);
    eTheta = wrapAngle(eTheta + dThetaMeas);

    const posErr = Math.hypot(ex - tx, ey - ty);
    const hdgErrDeg = wrapAngle(eTheta - tTheta) * RAD_TO_DEG;

    steps.push({
      t: (i + 1) * dt,
      tx,
      ty,
      tTheta,
      ex,
      ey,
      eTheta,
      posErr,
      hdgErrDeg,
    });
  }

  return { steps, totalDist };
}

export function DeadReckoningSandbox() {
  const [shape, setShape] = useState<LoopShape>("square");
  const [slipPct, setSlipPct] = useState(2.5);
  const [gyroBiasDeg, setGyroBiasDeg] = useState(0.7);
  const [noiseLevel, setNoiseLevel] = useState(0.25);

  const sim = useMemo(
    () => simulateLoop(shape, slipPct, gyroBiasDeg, noiseLevel),
    [shape, slipPct, gyroBiasDeg, noiseLevel]
  );

  const last = sim.steps[sim.steps.length - 1];

  // Fit both trajectories comfortably inside the 420x300 SVG viewport
  const layout = useMemo(() => {
    let minX = -2.3;
    let maxX = 2.3;
    let minY = -2.1;
    let maxY = 2.1;
    for (const s of sim.steps) {
      minX = Math.min(minX, s.tx, s.ex);
      maxX = Math.max(maxX, s.tx, s.ex);
      minY = Math.min(minY, s.ty, s.ey);
      maxY = Math.max(maxY, s.ty, s.ey);
    }
    const pad = 0.55;
    minX -= pad;
    maxX += pad;
    minY -= pad;
    maxY += pad;
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const W = 420;
    const H = 300;
    const scale = Math.min((W - 36) / spanX, (H - 36) / spanY);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const toSvg = (wx: number, wy: number) => ({
      x: Math.round((W / 2 + (wx - cx) * scale) * 100) / 100,
      y: Math.round((H / 2 - (wy - cy) * scale) * 100) / 100,
    });

    const truePts = sim.steps
      .map((s) => {
        const p = toSvg(s.tx, s.ty);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");

    const estPts = sim.steps
      .map((s) => {
        const p = toSvg(s.ex, s.ey);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");

    const startSvg = toSvg(sim.steps[0].tx, sim.steps[0].ty);
    const trueEndSvg = toSvg(last.tx, last.ty);
    const estEndSvg = toSvg(last.ex, last.ey);
    const originSvg = toSvg(0, 0);

    return { truePts, estPts, startSvg, trueEndSvg, estEndSvg, originSvg, scale };
  }, [sim.steps, last]);

  // Error curve sparkline SVG geometry
  const errChart = useMemo(() => {
    const W = 320;
    const H = 104;
    const padL = 34;
    const padR = 10;
    const padT = 10;
    const padB = 20;
    const maxErr = Math.max(0.5, ...sim.steps.map((s) => s.posErr));
    const maxT = sim.steps[sim.steps.length - 1].t || 1;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const coords = sim.steps.map((s) => ({
      x: padL + (s.t / maxT) * innerW,
      y: padT + innerH - (s.posErr / maxErr) * innerH,
    }));

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(" ");
    const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(
      padT + innerH
    ).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

    return { W, H, padL, padT, innerW, innerH, maxErr, maxT, linePath, areaPath };
  }, [sim.steps]);

  const reset = () => {
    setShape("square");
    setSlipPct(2.5);
    setGyroBiasDeg(0.7);
    setNoiseLevel(0.25);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="text-xs font-semibold text-[var(--ink-primary)]">
              Dead Reckoning
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              Navigating blind from wheel counts + rotation sensor
            </div>
          </div>

          <div
            role="group"
            aria-label="Drive path shape"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
          >
            {(
              [
                { id: "square", label: "Square Lap" },
                { id: "oval", label: "Oval Track" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setShape(item.id)}
                aria-pressed={shape === item.id}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  shape === item.id
                    ? "bg-[var(--brand-accent)] text-white"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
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
        {/* Top-down Path Plot */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between gap-2">
          <svg
            viewBox="0 0 420 300"
            className="h-[290px] w-full select-none"
            role="img"
            aria-label={`Top-down path comparing true robot lap against dead-reckoning estimate with ${last.posErr.toFixed(2)} meters start-to-finish drift gap`}
          >
            {/* Reference World Axes at (0,0) */}
            <g opacity={0.45}>
              <line
                x1={layout.originSvg.x}
                y1={layout.originSvg.y}
                x2={layout.originSvg.x + 28}
                y2={layout.originSvg.y}
                stroke="var(--axis-x)"
                strokeWidth={1.6}
              />
              <line
                x1={layout.originSvg.x}
                y1={layout.originSvg.y}
                x2={layout.originSvg.x}
                y2={layout.originSvg.y - 28}
                stroke="var(--axis-y)"
                strokeWidth={1.6}
              />
              <circle
                cx={layout.originSvg.x}
                cy={layout.originSvg.y}
                r={2.5}
                fill="var(--ink-muted)"
              />
            </g>

            {/* Ground truth path */}
            <polyline
              points={layout.truePts}
              fill="none"
              stroke="var(--axis-y)"
              strokeWidth={2.5}
              strokeOpacity={0.85}
            />

            {/* Dead-reckoned estimated path */}
            <polyline
              points={layout.estPts}
              fill="none"
              stroke="var(--brand-accent)"
              strokeWidth={2.5}
              strokeDasharray="6 4"
            />

            {/* Start-to-finish drift gap vector */}
            {last.posErr > 0.04 && (
              <line
                x1={layout.trueEndSvg.x}
                y1={layout.trueEndSvg.y}
                x2={layout.estEndSvg.x}
                y2={layout.estEndSvg.y}
                stroke="var(--axis-x)"
                strokeWidth={2}
                strokeDasharray="3 3"
              />
            )}

            {/* Start / True Finish marker */}
            <circle
              cx={layout.startSvg.x}
              cy={layout.startSvg.y}
              r={6}
              fill="var(--surface-card)"
              stroke="var(--axis-y)"
              strokeWidth={2.4}
            />
            <text
              x={layout.startSvg.x + 9}
              y={layout.startSvg.y + 4}
              fontSize={10}
              fill="var(--ink-primary)"
              className="font-mono font-semibold"
            >
              Start / True Finish
            </text>

            {/* Dead-reckoned final pose marker */}
            <circle
              cx={layout.estEndSvg.x}
              cy={layout.estEndSvg.y}
              r={5.5}
              fill="var(--axis-x)"
              stroke="var(--surface-card)"
              strokeWidth={1.5}
            />
            <text
              x={layout.estEndSvg.x + 8}
              y={layout.estEndSvg.y - 6}
              fontSize={10}
              fill="var(--axis-x)"
              className="font-mono font-semibold"
            >
              Blind Est. Finish
            </text>
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 inline-block bg-[var(--axis-y)]" />
                True path
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 inline-block border-t-2 border-dashed border-[var(--brand-accent)]" />
                Dead reckoning (blind guess)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 inline-block border-t-2 border-dotted border-[var(--axis-x)]" />
                Start-to-finish drift gap
              </span>
            </div>
            <span className="font-mono">Path: {sim.totalDist.toFixed(1)} m</span>
          </div>
        </div>

        {/* Sliders, Error Curve & Readout */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <div>
              <div className="mb-0.5 flex justify-between text-xs">
                <label
                  htmlFor="dr-slip"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Wheel Slip / Tire Size Error (%)
                </label>
                <span className="font-mono font-medium text-[var(--ink-primary)]">
                  {slipPct >= 0 ? `+${slipPct.toFixed(1)}%` : `${slipPct.toFixed(1)}%`}
                </span>
              </div>
              <p id="dr-slip-hint" className="mb-1 text-[11px] text-[var(--ink-muted)]">
                Wheels spin slightly farther or shorter than encoders count
              </p>
              <input
                id="dr-slip"
                type="range"
                min={-6}
                max={6}
                step={0.5}
                value={slipPct}
                aria-describedby="dr-slip-hint"
                onChange={(e) => setSlipPct(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-0.5 flex justify-between text-xs">
                <label
                  htmlFor="dr-gyro"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Rotation Sensor Drift (IMU Gyro Bias)
                </label>
                <span className="font-mono font-medium text-[var(--ink-primary)]">
                  {gyroBiasDeg >= 0
                    ? `+${gyroBiasDeg.toFixed(1)}°/s`
                    : `${gyroBiasDeg.toFixed(1)}°/s`}
                </span>
              </div>
              <p id="dr-gyro-hint" className="mb-1 text-[11px] text-[var(--ink-muted)]">
                Tiny constant spin error even at rest
              </p>
              <input
                id="dr-gyro"
                type="range"
                min={-2.0}
                max={2.0}
                step={0.1}
                value={gyroBiasDeg}
                aria-describedby="dr-gyro-hint"
                onChange={(e) => setGyroBiasDeg(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-0.5 flex justify-between text-xs">
                <label
                  htmlFor="dr-noise"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Random Sensor Jitter (Noise)
                </label>
                <span className="font-mono font-medium text-[var(--ink-primary)]">
                  {noiseLevel.toFixed(2)}×
                </span>
              </div>
              <p id="dr-noise-hint" className="mb-1 text-[11px] text-[var(--ink-muted)]">
                Moment-to-moment random bumps on each step
              </p>
              <input
                id="dr-noise"
                type="range"
                min={0}
                max={1.0}
                step={0.05}
                value={noiseLevel}
                aria-describedby="dr-noise-hint"
                onChange={(e) => setNoiseLevel(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          {/* Cumulative Position Error Chart */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Accumulated Position Drift
              </p>
              <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                0 – {errChart.maxT.toFixed(0)} s
              </span>
            </div>

            <svg
              viewBox={`0 0 ${errChart.W} ${errChart.H}`}
              className="w-full h-[96px]"
              role="img"
              aria-label="Accumulated dead-reckoning position drift over time"
            >
              <line
                x1={errChart.padL}
                y1={errChart.padT + errChart.innerH}
                x2={errChart.padL + errChart.innerW}
                y2={errChart.padT + errChart.innerH}
                stroke="var(--border-subtle)"
                strokeWidth={1}
              />
              <line
                x1={errChart.padL}
                y1={errChart.padT}
                x2={errChart.padL}
                y2={errChart.padT + errChart.innerH}
                stroke="var(--border-subtle)"
                strokeWidth={1}
              />
              <text
                x={errChart.padL - 4}
                y={errChart.padT + 8}
                fontSize={9}
                textAnchor="end"
                fill="var(--ink-muted)"
                className="font-mono"
              >
                {errChart.maxErr.toFixed(1)}m
              </text>
              <text
                x={errChart.padL - 4}
                y={errChart.padT + errChart.innerH}
                fontSize={9}
                textAnchor="end"
                fill="var(--ink-muted)"
                className="font-mono"
              >
                0
              </text>
              <text
                x={errChart.padL + errChart.innerW}
                y={errChart.H - 4}
                fontSize={9}
                textAnchor="end"
                fill="var(--ink-muted)"
                className="font-mono"
              >
                {errChart.maxT.toFixed(0)}s
              </text>

              <path d={errChart.areaPath} fill="var(--axis-x)" fillOpacity={0.14} />
              <path d={errChart.linePath} fill="none" stroke="var(--axis-x)" strokeWidth={2} />
            </svg>

            {/* Start-to-Finish Drift Readout */}
            <div className="grid grid-cols-2 gap-2 font-mono text-xs pt-1">
              <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Start-to-Finish Drift Gap
                </div>
                <div className="font-semibold text-[var(--axis-x)]">
                  {last.posErr.toFixed(2)} m
                </div>
              </div>
              <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Final Heading Drift (Δθ)
                </div>
                <div className="font-semibold text-[var(--brand-accent)]">
                  {last.hdgErrDeg >= 0
                    ? `+${last.hdgErrDeg.toFixed(1)}°`
                    : `${last.hdgErrDeg.toFixed(1)}°`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Guided prompt footer */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-4 py-2 text-xs text-[var(--ink-secondary)]">
        <strong className="font-semibold text-[var(--ink-primary)]">What to try:</strong>{" "}
        Set wheel slip and random noise to <span className="font-mono">0</span>, leaving only{" "}
        <span className="font-mono">+0.7°/s</span> gyro bias — watch how a tiny constant spin error bends the entire path off course!
      </div>
    </div>
  );
}
