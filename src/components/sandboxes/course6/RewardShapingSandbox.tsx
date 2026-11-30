"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

type Diagnosis =
  | "Clean Reach"
  | "Lost (No Breadcrumbs)"
  | "Lazy / Reward Hacking"
  | "Jittery Overshoot";

const START = { x: -0.78, y: -0.72 };
const GOAL = { x: 0.7, y: 0.6 };
const GOAL_RADIUS = 0.14;
const GRID_N = 18;

function simulateRewardEpisode(
  denseWeight: number,
  sparseBonus: number,
  actionPenalty: number
) {
  // Benefit vs. action-cost ratio determines whether greedy optimization moves or hacks by sitting still
  const guidedBenefit =
    denseWeight * 1.35 +
    (denseWeight >= 0.15 ? sparseBonus * 0.06 : sparseBonus * 0.012);
  const costScale = 0.12 + actionPenalty * 1.4;
  const driveRatio = guidedBenefit / costScale;

  let diagnosis: Diagnosis = "Clean Reach";
  if (denseWeight < 0.18) {
    diagnosis = "Lost (No Breadcrumbs)";
  } else if (driveRatio < 0.72) {
    diagnosis = "Lazy / Reward Hacking";
  } else if (
    actionPenalty < 0.14 &&
    (denseWeight >= 1.1 || sparseBonus >= 11)
  ) {
    diagnosis = "Jittery Overshoot";
  }

  const isUnderDriven =
    diagnosis === "Lost (No Breadcrumbs)" ||
    diagnosis === "Lazy / Reward Hacking";

  const dt = 0.1;
  const steps = 46;
  let x = START.x;
  let y = START.y;
  let vx = 0;
  let vy = 0;

  // Effective feedback gains shaped by reward weights
  const effort = isUnderDriven
    ? Math.max(0.0, Math.min(0.42, (driveRatio - 0.15) * 0.55))
    : 1.0;

  const kp =
    diagnosis === "Jittery Overshoot"
      ? 6.2 + denseWeight * 1.8 + sparseBonus * 0.08
      : isUnderDriven
      ? 1.6 * effort
      : 2.8 + denseWeight * 0.75;

  const kd =
    diagnosis === "Jittery Overshoot"
      ? 0.32 + actionPenalty * 1.8
      : isUnderDriven
      ? 3.4
      : 2.3 + actionPenalty * 1.45;

  const maxAccel = diagnosis === "Jittery Overshoot" ? 4.8 : 2.6;

  const trajectory: { x: number; y: number }[] = [{ x, y }];
  let totalReturn = 0;
  let totalEnergy = 0;

  for (let t = 0; t < steps; t++) {
    const dx = GOAL.x - x;
    const dy = GOAL.y - y;

    // Subtle lateral exploration ripple if dense shaping is absent
    const driftX = denseWeight < 0.18 ? 0.08 * Math.sin(t * 0.45) : 0;
    const driftY = denseWeight < 0.18 ? 0.08 * Math.cos(t * 0.35) : 0;

    let ax = kp * dx - kd * vx + driftX;
    let ay = kp * dy - kd * vy + driftY;

    // Lazy policy refuses to pay torque cost beyond a minimal nudge
    if (isUnderDriven && t > 7) {
      ax *= 0.25;
      ay *= 0.25;
    }

    const aMag = Math.hypot(ax, ay);
    if (aMag > maxAccel) {
      ax = (ax / aMag) * maxAccel;
      ay = (ay / aMag) * maxAccel;
    }

    vx += ax * dt;
    vy += ay * dt;
    // Slight physical drag
    vx *= 0.96;
    vy *= 0.96;
    x = Math.max(-1.05, Math.min(1.05, x + vx * dt));
    y = Math.max(-1.05, Math.min(1.05, y + vy * dt));

    const newDist = Math.hypot(GOAL.x - x, GOAL.y - y);
    const inGoal = newDist <= GOAL_RADIUS;
    const stepReward =
      -denseWeight * newDist -
      actionPenalty * (ax * ax + ay * ay) * 0.25 +
      (inGoal ? sparseBonus * 0.25 : 0);

    totalReturn += stepReward;
    totalEnergy += (ax * ax + ay * ay) * dt;
    trajectory.push({ x, y });
  }

  const finalDist = Math.hypot(GOAL.x - x, GOAL.y - y);

  return {
    diagnosis,
    trajectory,
    totalReturn,
    finalDist,
    totalEnergy,
  };
}

