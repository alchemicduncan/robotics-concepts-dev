"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Zap } from "lucide-react";

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// 1-link gravity-loaded arm parameters
const MASS = 1.2; // kg
const LINK_LEN = 0.7; // m (effective CoM radius)
const GRAVITY = 9.81; // m/s^2
const INERTIA = 0.65; // kg*m^2
const DAMPING_VISCOUS = 0.35; // N*m*s/rad
const MAX_TORQUE = 40; // N*m actuator limit

const THETA_START_DEG = -60;
const THETA_TARGET_DEG = 25;
const SIM_DURATION = 4.0; // seconds
const DT = 0.005; // 200 Hz RK2 integration

interface SimSample {
  t: number;
  thetaDeg: number;
  torque: number;
}

interface SimResult {
  samples: SimSample[];
  settledDeg: number;
  steadyErrorDeg: number;
  overshootPct: number;
  peakTorque: number;
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function simulateArm(
  kp: number,
  ki: number,
  kd: number,
  gravityComp: boolean,
  injectDisturbance: boolean
): SimResult {
  const targetRad = THETA_TARGET_DEG * DEG_TO_RAD;
  const startRad = THETA_START_DEG * DEG_TO_RAD;
  const stepSpanDeg = THETA_TARGET_DEG - THETA_START_DEG;

  let theta = startRad;
  let omega = 0;
  let integralErr = 0;

  const totalSteps = Math.round(SIM_DURATION / DT);
  const samples: SimSample[] = [];
  let maxThetaDeg = THETA_START_DEG;
  let peakTorque = 0;

  const computeTorque = (th: number, om: number, integ: number) => {
    const err = targetRad - th;
    const tauPid = kp * err + ki * integ - kd * om;
    const tauFf = gravityComp ? MASS * GRAVITY * LINK_LEN * Math.cos(th) : 0;
    return clamp(tauPid + tauFf, -MAX_TORQUE, MAX_TORQUE);
  };

  const computeAccel = (th: number, om: number, tauMotor: number, t: number) => {
    const tauGrav = MASS * GRAVITY * LINK_LEN * Math.cos(th);
    const tauDist = injectDisturbance && t >= 2.0 && t <= 2.35 ? -9.5 : 0;
    return (tauMotor - tauGrav - DAMPING_VISCOUS * om + tauDist) / INERTIA;
  };

  for (let step = 0; step <= totalSteps; step++) {
    const t = step * DT;
    const tauNow = computeTorque(theta, omega, integralErr);
    const thetaDeg = theta * RAD_TO_DEG;

    if (thetaDeg > maxThetaDeg) maxThetaDeg = thetaDeg;
    if (Math.abs(tauNow) > peakTorque) peakTorque = Math.abs(tauNow);

    if (step % 4 === 0) {
      samples.push({ t, thetaDeg, torque: tauNow });
    }

    if (step === totalSteps) break;

    // RK2 (midpoint) step with anti-windup clamped integrator
    const err1 = targetRad - theta;
    const tau1 = computeTorque(theta, omega, integralErr);
    const k1Theta = omega;
    const k1Omega = computeAccel(theta, omega, tau1, t);

    const midTheta = theta + 0.5 * DT * k1Theta;
    const midOmega = omega + 0.5 * DT * k1Omega;
    const midInteg = clamp(integralErr + 0.5 * DT * err1, -2.5, 2.5);
    const tauMid = computeTorque(midTheta, midOmega, midInteg);

    const k2Theta = midOmega;
    const k2Omega = computeAccel(midTheta, midOmega, tauMid, t + 0.5 * DT);

    theta += DT * k2Theta;
    omega += DT * k2Omega;

    // Conditional integration (anti-windup when saturated in same direction)
    const nextErr = targetRad - theta;
    const rawTau = kp * nextErr + ki * integralErr - kd * omega + (gravityComp ? MASS * GRAVITY * LINK_LEN * Math.cos(theta) : 0);
    const saturatedHigh = rawTau >= MAX_TORQUE && nextErr > 0;
    const saturatedLow = rawTau <= -MAX_TORQUE && nextErr < 0;
    if (!saturatedHigh && !saturatedLow) {
      integralErr = clamp(integralErr + nextErr * DT, -2.5, 2.5);
    }
  }

  const settledDeg = samples[samples.length - 1]?.thetaDeg ?? THETA_START_DEG;
  const steadyErrorDeg = THETA_TARGET_DEG - settledDeg;
  const overshootDeg = Math.max(0, maxThetaDeg - THETA_TARGET_DEG);
  const overshootPct = (overshootDeg / stepSpanDeg) * 100;

  return {
    samples,
    settledDeg,
    steadyErrorDeg,
    overshootPct,
    peakTorque,
  };
}

export function GravityPidSandbox() {
  const [kp, setKp] = useState(22);
  const [ki, setKi] = useState(0);
  const [kd, setKd] = useState(3.2);
  const [gravityComp, setGravityComp] = useState(false);
  const [injectDisturbance, setInjectDisturbance] = useState(false);

  const sim = useMemo(
    () => simulateArm(kp, ki, kd, gravityComp, injectDisturbance),
    [kp, ki, kd, gravityComp, injectDisturbance]
  );

  const applyPreset = (
    nextKp: number,
    nextKi: number,
    nextKd: number,
    nextGrav: boolean,
    nextDist: boolean
  ) => {
    setKp(nextKp);
    setKi(nextKi);
    setKd(nextKd);
    setGravityComp(nextGrav);
    setInjectDisturbance(nextDist);
  };

  // Arm SVG coordinates
  const armPivotX = 72;
  const armPivotY = 126;
  const armPixLen = 112;
  const targetRad = THETA_TARGET_DEG * DEG_TO_RAD;
  const settledRad = sim.settledDeg * DEG_TO_RAD;

  const targetTipX = armPivotX + armPixLen * Math.cos(targetRad);
  const targetTipY = armPivotY - armPixLen * Math.sin(targetRad);
  const settledTipX = armPivotX + armPixLen * Math.cos(settledRad);
  const settledTipY = armPivotY - armPixLen * Math.sin(settledRad);

  // Step-response plot mapping
  const plotLeft = 44;
  const plotRight = 358;
  const plotTop = 18;
  const plotBottom = 176;
  const minDeg = -105;
  const maxDeg = 75;

  const toPlotX = (t: number) =>
    plotLeft + (t / SIM_DURATION) * (plotRight - plotLeft);
  const toPlotY = (deg: number) =>
    plotBottom -
    (clamp(deg, minDeg, maxDeg) - minDeg) / (maxDeg - minDeg) * (plotBottom - plotTop);

  const tracePoints = sim.samples
    .map((s) => `${toPlotX(s.t).toFixed(1)},${toPlotY(s.thetaDeg).toFixed(1)}`)
    .join(" ");

  const zeroY = toPlotY(0);
  const distX1 = toPlotX(2.0);
  const distX2 = toPlotX(2.35);

  const isOpenLoop = kp === 0 && ki === 0 && kd === 0 && !gravityComp;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Header presets & reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset(0, 0, 0, false, false)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              isOpenLoop
                ? "bg-[var(--brand-accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Zero Torque (Open-Loop)
          </button>
          <button
            type="button"
            onClick={() => applyPreset(22, 0, 3.2, false, false)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            PD (Sags)
          </button>
          <button
            type="button"
            onClick={() => applyPreset(28, 16, 4.4, false, injectDisturbance)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            Tuned PID
          </button>
          <button
            type="button"
            onClick={() => applyPreset(24, 0, 4.0, true, injectDisturbance)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            PD + Gravity Comp
          </button>
        </div>

        <button
          type="button"
          onClick={() => applyPreset(22, 0, 3.2, false, false)}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Visualizations */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-12">
            {/* Arm Pose SVG */}
            <div className="sm:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 p-2">
              <div className="flex items-center justify-between px-1 pb-1 text-[11px]">
                <span className="font-mono font-semibold text-[var(--ink-primary)]">
                  Settled Pose
                </span>
                <span className="font-mono text-[var(--ink-muted)]">
                  t = 4.0 s
                </span>
              </div>
              <svg
                viewBox="0 0 220 225"
                className="h-[195px] w-full select-none"
                role="img"
                aria-label={`Arm settled at ${sim.settledDeg.toFixed(1)} degrees versus ${THETA_TARGET_DEG} degree target`}
              >
                {/* Reference horizontal */}
                <line
                  x1={25}
                  y1={armPivotY}
                  x2={205}
                  y2={armPivotY}
                  stroke="var(--ink-muted)"
                  strokeDasharray="3 3"
                  opacity={0.35}
                />
                <line
                  x1={armPivotX}
                  y1={20}
                  x2={armPivotX}
                  y2={210}
                  stroke="var(--ink-muted)"
                  strokeDasharray="3 3"
                  opacity={0.25}
                />

                {/* Target ghost arm */}
                <line
                  x1={armPivotX}
                  y1={armPivotY}
                  x2={targetTipX}
                  y2={targetTipY}
                  stroke="var(--axis-y)"
                  strokeWidth={4}
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                  opacity={0.85}
                />
                <circle
                  cx={targetTipX}
                  cy={targetTipY}
                  r={7}
                  fill="none"
                  stroke="var(--axis-y)"
                  strokeWidth={1.8}
                  strokeDasharray="3 2"
                />
                <text
                  x={targetTipX + 8}
                  y={targetTipY - 6}
                  fontSize="10"
                  fill="var(--axis-y)"
                  className="font-mono"
                >
                  Target {THETA_TARGET_DEG}°
                </text>

                {/* Settled physical arm */}
                <line
                  x1={armPivotX}
                  y1={armPivotY}
                  x2={settledTipX}
                  y2={settledTipY}
                  stroke="var(--ink-primary)"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <circle
                  cx={settledTipX}
                  cy={settledTipY}
                  r={9}
                  fill="var(--brand-accent)"
                  stroke="var(--surface-card)"
                  strokeWidth={2}
                />

                {/* Gravity vector on tip */}
                <line
                  x1={settledTipX}
                  y1={settledTipY + 10}
                  x2={settledTipX}
                  y2={settledTipY + 32}
                  stroke="var(--axis-x)"
                  strokeWidth={2}
                />
                <polygon
                  points={`${settledTipX},${settledTipY + 36} ${settledTipX - 4},${settledTipY + 28} ${settledTipX + 4},${settledTipY + 28}`}
                  fill="var(--axis-x)"
                />
                <text
                  x={settledTipX + 6}
                  y={settledTipY + 32}
                  fontSize="9.5"
                  fill="var(--axis-x)"
                  className="font-mono"
                >
                  mg
                </text>

                {/* Shoulder pivot */}
                <circle
                  cx={armPivotX}
                  cy={armPivotY}
                  r={8}
                  fill="var(--surface-card)"
                  stroke="var(--ink-primary)"
                  strokeWidth={2.5}
                />

                {injectDisturbance && (
                  <g>
                    <rect
                      x={12}
                      y={196}
                      width={196}
                      height={22}
                      rx={4}
                      fill="var(--surface-subtle)"
                      stroke="var(--axis-x)"
                      strokeWidth={1}
                    />
                    <text
                      x={110}
                      y={211}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--axis-x)"
                      className="font-mono font-semibold"
                    >
                      Disturbance poke @ t = 2.0 s
                    </text>
                  </g>
                )}
              </svg>
            </div>

            {/* Step-Response Plot SVG */}
            <div className="sm:col-span-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 p-2">
              <div className="flex items-center justify-between px-1 pb-1 text-[11px]">
                <span className="font-mono font-semibold text-[var(--ink-primary)]">
                  Step Response θ(t)
                </span>
                <span className="font-mono text-[var(--ink-muted)]">
                  Start −60° → Target +25°
                </span>
              </div>
              <svg
                viewBox="0 0 375 205"
                className="h-[195px] w-full select-none"
                role="img"
                aria-label="Joint angle step response over 4 seconds"
              >
                {/* Disturbance window highlight */}
                {injectDisturbance && (
                  <rect
                    x={distX1}
                    y={plotTop}
                    width={distX2 - distX1}
                    height={plotBottom - plotTop}
                    fill="var(--axis-x)"
                    opacity={0.14}
                  />
                )}

                {/* Grid & Y labels */}
                {[-90, -45, 0, 25, 60].map((degVal) => {
                  const yPos = toPlotY(degVal);
                  const isTarget = degVal === THETA_TARGET_DEG;
                  return (
                    <g key={degVal}>
                      <line
                        x1={plotLeft}
                        y1={yPos}
                        x2={plotRight}
                        y2={yPos}
                        stroke={isTarget ? "var(--axis-y)" : "var(--ink-muted)"}
                        strokeDasharray={isTarget ? "5 4" : "2 3"}
                        strokeWidth={isTarget ? 1.5 : 1}
                        opacity={isTarget ? 0.85 : 0.25}
                      />
                      <text
                        x={plotLeft - 6}
                        y={yPos + 3}
                        textAnchor="end"
                        fontSize="9.5"
                        fill={isTarget ? "var(--axis-y)" : "var(--ink-muted)"}
                        className="font-mono"
                      >
                        {degVal}°
                      </text>
                    </g>
                  );
                })}

                {/* 0 deg axis emphasis */}
                <line
                  x1={plotLeft}
                  y1={zeroY}
                  x2={plotRight}
                  y2={zeroY}
                  stroke="var(--ink-muted)"
                  opacity={0.35}
                />

                {/* Plot frame */}
                <rect
                  x={plotLeft}
                  y={plotTop}
                  width={plotRight - plotLeft}
                  height={plotBottom - plotTop}
                  fill="none"
                  stroke="var(--border-subtle)"
                />

                {/* Time ticks */}
                {[0, 1, 2, 3, 4].map((sec) => {
                  const xPos = toPlotX(sec);
                  return (
                    <text
                      key={sec}
                      x={xPos}
                      y={plotBottom + 14}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--ink-muted)"
                      className="font-mono"
                    >
                      {sec}s
                    </text>
                  );
                })}

                {/* Angle trace */}
                <polyline
                  fill="none"
                  stroke="var(--brand-accent)"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  points={tracePoints}
                />

                {injectDisturbance && (
                  <text
                    x={(distX1 + distX2) / 2}
                    y={plotTop + 12}
                    textAnchor="middle"
                    fontSize="9"
                    fill="var(--axis-x)"
                    className="font-mono font-semibold"
                  >
                    Poke!
                  </text>
                )}
              </svg>
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-3 py-2">
              <div className="text-[11px] text-[var(--ink-muted)]">Steady-state error</div>
              <div className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {sim.steadyErrorDeg >= 0 ? "+" : ""}
                {sim.steadyErrorDeg.toFixed(1)}°
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-3 py-2">
              <div className="text-[11px] text-[var(--ink-muted)]">Overshoot</div>
              <div className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {sim.overshootPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-3 py-2">
              <div className="text-[11px] text-[var(--ink-muted)]">Peak motor torque</div>
              <div className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {sim.peakTorque.toFixed(1)} N·m
              </div>
            </div>
          </div>
        </div>

        {/* Sliders & Toggles */}
        <div className="p-4 lg:col-span-5 space-y-3.5">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor="pid-kp" className="font-medium text-[var(--ink-primary)]">
                  Proportional Kp (spring stiffness)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">{kp.toFixed(1)}</span>
              </div>
              <input
                id="pid-kp"
                type="range"
                min={0}
                max={60}
                step={1}
                value={kp}
                onChange={(e) => setKp(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor="pid-kd" className="font-medium text-[var(--ink-primary)]">
                  Derivative Kd (damping)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">{kd.toFixed(1)}</span>
              </div>
              <input
                id="pid-kd"
                type="range"
                min={0}
                max={12}
                step={0.2}
                value={kd}
                onChange={(e) => setKd(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor="pid-ki" className="font-medium text-[var(--ink-primary)]">
                  Integral Ki (steady-state fix)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">{ki.toFixed(1)}</span>
              </div>
              <input
                id="pid-ki"
                type="range"
                min={0}
                max={30}
                step={0.5}
                value={ki}
                onChange={(e) => setKi(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setGravityComp((prev) => !prev)}
              aria-pressed={gravityComp}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                gravityComp
                  ? "border-[var(--axis-y)] bg-emerald-500/10 text-[var(--ink-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)]"
              }`}
            >
              <span>Gravity compensation feedforward</span>
              <span className="font-mono font-semibold">
                {gravityComp ? "ON" : "OFF"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setInjectDisturbance((prev) => !prev)}
              aria-pressed={injectDisturbance}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                injectDisturbance
                  ? "border-[var(--axis-x)] bg-red-500/10 text-[var(--ink-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)]"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[var(--axis-x)]" aria-hidden="true" />
                Inject disturbance poke (t = 2.0 s)
              </span>
              <span className="font-mono font-semibold">
                {injectDisturbance ? "ACTIVE" : "OFF"}
              </span>
            </button>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] px-3 py-2 font-mono text-[11px] text-[var(--ink-secondary)]">
            I·θ̈ = τ_pid + τ_ff − m·g·L·cos(θ) − b·θ̇ + τ_dist
          </div>
        </div>
      </div>
    </div>
  );
}
