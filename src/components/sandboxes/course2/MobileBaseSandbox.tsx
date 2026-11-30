"use client";

import { useId, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

type BaseType = "diff-drive" | "ackermann" | "omniwheel";

const DEG = Math.PI / 180;
const TRACK_WIDTH = 0.56;
const WHEELBASE = 0.72;

export function MobileBaseSandbox() {
  const uid = useId();
  const [baseType, setBaseType] = useState<BaseType>("diff-drive");

  // Diff-drive sliders
  const [vLeft, setVLeft] = useState(0.45);
  const [vRight, setVRight] = useState(0.85);

  // Ackermann sliders
  const [ackSpeed, setAckSpeed] = useState(0.75);
  const [steerDeg, setSteerDeg] = useState(22);

  // Omniwheel sliders
  const [omniVx, setOmniVx] = useState(0.55);
  const [omniVy, setOmniVy] = useState(0.42);
  const [omniOmega, setOmniOmega] = useState(0.35);

  const sim = useMemo(() => {
    let vxBody = 0;
    let vyBody = 0;
    let omega = 0;

    if (baseType === "diff-drive") {
      vxBody = 0.5 * (vLeft + vRight);
      vyBody = 0;
      omega = (vRight - vLeft) / TRACK_WIDTH;
    } else if (baseType === "ackermann") {
      vxBody = ackSpeed;
      vyBody = 0;
      omega = (ackSpeed / WHEELBASE) * Math.tan(steerDeg * DEG);
    } else {
      vxBody = omniVx;
      vyBody = omniVy;
      omega = omniOmega;
    }

    // Integrate 3.0-second rollout starting at origin (0, 0, 0)
    const dt = 0.05;
    const steps = 60;
    let x = 0;
    let y = 0;
    let th = 0;
    const pts: Array<{ x: number; y: number; th: number }> = [{ x, y, th }];

    for (let i = 0; i < steps; i++) {
      const c = Math.cos(th);
      const s = Math.sin(th);
      const wxDot = c * vxBody - s * vyBody;
      const wyDot = s * vxBody + c * vyBody;
      x += wxDot * dt;
      y += wyDot * dt;
      th += omega * dt;
      pts.push({ x, y, th });
    }

    // Instantaneous Center of Curvature (ICC) in body frame at t=0:
    // v_body + omega x r_body = 0 -> (-vy/omega, vx/omega)
    const hasIcc = Math.abs(omega) > 0.03;
    const iccBody = hasIcc
      ? { x: -vyBody / omega, y: vxBody / omega }
      : null;

    return { vxBody, vyBody, omega, pts, hasIcc, iccBody };
  }, [baseType, vLeft, vRight, ackSpeed, steerDeg, omniVx, omniVy, omniOmega]);

  const scale = 64;
  const cx = 145;
  const cy = 185;
  const toSvg = (p: { x: number; y: number }) => ({
    x: Math.round((cx + p.x * scale) * 100) / 100,
    y: Math.round((cy - p.y * scale) * 100) / 100,
  });

  const pathD = useMemo(() => {
    return sim.pts
      .map((p, idx) => {
        const s = toSvg(p);
        return `${idx === 0 ? "M" : "L"} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
      })
      .join(" ");
  }, [sim.pts]);

  const finalPose = sim.pts[sim.pts.length - 1];
  const finalSvg = toSvg(finalPose);
  const iccSvg = sim.iccBody ? toSvg(sim.iccBody) : null;

  const iccVisible =
    iccSvg !== null &&
    iccSvg.x >= 10 &&
    iccSvg.x <= 410 &&
    iccSvg.y >= 10 &&
    iccSvg.y <= 290;

  const reset = () => {
    setVLeft(0.45);
    setVRight(0.85);
    setAckSpeed(0.75);
    setSteerDeg(22);
    setOmniVx(0.55);
    setOmniVy(0.42);
    setOmniOmega(0.35);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Mobile base drive kinematics"
          className="inline-flex flex-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
        >
          {(
            [
              { id: "diff-drive", label: "Tank / Roomba (Diff-Drive)" },
              { id: "ackermann", label: "Car Steering (Ackermann)" },
              { id: "omniwheel", label: "4-Way Skate (Omniwheel)" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setBaseType(item.id)}
              aria-pressed={baseType === item.id}
              className={`rounded-md px-3 py-1 font-medium transition-colors ${
                baseType === item.id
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

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Arena SVG */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <svg
            viewBox="0 0 420 300"
            className="h-[275px] w-full select-none"
            role="img"
            aria-label="Top-down mobile base arena showing chassis, wheel angles, turn pivot point (ICC), and 3-second rollout path"
          >
            <defs>
              <marker
                id="vel-arrow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--brand-accent)" />
              </marker>
            </defs>

            {/* Reference Grid */}
            {[-2, -1, 0, 1, 2, 3, 4].map((gx) => (
              <line
                key={`gx-${gx}`}
                x1={cx + gx * scale}
                y1={0}
                x2={cx + gx * scale}
                y2={300}
                stroke="currentColor"
                strokeWidth={gx === 0 ? 1 : 0.6}
                opacity={gx === 0 ? 0.25 : 0.1}
              />
            ))}
            {[-2, -1, 0, 1, 2].map((gy) => (
              <line
                key={`gy-${gy}`}
                x1={0}
                y1={cy - gy * scale}
                x2={420}
                y2={cy - gy * scale}
                stroke="currentColor"
                strokeWidth={gy === 0 ? 1 : 0.6}
                opacity={gy === 0 ? 0.25 : 0.1}
              />
            ))}

            {/* Allowed Instantaneous Velocity Cone / Rosette */}
            <g transform={`translate(${cx}, ${cy})`}>
              {baseType === "omniwheel" ? (
                <g opacity={0.45}>
                  <circle
                    cx={0}
                    cy={0}
                    r={40}
                    fill="var(--axis-y)"
                    fillOpacity={0.12}
                    stroke="var(--axis-y)"
                    strokeWidth={1.2}
                    strokeDasharray="3 3"
                  />
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((ang) => {
                    const rad = ang * DEG;
                    return (
                      <line
                        key={ang}
                        x1={0}
                        y1={0}
                        x2={36 * Math.cos(rad)}
                        y2={-36 * Math.sin(rad)}
                        stroke="var(--axis-y)"
                        strokeWidth={1.3}
                      />
                    );
                  })}
                </g>
              ) : baseType === "diff-drive" ? (
                <g opacity={0.45}>
                  <line x1={-36} y1={0} x2={42} y2={0} stroke="var(--axis-y)" strokeWidth={2} />
                  <path
                    d="M 18 -24 A 28 28 0 0 1 18 24"
                    fill="none"
                    stroke="var(--axis-y)"
                    strokeWidth={1.4}
                    strokeDasharray="3 2"
                  />
                </g>
              ) : (
                <path
                  d="M 0 0 L 42 -28 A 50 50 0 0 1 42 28 Z"
                  fill="var(--axis-y)"
                  fillOpacity={0.14}
                  stroke="var(--axis-y)"
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
              )}
            </g>

            {/* 3-Second Rollout Path */}
            <path
              d={pathD}
              fill="none"
              stroke="var(--brand-accent)"
              strokeWidth={2.5}
              strokeDasharray="5 3"
            />
            {/* Ghost chassis at t = 3.0s */}
            <g
              transform={`translate(${finalSvg.x}, ${finalSvg.y}) rotate(${((-finalPose.th * 180) / Math.PI).toFixed(2)})`}
              opacity={0.45}
            >
              <rect
                x={-18}
                y={-13}
                width={36}
                height={26}
                rx={4}
                fill="none"
                stroke="var(--brand-accent)"
                strokeWidth={1.6}
                strokeDasharray="3 2"
              />
            </g>

            {/* Turn Pivot Point (ICC) Marker & Radius Line */}
            {iccSvg && (
              <g>
                <line
                  x1={cx}
                  y1={cy}
                  x2={iccSvg.x}
                  y2={iccSvg.y}
                  stroke="var(--axis-y)"
                  strokeWidth={1.4}
                  strokeDasharray="4 3"
                  opacity={0.8}
                />
                {iccVisible && (
                  <g transform={`translate(${iccSvg.x}, ${iccSvg.y})`}>
                    <circle cx={0} cy={0} r={5.5} fill="var(--axis-y)" />
                    <circle cx={0} cy={0} r={9} fill="none" stroke="var(--axis-y)" strokeWidth={1.4} opacity={0.55} />
                    <text x={11} y={4} fontSize={9.5} fill="var(--axis-y)" className="font-mono font-semibold">
                      Turn Pivot Point (ICC)
                    </text>
                  </g>
                )}
              </g>
            )}

            {/* Robot Chassis at t = 0 */}
            <g transform={`translate(${cx}, ${cy})`}>
              <rect
                x={-22}
                y={-16}
                width={44}
                height={32}
                rx={5}
                fill="var(--surface-card)"
                stroke="var(--ink-primary)"
                strokeWidth={2}
              />
              {/* Heading triangle */}
              <polygon points="10,-5 19,0 10,5" fill="var(--brand-accent)" />

              {/* Wheels */}
              {baseType === "diff-drive" && (
                <g>
                  <rect x={-10} y={-21} width={18} height={5} rx={1.5} fill="var(--ink-primary)" />
                  <rect x={-10} y={16} width={18} height={5} rx={1.5} fill="var(--ink-primary)" />
                  <circle cx={-16} cy={0} r={3} fill="var(--ink-muted)" />
                </g>
              )}

              {baseType === "ackermann" && (
                <g>
                  {/* Rear drive wheels */}
                  <rect x={-18} y={-21} width={13} height={5} rx={1.5} fill="var(--ink-primary)" />
                  <rect x={-18} y={16} width={13} height={5} rx={1.5} fill="var(--ink-primary)" />
                  {/* Steerable front wheels */}
                  <g transform={`translate(13, -18.5) rotate(${-steerDeg})`}>
                    <rect x={-6.5} y={-2.5} width={13} height={5} rx={1.5} fill="var(--brand-accent)" />
                  </g>
                  <g transform={`translate(13, 18.5) rotate(${-steerDeg})`}>
                    <rect x={-6.5} y={-2.5} width={13} height={5} rx={1.5} fill="var(--brand-accent)" />
                  </g>
                </g>
              )}

              {baseType === "omniwheel" && (
                <g>
                  {[
                    { x: 13, y: -18, rot: 45 },
                    { x: 13, y: 18, rot: -45 },
                    { x: -13, y: -18, rot: -45 },
                    { x: -13, y: 18, rot: 45 },
                  ].map((w, idx) => (
                    <g key={idx} transform={`translate(${w.x}, ${w.y})`}>
                      <rect x={-6} y={-3} width={12} height={6} rx={1.5} fill="var(--ink-primary)" />
                      <line x1={-3} y1={-3} x2={3} y2={3} stroke="var(--axis-y)" strokeWidth={1.2} transform={`rotate(${w.rot})`} />
                    </g>
                  ))}
                </g>
              )}

              {/* Instantaneous Velocity Arrow */}
              {(Math.abs(sim.vxBody) > 0.04 || Math.abs(sim.vyBody) > 0.04) && (
                <line
                  x1={0}
                  y1={0}
                  x2={sim.vxBody * 42}
                  y2={-sim.vyBody * 42}
                  stroke="var(--brand-accent)"
                  strokeWidth={2.2}
                  markerEnd="url(#vel-arrow)"
                />
              )}
            </g>

            {/* Legend */}
            <text x={14} y={286} fontSize={9.5} fill="var(--ink-muted)" className="font-mono">
              Dashed blue: 3.0 s path · Green dot: Turn Pivot Point (ICC)
            </text>
          </svg>
        </div>

        {/* Sliders + Readout */}
        <div className="flex flex-col justify-between gap-3 p-4 lg:col-span-5">
          {baseType === "diff-drive" && (
            <div className="grid gap-3">
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-vleft`}>
                    Left Wheel Speed (<span className="font-mono">v_L</span>)
                  </label>
                  <span className="font-mono text-[var(--brand-accent)]">
                    {vLeft.toFixed(2)} m/s
                  </span>
                </div>
                <input
                  id={`${uid}-vleft`}
                  type="range"
                  min={-1.0}
                  max={1.0}
                  step={0.05}
                  value={vLeft}
                  onChange={(e) => setVLeft(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-vright`}>
                    Right Wheel Speed (<span className="font-mono">v_R</span>)
                  </label>
                  <span className="font-mono text-[var(--brand-accent)]">
                    {vRight.toFixed(2)} m/s
                  </span>
                </div>
                <input
                  id={`${uid}-vright`}
                  type="range"
                  min={-1.0}
                  max={1.0}
                  step={0.05}
                  value={vRight}
                  onChange={(e) => setVRight(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          )}

          {baseType === "ackermann" && (
            <div className="grid gap-3">
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-ackspeed`}>
                    Drive Speed (<span className="font-mono">v</span>)
                  </label>
                  <span className="font-mono text-[var(--brand-accent)]">
                    {ackSpeed.toFixed(2)} m/s
                  </span>
                </div>
                <input
                  id={`${uid}-ackspeed`}
                  type="range"
                  min={-1.0}
                  max={1.0}
                  step={0.05}
                  value={ackSpeed}
                  onChange={(e) => setAckSpeed(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-steer`}>
                    Steer Angle (<span className="font-mono">δ</span>)
                  </label>
                  <span className="font-mono text-[var(--brand-accent)]">{steerDeg}°</span>
                </div>
                <input
                  id={`${uid}-steer`}
                  type="range"
                  min={-38}
                  max={38}
                  step={1}
                  value={steerDeg}
                  onChange={(e) => setSteerDeg(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          )}

          {baseType === "omniwheel" && (
            <div className="grid gap-2.5">
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-omnivx`}>
                    Forward Speed (<span className="font-mono">vₓ</span>)
                  </label>
                  <span className="font-mono text-[var(--brand-accent)]">
                    {omniVx.toFixed(2)} m/s
                  </span>
                </div>
                <input
                  id={`${uid}-omnivx`}
                  type="range"
                  min={-1.0}
                  max={1.0}
                  step={0.05}
                  value={omniVx}
                  onChange={(e) => setOmniVx(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-omnivy`}>
                    Sideways Speed (<span className="font-mono">vᵧ</span>)
                  </label>
                  <span className="font-mono text-[var(--axis-y)]">
                    {omniVy.toFixed(2)} m/s
                  </span>
                </div>
                <input
                  id={`${uid}-omnivy`}
                  type="range"
                  min={-1.0}
                  max={1.0}
                  step={0.05}
                  value={omniVy}
                  onChange={(e) => setOmniVy(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-omniomega`}>
                    Turn Rate (<span className="font-mono">ω</span>)
                  </label>
                  <span className="font-mono text-[var(--ink-secondary)]">
                    {omniOmega.toFixed(2)} rad/s
                  </span>
                </div>
                <input
                  id={`${uid}-omniomega`}
                  type="range"
                  min={-1.5}
                  max={1.5}
                  step={0.05}
                  value={omniOmega}
                  onChange={(e) => setOmniOmega(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Kinematics Readout */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-xs space-y-1.5">
            <div className="flex flex-wrap justify-between gap-1">
              <span className="font-sans text-[var(--ink-muted)]">Sideways Motion</span>
              <span className="font-sans font-semibold text-[var(--ink-primary)]">
                {baseType === "omniwheel"
                  ? "Can Slide Sideways (Holonomic)"
                  : "No Sideways Slide (Nonholonomic)"}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-1">
              <span className="font-sans text-[var(--ink-muted)]">
                Robot Speeds (Forward vₓ, Sideways vᵧ, Spin ω)
              </span>
              <span className="text-[var(--brand-accent)]">
                ({sim.vxBody.toFixed(2)}, {sim.vyBody.toFixed(2)}, {sim.omega.toFixed(2)})
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-1">
              <span className="font-sans text-[var(--ink-muted)]">Turn Pivot Point (ICC)</span>
              <span className="text-[var(--axis-y)]">
                {sim.iccBody
                  ? `(${sim.iccBody.x.toFixed(2)}, ${sim.iccBody.y.toFixed(2)}) m`
                  : "∞ (straight line)"}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-1">
              <span className="font-sans text-[var(--ink-muted)]">Pose After 3.0 s</span>
              <span className="text-[var(--ink-secondary)]">
                ({finalPose.x.toFixed(2)}, {finalPose.y.toFixed(2)}) m
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {baseType === "diff-drive"
              ? "A Tank / Roomba has No Sideways Slide (vᵧ = 0), yet opposite wheel speeds spin it on the spot with Turn Pivot Point (ICC) right at (0, 0)."
              : baseType === "ackermann"
                ? "Car Steering ties Turn Rate (ω) directly to forward speed and Steer Angle (δ) — a car cannot spin in place when parked (v = 0)."
                : "4-Way Omniwheels Can Slide Sideways (Holonomic), commanding Forward vₓ, Sideways vᵧ, and Spin ω independently."}
          </p>
        </div>
      </div>
    </div>
  );
}