const REWARD_PRESETS = [
  {
    id: "balanced",
    label: "Balanced Reach",
    dense: 1.4,
    sparse: 10.0,
    penalty: 0.3,
  },
  {
    id: "lost",
    label: "No Breadcrumbs (Lost)",
    dense: 0.0,
    sparse: 10.0,
    penalty: 0.3,
  },
  {
    id: "lazy",
    label: "Lazy Reward Hacking",
    dense: 0.5,
    sparse: 4.0,
    penalty: 1.8,
  },
  {
    id: "overshoot",
    label: "Jittery Overshoot",
    dense: 2.2,
    sparse: 18.0,
    penalty: 0.0,
  },
] as const;

export function RewardShapingSandbox() {
  const [denseWeight, setDenseWeight] = useState(1.4);
  const [sparseBonus, setSparseBonus] = useState(10.0);
  const [actionPenalty, setActionPenalty] = useState(0.3);

  const sim = useMemo(
    () => simulateRewardEpisode(denseWeight, sparseBonus, actionPenalty),
    [denseWeight, sparseBonus, actionPenalty]
  );

  // Build 2D reward contour grid over [-1.1, 1.1] x [-1.1, 1.1]
  const gridCells = useMemo(() => {
    const cells: { ix: number; iy: number; norm: number; isGoal: boolean }[] = [];
    const span = 2.2;
    const cellSize = span / GRID_N;
    for (let iy = 0; iy < GRID_N; iy++) {
      for (let ix = 0; ix < GRID_N; ix++) {
        const wx = -1.1 + (ix + 0.5) * cellSize;
        const wy = 1.1 - (iy + 0.5) * cellSize;
        const d = Math.hypot(wx - GOAL.x, wy - GOAL.y);
        const inGoal = d <= GOAL_RADIUS;
        const raw = -denseWeight * d + (inGoal ? sparseBonus * 0.25 : 0);
        // Normalize smoothly into [0, 1] for heatmap fill
        const minExpected = -Math.max(0.5, denseWeight) * 2.8;
        const maxExpected = Math.max(0.5, sparseBonus * 0.25);
        const norm = Math.max(
          0.04,
          Math.min(1, (raw - minExpected) / (maxExpected - minExpected + 1e-6))
        );
        cells.push({ ix, iy, norm, isGoal: inGoal });
      }
    }
    return cells;
  }, [denseWeight, sparseBonus]);

  // SVG coordinate mapping
  const plotLeft = 40;
  const plotTop = 16;
  const plotSize = 276;
  const toSvg = (wx: number, wy: number) => ({
    x: plotLeft + ((wx + 1.1) / 2.2) * plotSize,
    y: plotTop + ((1.1 - wy) / 2.2) * plotSize,
  });

  const cellPx = plotSize / GRID_N;
  const startSvg = toSvg(START.x, START.y);
  const goalSvg = toSvg(GOAL.x, GOAL.y);
  const goalRadiusPx = (GOAL_RADIUS / 2.2) * plotSize;

  const pathPts = sim.trajectory
    .map((p) => {
      const s = toSvg(p.x, p.y);
      return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
    })
    .join(" ");

  const lastPt = sim.trajectory[sim.trajectory.length - 1];
  const lastSvg = toSvg(lastPt.x, lastPt.y);

  const diagColor =
    sim.diagnosis === "Clean Reach"
      ? "var(--axis-y)"
      : sim.diagnosis === "Jittery Overshoot"
      ? "var(--axis-x)"
      : "#f59e0b";

  const diagNote =
    sim.diagnosis === "Clean Reach"
      ? "Balanced shaping: distance breadcrumbs guide the robot smoothly toward the goal, and a moderate motor effort penalty brakes it gently inside the green target ring."
      : sim.diagnosis === "Lost (No Breadcrumbs)"
      ? "No distance breadcrumbs! Far away from the tiny green jackpot circle, every step looks equally flat, so the robot wanders in place without a trail to follow."
      : sim.diagnosis === "Lazy / Reward Hacking"
      ? "Lazy reward hacking! Moving costs more in motor-effort penalties than reaching the goal pays back, so the AI discovers it scores higher by parking near Start and doing nothing."
      : "Jittery overshoot! Huge reward incentives with zero motor effort penalty make the robot slam full throttle, rocketing past the goal and oscillating back and forth.";

  const applyPreset = (dense: number, sparse: number, penalty: number) => {
    setDenseWeight(dense);
    setSparseBonus(sparse);
    setActionPenalty(penalty);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Header Bar with 4 Quick-Try Preset Pills */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Reward shaping failure mode presets"
            className="flex flex-wrap items-center gap-1.5"
          >
            {REWARD_PRESETS.map((preset) => {
              const isActive =
                Math.abs(denseWeight - preset.dense) < 0.04 &&
                Math.abs(sparseBonus - preset.sparse) < 0.2 &&
                Math.abs(actionPenalty - preset.penalty) < 0.03;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    applyPreset(preset.dense, preset.sparse, preset.penalty)
                  }
                  aria-pressed={isActive}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--brand-accent)] text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => applyPreset(1.4, 10.0, 0.3)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Learned Behavior:
          </span>
          <span
            className="inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold"
            style={{
              borderColor: diagColor,
              color: diagColor,
              backgroundColor: "var(--surface-card)",
            }}
          >
            {sim.diagnosis}
          </span>
        </div>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* 2D Reward Contour Grid + Rollout SVG */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <svg
            viewBox="0 0 360 315"
            className="h-[295px] w-full select-none"
            role="img"
            aria-label={`2D reward landscape and learned reaching path showing ${sim.diagnosis} with ${sim.finalDist.toFixed(2)} meters final distance to goal`}
          >
            {/* Heatmap Grid */}
            <g>
              {gridCells.map((c) => (
                <rect
                  key={`${c.ix}-${c.iy}`}
                  x={plotLeft + c.ix * cellPx}
                  y={plotTop + c.iy * cellPx}
                  width={cellPx + 0.4}
                  height={cellPx + 0.4}
                  fill={c.isGoal ? "#16a34a" : "var(--brand-accent)"}
                  fillOpacity={c.isGoal ? 0.38 : 0.05 + c.norm * 0.28}
                />
              ))}
            </g>

            {/* Plot border */}
            <rect
              x={plotLeft}
              y={plotTop}
              width={plotSize}
              height={plotSize}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth={1.2}
            />

            {/* Distance Contour Rings centered on Goal */}
            {[0.4, 0.85, 1.35].map((r) => (
              <circle
                key={r}
                cx={goalSvg.x}
                cy={goalSvg.y}
                r={(r / 2.2) * plotSize}
                fill="none"
                stroke="var(--ink-muted)"
                strokeWidth={0.8}
                strokeDasharray="3 3"
                opacity={denseWeight > 0.05 ? 0.35 : 0.12}
              />
            ))}

            {/* Goal Zone */}
            <circle
              cx={goalSvg.x}
              cy={goalSvg.y}
              r={goalRadiusPx}
              fill="#16a34a"
              fillOpacity={0.22}
              stroke="var(--axis-y)"
              strokeWidth={2}
            />
            <circle cx={goalSvg.x} cy={goalSvg.y} r={4} fill="var(--axis-y)" />
            <text
              x={goalSvg.x - 16}
              y={goalSvg.y - goalRadiusPx - 6}
              fontSize={10}
              fill="var(--ink-primary)"
              className="font-mono font-semibold"
            >
              Goal
            </text>

            {/* Trajectory */}
            <polyline
              fill="none"
              stroke={diagColor}
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pathPts}
            />

            {/* Waypoint Dots */}
            {sim.trajectory
              .filter((_, i) => i % 3 === 0)
              .map((p, i) => {
                const s = toSvg(p.x, p.y);
                return (
                  <circle
                    key={i}
                    cx={s.x}
                    cy={s.y}
                    r={2}
                    fill={diagColor}
                    opacity={0.75}
                  />
                );
              })}

            {/* Start State */}
            <circle
              cx={startSvg.x}
              cy={startSvg.y}
              r={5.5}
              fill="var(--surface-card)"
              stroke="var(--ink-primary)"
              strokeWidth={2}
            />
            <text
              x={startSvg.x + 9}
              y={startSvg.y + 4}
              fontSize={10}
              fill="var(--ink-primary)"
              className="font-mono"
            >
              Start
            </text>

            {/* Final Agent Position */}
            <circle cx={lastSvg.x} cy={lastSvg.y} r={5} fill={diagColor} />
          </svg>

          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Brighter grid squares reward more points per step. Dashed rings show distance breadcrumbs leading into the green jackpot zone.
          </p>
        </div>

        {/* Sliders & Diagnostics */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <div>
              <div className="mb-0.5 flex justify-between text-xs">
                <label
                  htmlFor="rs-dense"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Distance Breadcrumb Weight
                </label>
                <span className="font-mono">{denseWeight.toFixed(1)}</span>
              </div>
              <p
                id="rs-dense-hint"
                className="mb-1 text-[11px] text-[var(--ink-muted)]"
              >
                Continuous reward trail pulling the robot closer every step
              </p>
              <input
                id="rs-dense"
                type="range"
                min={0}
                max={3.0}
                step={0.1}
                value={denseWeight}
                aria-describedby="rs-dense-hint"
                onChange={(e) => setDenseWeight(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-0.5 flex justify-between text-xs">
                <label
                  htmlFor="rs-sparse"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Goal Jackpot Bonus
                </label>
                <span className="font-mono">+{sparseBonus.toFixed(1)}</span>
              </div>
              <p
                id="rs-sparse-hint"
                className="mb-1 text-[11px] text-[var(--ink-muted)]"
              >
                Big bonus paid only when inside the green goal circle
              </p>
              <input
                id="rs-sparse"
                type="range"
                min={0}
                max={25}
                step={0.5}
                value={sparseBonus}
                aria-describedby="rs-sparse-hint"
                onChange={(e) => setSparseBonus(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-0.5 flex justify-between text-xs">
                <label
                  htmlFor="rs-energy"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Motor Effort Penalty
                </label>
                <span className="font-mono">{actionPenalty.toFixed(2)}</span>
              </div>
              <p
                id="rs-energy-hint"
                className="mb-1 text-[11px] text-[var(--ink-muted)]"
              >
                Points subtracted for pushing hard — acts like a speed brake
              </p>
              <input
                id="rs-energy"
                type="range"
                min={0}
                max={2.5}
                step={0.05}
                value={actionPenalty}
                aria-describedby="rs-energy-hint"
                onChange={(e) => setActionPenalty(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 space-y-2.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Score &amp; Effort Telemetry
            </p>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Episode Score (Total Return)
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[var(--brand-accent)]">
                  {sim.totalReturn.toFixed(1)}
                </div>
              </div>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Final Distance to Goal
                </div>
                <div
                  className="mt-0.5 text-sm font-semibold"
                  style={{ color: diagColor }}
                >
                  {sim.finalDist.toFixed(2)} m
                </div>
              </div>
            </div>
            <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs flex justify-between">
              <span className="text-[var(--ink-muted)]">
                Total Motor Effort Used (∑‖a‖²dt)
              </span>
              <span className="font-semibold text-[var(--ink-primary)]">
                {sim.totalEnergy.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {diagNote}
          </div>
        </div>
      </div>
    </div>
  );
}
