"use client";

import { useId, useMemo, useState } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

const L1 = 0.95;
const L2 = 0.78;
const DEG = Math.PI / 180;

export function ManipulabilitySandbox() {
  const uid = useId();
  const [theta1, setTheta1] = useState(30);
  const [theta2, setTheta2] = useState(65);
  const [forceX, setForceX] = useState(14);
  const [forceY, setForceY] = useState(-10);

  const kin = useMemo(() => {
    const r1 = theta1 * DEG;
    const r12 = (theta1 + theta2) * DEG;

    const elbow = { x: L1 * Math.cos(r1), y: L1 * Math.sin(r1) };
    const tip = {
      x: elbow.x + L2 * Math.cos(r12),
      y: elbow.y + L2 * Math.sin(r12),
    };

    // 2x2 planar Jacobian J(q)
    const j11 = -L1 * Math.sin(r1) - L2 * Math.sin(r12);
    const j12 = -L2 * Math.sin(r12);
    const j21 = L1 * Math.cos(r1) + L2 * Math.cos(r12);
    const j22 = L2 * Math.cos(r12);

    // M = J * J^T = [[a, b], [b, c]]
    const a = j11 * j11 + j12 * j12;
    const b = j11 * j21 + j12 * j22;
    const c = j21 * j21 + j22 * j22;

    const trace = a + c;
    const disc = Math.hypot(a - c, 2 * b);
    const lam1 = Math.max(0, 0.5 * (trace + disc));
    const lam2 = Math.max(0, 0.5 * (trace - disc));

    const sigmaMax = Math.sqrt(lam1);
    const sigmaMin = Math.sqrt(lam2);
    const ratio = sigmaMax > 1e-6 ? sigmaMin / sigmaMax : 0;
    const nearSingularity = ratio < 0.2;
    const cond = sigmaMin > 1e-4 ? sigmaMax / sigmaMin : Infinity;

    // Principal eigenvector angle in math coords (counterclockwise from +X)
    const ellipseAngleRad = 0.5 * Math.atan2(2 * b, a - c);

    // Joint holding torques: tau = J^T * F
    const tau1 = j11 * forceX + j21 * forceY;
    const tau2 = j12 * forceX + j22 * forceY;

    return {
      elbow,
      tip,
      J: [
        [j11, j12],
        [j21, j22],
      ],
      sigmaMax,
      sigmaMin,
      ratio,
      cond,
      nearSingularity,
      ellipseAngleDeg: (ellipseAngleRad * 180) / Math.PI,
      tau1,
      tau2,
    };
  }, [theta1, theta2, forceX, forceY]);

  const scale = 88;
  const cx = 205;
  const cy = 175;
  const toSvg = (p: { x: number; y: number }) => ({
    x: cx + p.x * scale,
    y: cy - p.y * scale,
  });

  const elbowSvg = toSvg(kin.elbow);
  const tipSvg = toSvg(kin.tip);

  // Scale ellipse radii cleanly so it fits nicely in SVG coordinates
  const ellipseScale = 36;
  const rx = Math.max(2, kin.sigmaMax * ellipseScale);
  const ry = Math.max(1.5, kin.sigmaMin * ellipseScale);

  // Force vector arrow visualization
  const forceScale = 2.0;
  const forceTipSvg = {
    x: tipSvg.x + forceX * forceScale,
    y: tipSvg.y - forceY * forceScale,
  };

  const reset = () => {
    setTheta1(30);
    setTheta2(65);
    setForceX(14);
    setForceY(-10);
  };

  const maxTorqueBar = 55;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {kin.nearSingularity ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Near Singularity — Arm Nearly Straight, Outward Speed Collapses! (σ_min/σ_max ={" "}
              {kin.ratio.toFixed(2)})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
              Well-Conditioned — Balanced Speed Oval (Roundness σ_min/σ_max ={" "}
              {kin.ratio.toFixed(2)})
            </span>
          )}
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            Stretch Ratio (κ) = {Number.isFinite(kin.cond) ? kin.cond.toFixed(2) : "∞"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTheta1(20);
              setTheta2(4);
            }}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            Jump to Singularity
          </button>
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

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* SVG Arm & Manipulability Ellipse */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between gap-2">
          <svg
            viewBox="0 0 420 320"
            className="h-[285px] w-full select-none"
            role="img"
            aria-label="2-link planar robot arm showing green speed oval (velocity manipulability ellipse) and red applied tip force vector"
          >
            <defs>
              <marker
                id="force-arrow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--axis-x)" />
              </marker>
            </defs>

            {/* Outer workspace circle */}
            <circle
              cx={cx}
              cy={cy}
              r={(L1 + L2) * scale}
              fill="none"
              stroke="var(--border-subtle)"
              strokeDasharray="5 4"
              strokeWidth={1.2}
            />
            {/* Inner workspace circle */}
            <circle
              cx={cx}
              cy={cy}
              r={Math.abs(L1 - L2) * scale}
              fill="none"
              stroke="var(--border-subtle)"
              strokeDasharray="3 3"
              strokeWidth={1}
            />

            {/* Coordinate axes */}
            <line x1={cx} y1={cy} x2={cx + 38} y2={cy} stroke="var(--axis-x)" strokeWidth={1.6} opacity={0.65} />
            <line x1={cx} y1={cy} x2={cx} y2={cy - 38} stroke="var(--axis-y)" strokeWidth={1.6} opacity={0.65} />

            {/* Velocity Manipulability Ellipse centered at tip */}
            <g
              transform={`translate(${tipSvg.x}, ${tipSvg.y}) rotate(${-kin.ellipseAngleDeg})`}
            >
              <ellipse
                cx={0}
                cy={0}
                rx={rx}
                ry={ry}
                fill={kin.nearSingularity ? "#f59e0b" : "var(--axis-y)"}
                fillOpacity={0.18}
                stroke={kin.nearSingularity ? "#d97706" : "var(--axis-y)"}
                strokeWidth={2}
              />
              {/* Principal axis crosshairs */}
              <line x1={-rx} y1={0} x2={rx} y2={0} stroke="var(--axis-y)" strokeWidth={1} strokeDasharray="3 2" opacity={0.65} />
              <line x1={0} y1={-ry} x2={0} y2={ry} stroke="var(--axis-y)" strokeWidth={1} strokeDasharray="3 2" opacity={0.65} />
            </g>

            {/* Arm links */}
            <line
              x1={cx}
              y1={cy}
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
              strokeWidth={6.5}
              strokeLinecap="round"
            />

            {/* External Force Vector F */}
            {(Math.abs(forceX) > 0.5 || Math.abs(forceY) > 0.5) && (
              <line
                x1={tipSvg.x}
                y1={tipSvg.y}
                x2={forceTipSvg.x}
                y2={forceTipSvg.y}
                stroke="var(--axis-x)"
                strokeWidth={2.4}
                markerEnd="url(#force-arrow)"
              />
            )}

            {/* Joints */}
            <circle cx={cx} cy={cy} r={6} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.5} />
            <circle cx={elbowSvg.x} cy={elbowSvg.y} r={5} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.2} />
            <circle cx={tipSvg.x} cy={tipSvg.y} r={4.5} fill="var(--brand-accent)" />

            {/* Legend */}
            <g transform="translate(12, 16)" fontSize={9.5} className="font-mono">
              <circle cx={5} cy={0} r={4} fill="var(--axis-y)" fillOpacity={0.35} stroke="var(--axis-y)" strokeWidth={1.4} />
              <text x={14} y={3} fill="var(--ink-secondary)">
                Green oval = how fast the hand can move in each direction
              </text>
              <line x1={1} y1={16} x2={11} y2={16} stroke="var(--axis-x)" strokeWidth={2} />
              <text x={14} y={19} fill="var(--ink-secondary)">
                Red arrow = external push force F = ({forceX}, {forceY}) N
              </text>
            </g>
          </svg>

          <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/95 px-3 py-2 text-xs text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink-primary)]">What to try:</strong> Click{" "}
            <strong className="text-[var(--ink-primary)]">Jump to Singularity</strong> to flatten the speed oval and watch required joint speeds spike!
          </p>
        </div>

        {/* Controls, Jacobian & Torque Bars */}
        <div className="flex flex-col justify-between gap-3 p-4 lg:col-span-5">
          <div className="grid gap-2.5">
            <div className="text-xs">
              <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                <label htmlFor={`${uid}-theta1`}>
                  Shoulder Angle (<span className="font-mono">θ₁</span>)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">{theta1}°</span>
              </div>
              <input
                id={`${uid}-theta1`}
                type="range"
                min={-140}
                max={140}
                step={1}
                value={theta1}
                onChange={(e) => setTheta1(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="text-xs">
              <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                <label htmlFor={`${uid}-theta2`}>
                  Elbow Angle (<span className="font-mono">θ₂</span>)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">{theta2}°</span>
              </div>
              <input
                id={`${uid}-theta2`}
                type="range"
                min={-170}
                max={170}
                step={1}
                value={theta2}
                onChange={(e) => setTheta2(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-fx`}>
                    Push Force X (<span className="font-mono">Fₓ</span>)
                  </label>
                  <span className="font-mono text-[var(--axis-x)]">{forceX} N</span>
                </div>
                <input
                  id={`${uid}-fx`}
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={forceX}
                  onChange={(e) => setForceX(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div className="text-xs">
                <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                  <label htmlFor={`${uid}-fy`}>
                    Push Force Y (<span className="font-mono">Fᵧ</span>)
                  </label>
                  <span className="font-mono text-[var(--axis-x)]">{forceY} N</span>
                </div>
                <input
                  id={`${uid}-fy`}
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={forceY}
                  onChange={(e) => setForceY(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Live Jacobian & Singular Values */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-xs space-y-1.5">
            <div className="flex flex-wrap justify-between gap-1 text-[11px] text-[var(--ink-primary)]">
              <span className="font-semibold">Jacobian J(q) [m/rad]</span>
              <span className="text-[var(--ink-muted)]">
                σ_max={kin.sigmaMax.toFixed(2)} · σ_min={kin.sigmaMin.toFixed(2)}
              </span>
            </div>
            <p className="font-sans text-[11px] leading-snug text-[var(--ink-muted)]">
              2×2 table mapping [shoulder, elbow] speeds → [x, y] hand speed
            </p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-center text-[var(--ink-primary)]">
              <div className="rounded bg-[var(--surface-card)] px-2 py-1">
                <span className="block font-sans text-[9.5px] text-[var(--ink-muted)]">
                  Shoulder → vₓ
                </span>
                {kin.J[0][0].toFixed(3)}
              </div>
              <div className="rounded bg-[var(--surface-card)] px-2 py-1">
                <span className="block font-sans text-[9.5px] text-[var(--ink-muted)]">
                  Elbow → vₓ
                </span>
                {kin.J[0][1].toFixed(3)}
              </div>
              <div className="rounded bg-[var(--surface-card)] px-2 py-1">
                <span className="block font-sans text-[9.5px] text-[var(--ink-muted)]">
                  Shoulder → vᵧ
                </span>
                {kin.J[1][0].toFixed(3)}
              </div>
              <div className="rounded bg-[var(--surface-card)] px-2 py-1">
                <span className="block font-sans text-[9.5px] text-[var(--ink-muted)]">
                  Elbow → vᵧ
                </span>
                {kin.J[1][1].toFixed(3)}
              </div>
            </div>
          </div>

          {/* Joint Torque Bars: tau = J^T F */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--ink-primary)]">
                Holding Joint Torques (<span className="font-mono">τ = Jᵀ F</span>)
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">N·m</span>
            </div>
            <p className="text-[11px] leading-snug text-[var(--ink-muted)]">
              Motor torque needed at Shoulder (<span className="font-mono">τ₁</span>) &amp; Elbow (
              <span className="font-mono">τ₂</span>) to hold against red force{" "}
              <span className="font-mono">F</span>
            </p>
            {[
              { label: "Shoulder Torque (τ₁)", value: kin.tau1 },
              { label: "Elbow Torque (τ₂)", value: kin.tau2 },
            ].map((item) => {
              const pct = Math.min(100, (Math.abs(item.value) / maxTorqueBar) * 100);
              return (
                <div key={item.label} className="mb-1.5 last:mb-0">
                  <div className="mb-0.5 flex justify-between font-mono text-[11px]">
                    <span className="font-sans text-[var(--ink-secondary)]">{item.label}</span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {item.value >= 0 ? "+" : ""}
                      {item.value.toFixed(2)} N·m
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          item.value >= 0 ? "var(--brand-accent)" : "var(--axis-x)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
