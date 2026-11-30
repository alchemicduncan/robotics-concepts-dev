"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

type ActionSpaceMode = "joint" | "base" | "wrist";
type PolicyFreq = 10 | 50;

const L1 = 0.85;
const L2 = 0.75;
const START_POS = { x: 0.45, y: 0.74 };
const NOMINAL_TARGET = { x: 1.05, y: 0.28 };
const TABLE_Y = 0.22;

function solveIK(wx: number, wy: number) {
  const maxR = L1 + L2 - 0.02;
  const minR = Math.abs(L1 - L2) + 0.02;
  const r = Math.max(minR, Math.min(maxR, Math.hypot(wx, wy)));
  const ang = Math.atan2(wy, wx);
  const cos2 = Math.max(
    -1,
    Math.min(1, (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2))
  );
  const t2 = -Math.acos(cos2); // elbow-up tabletop reach
  const t1 = ang - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
  return { t1, t2 };
}

function forwardFK(t1: number, t2: number) {
  const elbow = { x: L1 * Math.cos(t1), y: L1 * Math.sin(t1) };
  const tip = {
    x: elbow.x + L2 * Math.cos(t1 + t2),
    y: elbow.y + L2 * Math.sin(t1 + t2),
  };
  return { elbow, tip, phi: t1 + t2 };
}

function simulateRollout(
  mode: ActionSpaceMode,
  freq: PolicyFreq,
  tableShift: number
) {
  const target = { x: NOMINAL_TARGET.x + tableShift, y: NOMINAL_TARGET.y };
  const qStart = solveIK(START_POS.x, START_POS.y);
  const qNominal = solveIK(NOMINAL_TARGET.x, NOMINAL_TARGET.y);

  // Simulate 1.6 seconds with a 500 Hz inner PD controller; policy updates at 10 Hz or 50 Hz
  const simHz = 500;
  const dt = 1 / simHz;
  const totalSteps = 800;
  const holdSteps = freq === 10 ? 50 : 10;

  // Base-frame policy suffers partial spatial extrapolation drift when table moves
  const baseGoal = {
    x: NOMINAL_TARGET.x + 0.58 * tableShift,
    y: NOMINAL_TARGET.y,
  };

  let t1 = qStart.t1;
  let t2 = qStart.t2;
  let v1 = 0;
  let v2 = 0;
  let cmdX = START_POS.x;
  let cmdY = START_POS.y;
  let qCmd = { t1, t2 };

  const path: { x: number; y: number; tick: boolean }[] = [];
  const startPose = forwardFK(t1, t2);
  path.push({ x: startPose.tip.x, y: startPose.tip.y, tick: true });

  for (let step = 0; step < totalSteps; step++) {
    const isPolicyTick = step % holdSteps === 0;
    const pose = forwardFK(t1, t2);

    if (isPolicyTick) {
      const progress = Math.min(1, (step + holdSteps) / (totalSteps * 0.78));
      const stepFraction = freq === 10 ? 0.52 : 0.22;
      const maxStep = freq === 10 ? 0.16 : 0.032;

      if (mode === "joint") {
        // Memorized joint-space delta policy anchored to nominal configuration
        const desiredT1 = qStart.t1 + (qNominal.t1 - qStart.t1) * progress;
        const desiredT2 = qStart.t2 + (qNominal.t2 - qStart.t2) * progress;
        qCmd = { t1: desiredT1, t2: desiredT2 };
      } else if (mode === "base") {
        // Base-frame EEF delta integrated on Cartesian setpoint via Course 1 IK
        const errX = baseGoal.x - cmdX;
        const errY = baseGoal.y - cmdY;
        const dist = Math.hypot(errX, errY);
        const stepLen = Math.min(maxStep, dist * stepFraction);
        if (dist > 1e-6) {
          cmdX += (errX / dist) * stepLen;
          cmdY += (errY / dist) * stepLen;
        }
        qCmd = solveIK(cmdX, cmdY);
      } else {
        // Wrist-frame delta: observe mug in local gripper frame, act locally, rotate back
        const dxWorld = target.x - cmdX;
        const dyWorld = target.y - cmdY;
        const c = Math.cos(pose.phi);
        const s = Math.sin(pose.phi);
        const errWristX = c * dxWorld + s * dyWorld;
        const errWristY = -s * dxWorld + c * dyWorld;
        const dist = Math.hypot(errWristX, errWristY);
        const stepLen = Math.min(maxStep, dist * stepFraction);

        if (dist > 1e-6) {
          const dWristX = (errWristX / dist) * stepLen;
          const dWristY = (errWristY / dist) * stepLen;
          // Rotate local wrist delta back into base frame
          cmdX += c * dWristX - s * dWristY;
          cmdY += s * dWristX + c * dWristY;
        }
        qCmd = solveIK(cmdX, cmdY);
      }
    }

    // Course 4 500 Hz low-level joint PD tracking loop
    const kp = 420;
    const kd = 38;
    const acc1 = kp * (qCmd.t1 - t1) - kd * v1;
    const acc2 = kp * (qCmd.t2 - t2) - kd * v2;
    v1 += acc1 * dt;
    v2 += acc2 * dt;
    t1 += v1 * dt;
    t2 += v2 * dt;

    if (step % 5 === 0 || isPolicyTick) {
      const nextPose = forwardFK(t1, t2);
      path.push({ x: nextPose.tip.x, y: nextPose.tip.y, tick: isPolicyTick });
    }
  }

  const finalPose = forwardFK(t1, t2);
  const errorMeters = Math.hypot(
    finalPose.tip.x - target.x,
    finalPose.tip.y - target.y
  );

  // Measure smoothness from discrete second-differences (jerk proxy) along path
  let accelSum = 0;
  for (let i = 2; i < path.length; i++) {
    const ax = path[i].x - 2 * path[i - 1].x + path[i - 2].x;
    const ay = path[i].y - 2 * path[i - 1].y + path[i - 2].y;
    accelSum += Math.hypot(ax, ay);
  }
  const avgAccel = accelSum / Math.max(1, path.length - 2);
  const rawSmoothness = 100 - avgAccel * 9500 - (freq === 10 ? 16 : 0);
  const smoothness = Math.max(18, Math.min(98, Math.round(rawSmoothness)));

  return {
    target,
    path,
    finalPose,
    errorCm: errorMeters * 100,
    smoothness,
  };
}

