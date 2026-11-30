"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

const LINK_LENGTH = 0.8; // meters
const MOTOR_MASS = 2.4; // kg (heavy actuator)
const BASELINE_RATIO = 0.05;

export function InertiaSwingSandbox() {
  const [motorRatio, setMotorRatio] = useState(0.75); // 0.05 L .. 0.95 L
  const [payloadMass, setPayloadMass] = useState(0.5); // kg
  const [targetAccel, setTargetAccel] = useState(8); // rad/s^2

  const stats = useMemo(() => {
    const r = motorRatio * LINK_LENGTH;
    const rBaseline = BASELINE_RATIO * LINK_LENGTH;

    const inertiaMotor = MOTOR_MASS * r * r;
    const inertiaPayload = payloadMass * LINK_LENGTH * LINK_LENGTH;
    const inertiaTotal = inertiaMotor + inertiaPayload;

    const inertiaBaseline =
      MOTOR_MASS * rBaseline * rBaseline + payloadMass * LINK_LENGTH * LINK_LENGTH;

    const torqueCurrent = inertiaTotal * targetAccel;
    const torqueBaseline = inertiaBaseline * targetAccel;
    const torqueMaxScale =
      (MOTOR_MASS * (0.95 * LINK_LENGTH) ** 2 + 4.0 * LINK_LENGTH ** 2) * 20;

    const totalMass = MOTOR_MASS + payloadMass;
    const comDist =
      totalMass > 0 ? (MOTOR_MASS * r + payloadMass * LINK_LENGTH) / totalMass : 0;

    const multiplier = inertiaBaseline > 0 ? inertiaTotal / inertiaBaseline : 1;

    return {
      r,
      inertiaMotor,
      inertiaPayload,
      inertiaTotal,
      inertiaBaseline,
      torqueCurrent,
      torqueBaseline,
      torqueMaxScale,
      comDist,
      multiplier,
    };
  }, [motorRatio, payloadMass, targetAccel]);

  // Arm diagram coordinates (tilted slightly upward at 22 deg for visual clarity)
  const round2 = (v: number) => Math.round(v * 100) / 100;
  const pivotX = 56;
  const pivotY = 148;
  const linkPix = 230;
  const angleRad = (22 * Math.PI) / 180;
  const tipX = round2(pivotX + linkPix * Math.cos(angleRad));
  const tipY = round2(pivotY - linkPix * Math.sin(angleRad));

  const motorX = round2(pivotX + motorRatio * linkPix * Math.cos(angleRad));
  const motorY = round2(pivotY - motorRatio * linkPix * Math.sin(angleRad));
  const comRatio = stats.comDist / LINK_LENGTH;
  const comX = round2(pivotX + comRatio * linkPix * Math.cos(angleRad));
  const comY = round2(pivotY - comRatio * linkPix * Math.sin(angleRad));
  const arcEndX = round2(pivotX + 210 * Math.cos((48 * Math.PI) / 180));
  const arcEndY = round2(pivotY - 210 * Math.sin((48 * Math.PI) / 180));

  const payloadRadius = round2(7 + payloadMass * 3.2);
  const comAnchor = comX < 115 ? "start" : comX > 245 ? "end" : "middle";
  const comLabelOffsetX = comAnchor === "start" ? -8 : comAnchor === "end" ? 8 : 0;

  // Bar widths for torque comparison
  const barMax = Math.max(stats.torqueCurrent * 1.15, 25);
  const currentBarPct = Math.min(100, (stats.torqueCurrent / barMax) * 100);
  const baselineBarPct = Math.min(100, (stats.torqueBaseline / barMax) * 100);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Header quick presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Motor placement presets"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setMotorRatio(0.05)}
            aria-pressed={motorRatio <= 0.1}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              motorRatio <= 0.1
                ? "bg-[var(--brand-accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Shoulder-Mounted (0.05 L)
          </button>
          <button
            type="button"
            onClick={() => setMotorRatio(0.5)}
            aria-pressed={Math.abs(motorRatio - 0.5) < 0.04}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              Math.abs(motorRatio - 0.5) < 0.04
                ? "bg-[var(--brand-accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Mid-Arm (0.50 L)
          </button>
          <button
            type="button"
            onClick={() => setMotorRatio(0.95)}
            aria-pressed={motorRatio >= 0.9}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              motorRatio >= 0.9
                ? "bg-[var(--brand-accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Wrist-Mounted (0.95 L)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setMotorRatio(0.75);
            setPayloadMass(0.5);
            setTargetAccel(8);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Real-world design takeaway banner */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <strong className="font-semibold text-[var(--ink-primary)]">
          Design Takeaway:
        </strong>{" "}
        Why robot dogs &amp; arms hide heavy motors in the shoulder/hip: rotational inertia scales with distance squared (<span className="font-mono">r²</span>), so sliding the motor from wrist (<span className="font-mono">0.95 L</span>) to shoulder (<span className="font-mono">0.05 L</span>) cuts required motor torque dramatically!
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Diagram + Torque Comparison */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col gap-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 p-2">
            <div className="flex flex-wrap items-center justify-between gap-1 px-1 pb-1 text-xs">
              <span className="font-mono font-semibold text-[var(--ink-primary)]">
                Arm Mass Distribution (L = {LINK_LENGTH.toFixed(2)} m)
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                Center of Mass (CoM) = {stats.comDist.toFixed(2)} m (
                {(comRatio * 100).toFixed(0)}% L)
              </span>
            </div>

            <svg
              viewBox="0 0 360 205"
              className="h-[190px] w-full select-none"
              role="img"
              aria-label={`Robot arm link with ${MOTOR_MASS} kg motor at ${(motorRatio * 100).toFixed(0)} percent of arm length, ${payloadMass.toFixed(1)} kg gripper payload, and Center of Mass at ${stats.comDist.toFixed(2)} meters`}
            >
              {/* Swing arc indicator */}
              <path
                d={`M ${pivotX + 210} ${pivotY} A 210 210 0 0 0 ${arcEndX} ${arcEndY}`}
                fill="none"
                stroke="var(--brand-accent)"
                strokeWidth={1.6}
                strokeDasharray="4 4"
                opacity={0.45}
              />

              {/* Radius dimension line from shoulder to motor */}
              <line
                x1={pivotX}
                y1={pivotY + 26}
                x2={motorX}
                y2={motorY + 26}
                stroke="var(--ink-muted)"
                strokeWidth={1.3}
                strokeDasharray="3 2"
              />
              <text
                x={(pivotX + motorX) / 2}
                y={(pivotY + motorY) / 2 + 40}
                textAnchor="middle"
                fontSize="10"
                fill="var(--ink-secondary)"
                className="font-mono"
              >
                r = {stats.r.toFixed(2)} m
              </text>

              {/* Rigid Link */}
              <line
                x1={pivotX}
                y1={pivotY}
                x2={tipX}
                y2={tipY}
                stroke="var(--ink-primary)"
                strokeWidth={9}
                strokeLinecap="round"
              />

              {/* Heavy Actuator Block */}
              <g transform={`translate(${motorX}, ${motorY}) rotate(${-22})`}>
                <rect
                  x={-18}
                  y={-14}
                  width={36}
                  height={28}
                  rx={5}
                  fill="var(--brand-accent)"
                  stroke="var(--surface-card)"
                  strokeWidth={2}
                />
                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#ffffff"
                  className="font-mono font-semibold"
                >
                  {MOTOR_MASS.toFixed(1)}kg
                </text>
              </g>

              {/* Tip Payload */}
              <circle
                cx={tipX}
                cy={tipY}
                r={payloadRadius}
                fill={payloadMass > 0 ? "var(--axis-x)" : "var(--surface-subtle)"}
                stroke="var(--surface-card)"
                strokeWidth={2}
              />
              <text
                x={tipX + payloadRadius + 6}
                y={tipY + 4}
                fontSize="10"
                fill="var(--ink-primary)"
                className="font-mono"
              >
                {payloadMass.toFixed(1)} kg tip
              </text>

              {/* Center of Mass marker */}
              <g transform={`translate(${comX}, ${comY})`}>
                <circle
                  r={5.5}
                  fill="var(--axis-y)"
                  stroke="var(--surface-card)"
                  strokeWidth={1.5}
                />
                <text
                  x={comLabelOffsetX}
                  y={-18}
                  textAnchor={comAnchor}
                  fontSize="9"
                  fill="var(--axis-y)"
                  className="font-mono font-semibold"
                >
                  Center of Mass (CoM)
                </text>
              </g>

              {/* Shoulder Pivot */}
              <circle
                cx={pivotX}
                cy={pivotY}
                r={9}
                fill="var(--surface-card)"
                stroke="var(--ink-primary)"
                strokeWidth={2.8}
              />
              <text
                x={pivotX}
                y={pivotY + 24}
                textAnchor="middle"
                fontSize="10"
                fill="var(--ink-muted)"
                className="font-mono"
              >
                Shoulder
              </text>
            </svg>
          </div>

          {/* Required Shoulder Torque Comparison Bar */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink-primary)]">
                Required Peak Shoulder Torque (τ = I · α)
              </span>
              <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--brand-accent)]">
                {stats.multiplier.toFixed(1)}× shoulder baseline
              </span>
            </div>

            <div className="space-y-2">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">
                    Current motor placement (r = {motorRatio.toFixed(2)} L)
                  </span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {stats.torqueCurrent.toFixed(2)} N·m
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--axis-x)] transition-all duration-150"
                    style={{ width: `${currentBarPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">
                    Shoulder-mounted baseline (r = 0.05 L)
                  </span>
                  <span className="font-mono font-semibold text-[var(--axis-y)]">
                    {stats.torqueBaseline.toFixed(2)} N·m
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--axis-y)] transition-all duration-150"
                    style={{ width: `${baselineBarPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sliders & Formula Readout */}
        <div className="p-4 lg:col-span-5 space-y-3.5">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="motor-placement"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Motor Placement Along Arm
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {motorRatio.toFixed(2)} L ({stats.r.toFixed(2)} m)
                </span>
              </div>
              <input
                id="motor-placement"
                type="range"
                min={0.05}
                max={0.95}
                step={0.01}
                value={motorRatio}
                onChange={(e) => setMotorRatio(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="payload-mass"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Gripper Payload Mass (m_p)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {payloadMass.toFixed(1)} kg
                </span>
              </div>
              <input
                id="payload-mass"
                type="range"
                min={0}
                max={4}
                step={0.1}
                value={payloadMass}
                onChange={(e) => setPayloadMass(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="target-accel"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Target Swing Acceleration (α)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {targetAccel} rad/s²
                </span>
              </div>
              <input
                id="target-accel"
                type="range"
                min={1}
                max={20}
                step={1}
                value={targetAccel}
                onChange={(e) => setTargetAccel(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 space-y-2 text-xs">
            <div className="font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
              Rotational Inertia Breakdown (I)
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-secondary)]">
                Motor Inertia (m_m · r²)
              </span>
              <span className="font-mono text-[var(--ink-primary)]">
                {stats.inertiaMotor.toFixed(3)} kg·m²
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-secondary)]">
                Payload Inertia (m_p · L²)
              </span>
              <span className="font-mono text-[var(--ink-primary)]">
                {stats.inertiaPayload.toFixed(3)} kg·m²
              </span>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-1.5 font-semibold">
              <span className="text-[var(--ink-primary)]">
                Total Inertia (I = m_m r² + m_p L²)
              </span>
              <span className="font-mono text-[var(--brand-accent)]">
                {stats.inertiaTotal.toFixed(3)} kg·m²
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] px-3 py-2 font-mono text-[11px] text-[var(--ink-secondary)]">
            I = {MOTOR_MASS}·({stats.r.toFixed(2)})² + {payloadMass.toFixed(1)}·({LINK_LENGTH})² = {stats.inertiaTotal.toFixed(3)} kg·m²
          </div>
        </div>
      </div>
    </div>
  );
}
