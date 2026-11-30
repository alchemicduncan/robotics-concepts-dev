"use client";

import { useMemo, useState } from "react";

type PolicyKind = "nominal" | "dr";

function simulateSimToReal(
  friction: number,
  mass: number,
  latencyMs: number,
  policy: PolicyKind
) {
  const T = 2.4;
  const dt = 0.002; // 2 ms step so latency sliders (0..60 ms) map cleanly to steps
  const totalSteps = Math.round(T / dt);
  const delaySteps = Math.round(latencyMs / 2);

  const refAt = (t: number) => {
    const s = Math.min(1, Math.max(0, t / T));
    // Smooth minimum-jerk progress in X and arch in Z
    const sSmooth = 10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5;
    const x = 1.2 * sSmooth;
    const z = 0.36 * Math.sin(Math.PI * s);
    return { x, z };
  };

  let x = 0;
  let z = 0;
  let vx = 0;
  let vz = 0;
  let estMassOffset = 0;

  const xHist: number[] = [];
  const zHist: number[] = [];
  const vxHist: number[] = [];
  const vzHist: number[] = [];

  const sampledRef: { x: number; z: number }[] = [];
  const sampledExec: { x: number; z: number }[] = [];

  let sqErrSum = 0;
  let maxErr = 0;
  let slipEvents = 0;

  const isDR = policy === "dr";
  // Nominal policy uses aggressive stiff gains tuned at zero latency & m=1.0;
  // DR policy uses delay-tolerant gains + online payload & friction adaptation.
  const kp = isDR ? 82 : 210;
  const kd = isDR ? 17.5 : 14.0;
  const gravity = 9.81;

  for (let i = 0; i <= totalSteps; i++) {
    const t = i * dt;
    const r = refAt(t);

    xHist.push(x);
    zHist.push(z);
    vxHist.push(vx);
    vzHist.push(vz);

    const readIdx = Math.max(0, i - delaySteps);
    const xObs = xHist[readIdx];
    const zObs = zHist[readIdx];
    const vxObs = vxHist[readIdx];
    const vzObs = vzHist[readIdx];

    // Target reference velocity (finite difference)
    const rNext = refAt(Math.min(T, t + dt));
    const vRefX = (rNext.x - r.x) / dt;
    const vRefZ = (rNext.z - r.z) / dt;

    // DR policy adapts payload mass estimate from vertical tracking history & predicts ahead
    if (isDR) {
      const zErrObs = r.z - zObs;
      estMassOffset += 18.0 * zErrObs * dt;
      estMassOffset = Math.max(-0.7, Math.min(1.5, estMassOffset));
    }

    const predLead = isDR ? Math.min(0.055, latencyMs * 0.00088) : 0;
    const xPred = xObs + vxObs * predLead;
    const zPred = zObs + vzObs * predLead;

    // Policy force command (Nominal assumes fixed m=1.0 feedforward; DR adapts mass)
    let fxCmd = kp * (r.x - xPred) + kd * (vRefX - vxObs);
    const fzCmd =
      kp * (r.z - zPred) +
      kd * (vRefZ - vzObs) +
      gravity * (1.0 + (isDR ? estMassOffset : 0));

    // DR moderates peak lateral push when slip/friction limits are tight
    if (isDR) {
      const softCap = Math.max(2.0, friction * mass * gravity * 0.4);
      fxCmd = Math.max(-softCap, Math.min(softCap, fxCmd));
    }

    // Traction / friction limit on horizontal acceleration
    const maxTractionForce = friction * mass * gravity * 0.42;
    let ax = fxCmd / mass;
    if (Math.abs(fxCmd) > maxTractionForce) {
      // Slippage: wheel/foot loses grip above Coulomb cone
      slipEvents++;
      const slipFactor = isDR ? 0.8 : 0.32;
      ax = (Math.sign(fxCmd) * maxTractionForce * slipFactor) / mass;
      ax +=
        (isDR ? 0.15 : 1.1) *
        Math.sin(t * 28.0) *
        Math.max(0, 1 - friction);
    }

    // Nominal policy suffers stronger uncompensated payload sag under mismatch
    const effectiveGravity = isDR
      ? mass * gravity
      : gravity * (1.0 + 2.4 * (mass - 1.0));
    const az = (fzCmd - effectiveGravity) / mass;

    vx += ax * dt;
    vz += az * dt;
    // Mild joint/air damping
    vx *= 0.9985;
    vz *= 0.9985;
    x += vx * dt;
    z = Math.max(-0.18, z + vz * dt);

    const err = Math.hypot(x - r.x, z - r.z);
    sqErrSum += err * err;
    if (err > maxErr) maxErr = err;

    if (i % 15 === 0 || i === totalSteps) {
      sampledRef.push(r);
      sampledExec.push({ x, z });
    }
  }

  const rmsErrCm = Math.sqrt(sqErrSum / (totalSteps + 1)) * 100;
  const peakErrCm = maxErr * 100;
  const slipRatio = Math.min(100, Math.round((slipEvents / totalSteps) * 100));

  // Smooth success probability mapped from RMS + peak tracking error
  const combinedPenalty = rmsErrCm * 0.72 + peakErrCm * 0.28;
  const successProb = Math.round(
    100 / (1 + Math.exp((combinedPenalty - 7.8) / 2.2))
  );

  return {
    sampledRef,
    sampledExec,
    rmsErrCm,
    peakErrCm,
    slipRatio,
    successProb,
  };
}