export function ActionSpaceArenaSandbox() {
  const [mode, setMode] = useState<ActionSpaceMode>("wrist");
  const [freq, setFreq] = useState<PolicyFreq>(50);
  const [tableShift, setTableShift] = useState<number>(0.22);

  const sim = useMemo(
    () => simulateRollout(mode, freq, tableShift),
    [mode, freq, tableShift]
  );

  const scale = 210;
  const ox = 65;
  const oy = 250;
  const toSvg = (x: number, y: number) => ({
    x: Math.round((ox + x * scale) * 100) / 100,
    y: Math.round((oy - y * scale) * 100) / 100,
  });

  const baseSvg = toSvg(0, 0);
  const elbowSvg = toSvg(sim.finalPose.elbow.x, sim.finalPose.elbow.y);
  const tipSvg = toSvg(sim.finalPose.tip.x, sim.finalPose.tip.y);
  const nomTargetSvg = toSvg(NOMINAL_TARGET.x, NOMINAL_TARGET.y);
  const targetSvg = toSvg(sim.target.x, sim.target.y);
  const startSvg = toSvg(START_POS.x, START_POS.y);

  const pathPoints = sim.path
    .map((p) => {
      const s = toSvg(p.x, p.y);
      return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
    })
    .join(" ");

  const reset = () => {
    setMode("wrist");
    setFreq(50);
    setTableShift(0.22);
  };

  const modeSummary =
    mode === "joint"
      ? "Joint Angles (Δq) replays memorized hinge angles [Δθ₁, Δθ₂] from training. When someone slides the mug, the arm blindly reaches for the old training spot."
      : mode === "base"
      ? "Shoulder-Frame Hand Step (Base Δx, Δy) steers hand steps relative to the fixed robot base via inverse kinematics — straighter paths, though large table shifts still cause drift."
      : "Gripper-Camera Step (Wrist Δx, Δy) moves relative to what the wrist camera sees right in front of the fingers. Even when the mug slides, local visual feedback locks right onto it!";

  const genScore = Math.max(
    0,
    Math.min(100, Math.round(100 - sim.errorCm * 2.5))
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Scenario Banner */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/65 px-4 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <strong className="font-semibold text-[var(--ink-primary)]">
          Scenario:
        </strong>{" "}
        An AI policy learned to grab the mug at its training spot (
        <span className="font-mono">0.00 m</span>). Now someone slid the mug along the table — which action coordinate system still reaches it cleanly?
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Action coordinate system"
          className="inline-flex flex-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
        >
          {(
            [
              { id: "joint", label: "Joint Angles (Δq)" },
              { id: "base", label: "Shoulder-Frame Hand Step (Base Δx, Δy)" },
              { id: "wrist", label: "Gripper-Camera Step (Wrist Δx, Δy)" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              aria-pressed={mode === item.id}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                mode === item.id
                  ? "bg-[var(--brand-accent)] text-white"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Policy update rate"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
          >
            {(
              [
                { hz: 10 as const, label: "10 Hz (100 ms steps)" },
                { hz: 50 as const, label: "50 Hz (20 ms smooth steps)" },
              ]
            ).map((item) => (
              <button
                key={item.hz}
                type="button"
                onClick={() => setFreq(item.hz)}
                aria-pressed={freq === item.hz}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  freq === item.hz
                    ? "bg-[var(--brand-accent)] text-white"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </button>
            ))}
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
      </div>

      {/* Main Content */}
      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* SVG Arena */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <svg
            viewBox="0 0 430 300"
            className="h-[285px] w-full select-none"
            role="img"
            aria-label={`Robot arm reaching toward shifted mug using ${
              mode === "joint"
                ? "Joint Angles"
                : mode === "base"
                ? "Shoulder-Frame Hand Step"
                : "Gripper-Camera Step"
            } at ${freq} Hertz, missing by ${sim.errorCm.toFixed(1)} centimeters`}
          >
            {/* Reference grid lines */}
            {[0, 0.5, 1.0, 1.5].map((gx) => {
              const sx = ox + gx * scale;
              return (
                <line
                  key={`gx-${gx}`}
                  x1={sx}
                  y1={16}
                  x2={sx}
                  y2={284}
                  stroke="currentColor"
                  opacity={0.1}
                  strokeWidth={1}
                />
              );
            })}
            {[0, 0.4, 0.8].map((gy) => {
              const sy = oy - gy * scale;
              return (
                <line
                  key={`gy-${gy}`}
                  x1={20}
                  y1={sy}
                  x2={415}
                  y2={sy}
                  stroke="currentColor"
                  opacity={0.1}
                  strokeWidth={1}
                />
              );
            })}

            {/* Table surface */}
            <line
              x1={toSvg(0.45, TABLE_Y).x}
              y1={toSvg(0.45, TABLE_Y).y}
              x2={toSvg(1.62, TABLE_Y).x}
              y2={toSvg(1.62, TABLE_Y).y}
              stroke="var(--ink-muted)"
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.45}
            />
            <text
              x={toSvg(1.42, TABLE_Y).x}
              y={toSvg(1.42, TABLE_Y).y + 15}
              fontSize={10}
              fill="var(--ink-muted)"
              className="font-mono"
            >
              Tabletop
            </text>

            {/* Ideal direct path to shifted mug */}
            <line
              x1={startSvg.x}
              y1={startSvg.y}
              x2={targetSvg.x}
              y2={targetSvg.y}
              stroke="var(--ink-muted)"
              strokeWidth={1.3}
              strokeDasharray="4 4"
              opacity={0.6}
            />

            {/* Nominal mug ghost when shifted */}
            {Math.abs(tableShift) > 0.015 && (
              <g opacity={0.45}>
                <rect
                  x={nomTargetSvg.x - 9}
                  y={nomTargetSvg.y - 10}
                  width={18}
                  height={20}
                  rx={3}
                  fill="none"
                  stroke="var(--ink-muted)"
                  strokeWidth={1.4}
                  strokeDasharray="3 2"
                />
                <text
                  x={nomTargetSvg.x}
                  y={nomTargetSvg.y + 22}
                  textAnchor="middle"
                  fontSize={9}
                  fill="var(--ink-muted)"
                  className="font-mono"
                >
                  Training spot
                </text>
              </g>
            )}

            {/* Shifted Target Mug */}
            <g transform={`translate(${targetSvg.x}, ${targetSvg.y})`}>
              <circle
                r={16}
                fill="#f97316"
                fillOpacity={0.16}
                stroke="#f97316"
                strokeWidth={1.4}
              />
              <rect
                x={-8}
                y={-9}
                width={16}
                height={18}
                rx={3}
                fill="#f97316"
              />
              <text
                x={12}
                y={-12}
                fontSize={10}
                fill="var(--ink-primary)"
                className="font-mono font-semibold"
              >
                Target Mug
              </text>
            </g>

            {/* Executed Rollout Trajectory */}
            <polyline
              fill="none"
              stroke="var(--brand-accent)"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={pathPoints}
            />

            {/* Policy tick dots along trajectory */}
            {sim.path
              .filter((p) => p.tick)
              .map((p, idx) => {
                const s = toSvg(p.x, p.y);
                return (
                  <circle
                    key={idx}
                    cx={s.x}
                    cy={s.y}
                    r={freq === 10 ? 3 : 1.7}
                    fill="var(--brand-accent)"
                    opacity={freq === 10 ? 0.9 : 0.45}
                  />
                );
              })}

            {/* Start marker */}
            <circle cx={startSvg.x} cy={startSvg.y} r={4} fill="var(--ink-secondary)" />
            <text
              x={startSvg.x - 16}
              y={startSvg.y - 10}
              fontSize={10}
              fill="var(--ink-muted)"
              className="font-mono"
            >
              Start
            </text>

            {/* Robot Base Frame Axes */}
            <line
              x1={baseSvg.x}
              y1={baseSvg.y}
              x2={baseSvg.x + 28}
              y2={baseSvg.y}
              stroke="var(--axis-x)"
              strokeWidth={2}
            />
            <line
              x1={baseSvg.x}
              y1={baseSvg.y}
              x2={baseSvg.x}
              y2={baseSvg.y - 28}
              stroke="var(--axis-y)"
              strokeWidth={2}
            />

            {/* Robot Arm Links at Final Pose */}
            <line
              x1={baseSvg.x}
              y1={baseSvg.y}
              x2={elbowSvg.x}
              y2={elbowSvg.y}
              stroke="var(--ink-primary)"
              strokeWidth={6}
              strokeLinecap="round"
              opacity={0.85}
            />
            <line
              x1={elbowSvg.x}
              y1={elbowSvg.y}
              x2={tipSvg.x}
              y2={tipSvg.y}
              stroke="var(--ink-primary)"
              strokeWidth={4.5}
              strokeLinecap="round"
              opacity={0.85}
            />
            <circle
              cx={baseSvg.x}
              cy={baseSvg.y}
              r={6}
              fill="var(--surface-card)"
              stroke="var(--ink-primary)"
              strokeWidth={2}
            />
            <circle
              cx={elbowSvg.x}
              cy={elbowSvg.y}
              r={5}
              fill="var(--surface-card)"
              stroke="var(--ink-primary)"
              strokeWidth={2}
            />

            {/* End-effector + Wrist local axes */}
            <g
              transform={`translate(${tipSvg.x}, ${tipSvg.y}) rotate(${(
                (-sim.finalPose.phi * 180) /
                Math.PI
              ).toFixed(2)})`}
            >
              <line
                x1={0}
                y1={0}
                x2={22}
                y2={0}
                stroke="var(--axis-x)"
                strokeWidth={2}
              />
              <line
                x1={0}
                y1={0}
                x2={0}
                y2={-22}
                stroke="var(--axis-y)"
                strokeWidth={2}
              />
              <circle
                cx={0}
                cy={0}
                r={4.5}
                fill="var(--brand-accent)"
                stroke="var(--surface-card)"
                strokeWidth={1.5}
              />
            </g>
          </svg>

          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Dots show each AI policy decision (<span className="font-mono">{freq === 10 ? "100 ms" : "20 ms"}</span> apart).{" "}
            <span className="font-medium text-[var(--ink-secondary)]">10 Hz</span> takes chunky 100 ms jumps, whereas{" "}
            <span className="font-medium text-[var(--ink-secondary)]">50 Hz</span> updates smoothly every 20 ms.
          </p>
        </div>

        {/* Controls & Telemetry */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="asa-shift"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Slide Mug Along Table (Shift)
                </label>
                <span className="font-mono text-[var(--ink-primary)]">
                  {tableShift >= 0
                    ? `+${tableShift.toFixed(2)}`
                    : tableShift.toFixed(2)}{" "}
                  m
                </span>
              </div>
              <input
                id="asa-shift"
                type="range"
                min={-0.35}
                max={0.35}
                step={0.01}
                value={tableShift}
                onChange={(e) => setTableShift(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
              <div className="mt-0.5 flex justify-between text-[10px] font-mono text-[var(--ink-muted)]">
                <span>−0.35 m (left)</span>
                <span>0.00 m (training spot)</span>
                <span>+0.35 m (right)</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 space-y-2.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Reach Accuracy &amp; Smoothness
            </p>

            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Miss Distance (Final Error)
                </div>
                <div
                  className="mt-0.5 text-sm font-semibold"
                  style={{
                    color:
                      sim.errorCm <= 4
                        ? "var(--axis-y)"
                        : sim.errorCm <= 14
                        ? "#f59e0b"
                        : "var(--axis-x)",
                  }}
                >
                  {sim.errorCm.toFixed(1)} cm
                </div>
              </div>

              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Motion Smoothness
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[var(--brand-accent)]">
                  {sim.smoothness} / 100
                </div>
              </div>

              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Shift Adaptation Score
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                  {genScore}%
                </div>
              </div>

              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Step Interval (Δt)
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                  {freq === 10 ? "100 ms (10 Hz)" : "20 ms (50 Hz)"}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {modeSummary}
          </div>
        </div>
      </div>
    </div>
  );
}