export function SimToRealSandbox() {
  const [friction, setFriction] = useState(0.6);
  const [mass, setMass] = useState(1.45);
  const [latencyMs, setLatencyMs] = useState(28);
  const [policy, setPolicy] = useState<PolicyKind>("nominal");

  const sim = useMemo(
    () => simulateSimToReal(friction, mass, latencyMs, policy),
    [friction, mass, latencyMs, policy]
  );

  // SVG plot geometry
  const xMin = -0.08;
  const xMax = 1.32;
  const zMin = -0.18;
  const zMax = 0.52;
  const padL = 36;
  const padR = 18;
  const padT = 22;
  const padB = 34;
  const svgW = 430;
  const svgH = 260;

  const toSvg = (wx: number, wz: number) => ({
    x:
      Math.round(
        (padL + ((wx - xMin) / (xMax - xMin)) * (svgW - padL - padR)) * 100
      ) / 100,
    y:
      Math.round(
        (svgH - padB - ((wz - zMin) / (zMax - zMin)) * (svgH - padT - padB)) *
          100
      ) / 100,
  });

  const refPts = sim.sampledRef
    .map((p) => {
      const s = toSvg(p.x, p.z);
      return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
    })
    .join(" ");

  const execPts = sim.sampledExec
    .map((p) => {
      const s = toSvg(p.x, p.z);
      return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
    })
    .join(" ");

  // Floor line at z = 0
  const floorLeft = toSvg(xMin, 0);
  const floorRight = toSvg(xMax, 0);
  const lastExec = sim.sampledExec[sim.sampledExec.length - 1];
  const lastRef = sim.sampledRef[sim.sampledRef.length - 1];
  const lastExecSvg = toSvg(lastExec.x, lastExec.z);
  const lastRefSvg = toSvg(lastRef.x, lastRef.z);

  const statusColor =
    sim.successProb >= 75
      ? "var(--axis-y)"
      : sim.successProb >= 45
      ? "#f59e0b"
      : "var(--axis-x)";

  // Semicircular gauge math
  const gaugeR = 34;
  const halfCirc = Math.PI * gaugeR;
  const gaugeOffset = halfCirc * (1 - sim.successProb / 100);

  const isHarshReal =
    Math.abs(friction - 0.6) < 0.02 &&
    Math.abs(mass - 1.45) < 0.02 &&
    latencyMs === 28;
  const isIdealSim =
    Math.abs(friction - 1.0) < 0.02 &&
    Math.abs(mass - 1.0) < 0.02 &&
    latencyMs === 0;

  const applyHarshRealWorld = () => {
    setFriction(0.6);
    setMass(1.45);
    setLatencyMs(28);
  };

  const applyIdealSim = () => {
    setFriction(1.0);
    setMass(1.0);
    setLatencyMs(0);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Top Bar: Policy Tabs + Side-by-Side Environment Presets */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Trained AI policy type"
            className="inline-flex flex-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
          >
            {(
              [
                { id: "nominal", label: "Fixed-Sim (\"Nominal\") Policy" },
                {
                  id: "dr",
                  label: "Chaos-Trained (Domain-Randomized) Policy",
                },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPolicy(item.id)}
                aria-pressed={policy === item.id}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  policy === item.id
                    ? "bg-[var(--brand-accent)] text-white"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="World physics presets"
            className="flex flex-wrap items-center gap-1.5 text-xs"
          >
            <button
              type="button"
              onClick={applyHarshRealWorld}
              aria-pressed={isHarshReal}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                isHarshReal
                  ? "bg-[var(--axis-x)] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Harsh Real World (Slippery + Heavy + 28ms Lag)
            </button>
            <button
              type="button"
              onClick={applyIdealSim}
              aria-pressed={isIdealSim}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                isIdealSim
                  ? "bg-[var(--axis-y)] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Ideal Sim Physics (1.0× / 0ms Lag)
            </button>
          </div>
        </div>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Trajectory Plot */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-[265px] w-full select-none"
            role="img"
            aria-label={`Target arch trajectory versus executed path for ${
              policy === "nominal" ? "Fixed-Sim Nominal" : "Chaos-Trained Domain-Randomized"
            } policy with ${sim.successProb}% real-world success rate`}
          >
            {/* Floor surface */}
            <line
              x1={floorLeft.x}
              y1={floorLeft.y}
              x2={floorRight.x}
              y2={floorRight.y}
              stroke="var(--ink-muted)"
              strokeWidth={1.5}
              opacity={0.45}
            />
            <text
              x={floorLeft.x + 4}
              y={floorLeft.y + 13}
              fontSize={9}
              fill="var(--ink-muted)"
              className="font-mono"
            >
              z = 0 m (ground / table plane)
            </text>

            {/* Tolerance corridor behind reference */}
            <polyline
              fill="none"
              stroke="var(--brand-accent)"
              strokeOpacity={0.14}
              strokeWidth={22}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={refPts}
            />

            {/* Target Reference Trajectory */}
            <polyline
              fill="none"
              stroke="var(--ink-muted)"
              strokeWidth={2}
              strokeDasharray="5 4"
              points={refPts}
            />

            {/* Executed Trajectory */}
            <polyline
              fill="none"
              stroke={statusColor}
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={execPts}
            />

            {/* Target Landing Goal */}
            <circle
              cx={lastRefSvg.x}
              cy={lastRefSvg.y}
              r={8}
              fill="none"
              stroke="var(--ink-muted)"
              strokeWidth={1.5}
              strokeDasharray="2 2"
            />
            <circle
              cx={lastExecSvg.x}
              cy={lastExecSvg.y}
              r={5}
              fill={statusColor}
            />

            {/* Legend */}
            <g transform="translate(38, 18)">
              <line
                x1={0}
                y1={0}
                x2={18}
                y2={0}
                stroke="var(--ink-muted)"
                strokeWidth={2}
                strokeDasharray="4 3"
              />
              <text
                x={24}
                y={3}
                fontSize={10}
                fill="var(--ink-secondary)"
                className="font-mono"
              >
                Target Arch
              </text>
              <line
                x1={115}
                y1={0}
                x2={133}
                y2={0}
                stroke={statusColor}
                strokeWidth={2.8}
              />
              <text
                x={139}
                y={3}
                fontSize={10}
                fill="var(--ink-primary)"
                className="font-mono font-semibold"
              >
                Actual Robot ({policy === "nominal" ? "Fixed-Sim" : "Chaos-Trained"})
              </text>
            </g>
          </svg>

          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Shaded ribbon marks the ±4 cm success corridor. Slippery floors cause wheel/foot spin, extra weight sags the arch downward, and hardware delay triggers wobble.
          </p>
        </div>

        {/* Sliders & Labeled Success Rate Gauge */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="s2r-friction"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Floor Grip (Friction Multiplier)
                </label>
                <span className="font-mono">{friction.toFixed(2)}×</span>
              </div>
              <input
                id="s2r-friction"
                type="range"
                min={0.3}
                max={1.6}
                step={0.05}
                value={friction}
                onChange={(e) => setFriction(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="s2r-mass"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Payload Weight (Mass Multiplier)
                </label>
                <span className="font-mono">{mass.toFixed(2)}×</span>
              </div>
              <input
                id="s2r-mass"
                type="range"
                min={0.5}
                max={2.2}
                step={0.05}
                value={mass}
                onChange={(e) => setMass(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="s2r-latency"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Sensor-to-Motor Delay (Latency)
                </label>
                <span className="font-mono">{latencyMs} ms</span>
              </div>
              <input
                id="s2r-latency"
                type="range"
                min={0}
                max={60}
                step={2}
                value={latencyMs}
                onChange={(e) => setLatencyMs(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          {/* Labeled Real-World Success Rate Gauge + Error Metrics */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 flex items-center gap-3">
            <div className="flex shrink-0 flex-col items-center">
              <svg
                viewBox="0 0 92 56"
                className="h-14 w-24"
                role="img"
                aria-label={`Real-World Success Rate: ${sim.successProb}%`}
              >
                <path
                  d={`M ${46 - gaugeR} 48 A ${gaugeR} ${gaugeR} 0 0 1 ${
                    46 + gaugeR
                  } 48`}
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${46 - gaugeR} 48 A ${gaugeR} ${gaugeR} 0 0 1 ${
                    46 + gaugeR
                  } 48`}
                  fill="none"
                  stroke={statusColor}
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeDasharray={halfCirc}
                  strokeDashoffset={gaugeOffset}
                />
                <text
                  x={46}
                  y={44}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight="bold"
                  fill="var(--ink-primary)"
                  className="font-mono"
                >
                  {sim.successProb}%
                </text>
              </svg>
              <span className="mt-0.5 text-center text-[10px] font-medium leading-tight text-[var(--ink-secondary)]">
                Real-World Success Rate
              </span>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-1.5 font-mono text-xs">
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Avg Tracking Error
                </div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {sim.rmsErrCm.toFixed(1)} cm
                </div>
              </div>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Worst Slip Distance
                </div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {sim.peakErrCm.toFixed(1)} cm
                </div>
              </div>
              <div className="col-span-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 flex justify-between">
                <span className="text-[10px] text-[var(--ink-muted)]">
                  Traction Slip Time
                </span>
                <span className="font-semibold text-[var(--ink-primary)]">
                  {sim.slipRatio}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Guided prompt footer */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-4 py-2 text-xs text-[var(--ink-secondary)]">
        <strong className="font-semibold text-[var(--ink-primary)]">What to try:</strong>{" "}
        Under <span className="font-medium text-[var(--ink-primary)]">Harsh Real World</span>, compare how the{" "}
        <span className="font-medium text-[var(--ink-primary)]">Fixed-Sim (&ldquo;Nominal&rdquo;) Policy</span>{" "}
        crashes out of the corridor while the{" "}
        <span className="font-medium text-[var(--ink-primary)]">Chaos-Trained Policy</span>{" "}
        adapts and lands cleanly!
      </div>
    </div>
  );
}
