"use client";

import { useId, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

type FrameId = "world" | "base" | "shoulder" | "wrist" | "camera" | "table" | "mug";

interface SE2 {
  x: number;
  y: number;
  theta: number; // radians
}

const DEG = Math.PI / 180;

function mulSE2(a: SE2, b: SE2): SE2 {
  const c = Math.cos(a.theta);
  const s = Math.sin(a.theta);
  return {
    x: a.x + c * b.x - s * b.y,
    y: a.y + s * b.x + c * b.y,
    theta: a.theta + b.theta,
  };
}

function invSE2(a: SE2): SE2 {
  const c = Math.cos(a.theta);
  const s = Math.sin(a.theta);
  return {
    x: -(c * a.x + s * a.y),
    y: -(-s * a.x + c * a.y),
    theta: -a.theta,
  };
}

const PARENT_OF: Record<FrameId, FrameId | null> = {
  world: null,
  base: "world",
  shoulder: "base",
  wrist: "shoulder",
  camera: "wrist",
  table: "world",
  mug: "table",
};

const NODE_POS: Record<FrameId, { x: number; y: number }> = {
  world: { x: 150, y: 26 },
  base: { x: 78, y: 84 },
  shoulder: { x: 78, y: 142 },
  wrist: { x: 78, y: 200 },
  camera: { x: 78, y: 258 },
  table: { x: 222, y: 112 },
  mug: { x: 222, y: 186 },
};

const ALL_FRAMES: FrameId[] = [
  "world",
  "base",
  "shoulder",
  "wrist",
  "camera",
  "table",
  "mug",
];

function pathToRoot(id: FrameId): FrameId[] {
  const path: FrameId[] = [];
  let cur: FrameId | null = id;
  while (cur) {
    path.push(cur);
    cur = PARENT_OF[cur];
  }
  return path.reverse();
}

export function TfTreeSandbox() {
  const uid = useId();
  const [shoulderDeg, setShoulderDeg] = useState(42);
  const [wristDeg, setWristDeg] = useState(-32);
  const [mugX, setMugX] = useState(0.25);
  const [mugY, setMugY] = useState(0.18);
  const [targetFrame, setTargetFrame] = useState<FrameId>("camera");
  const [sourceFrame, setSourceFrame] = useState<FrameId>("mug");

  const poses = useMemo(() => {
    const local: Record<FrameId, SE2> = {
      world: { x: 0, y: 0, theta: 0 },
      base: { x: -0.9, y: 0.0, theta: 0 },
      shoulder: { x: 0.0, y: 0.25, theta: shoulderDeg * DEG },
      wrist: { x: 0.95, y: 0.0, theta: wristDeg * DEG },
      camera: { x: 0.22, y: 0.14, theta: -15 * DEG },
      table: { x: 0.95, y: 0.35, theta: 0 },
      mug: { x: mugX, y: mugY, theta: 18 * DEG },
    };

    const worldPose: Record<FrameId, SE2> = {
      world: local.world,
      base: mulSE2(local.world, local.base),
      shoulder: { x: 0, y: 0, theta: 0 },
      wrist: { x: 0, y: 0, theta: 0 },
      camera: { x: 0, y: 0, theta: 0 },
      table: mulSE2(local.world, local.table),
      mug: { x: 0, y: 0, theta: 0 },
    };
    worldPose.shoulder = mulSE2(worldPose.base, local.shoulder);
    worldPose.wrist = mulSE2(worldPose.shoulder, local.wrist);
    worldPose.camera = mulSE2(worldPose.wrist, local.camera);
    worldPose.mug = mulSE2(worldPose.table, local.mug);

    return { local, worldPose };
  }, [shoulderDeg, wristDeg, mugX, mugY]);

  const chain = useMemo(() => {
    const pTarget = pathToRoot(targetFrame);
    const pSource = pathToRoot(sourceFrame);
    let lcaIdx = 0;
    while (
      lcaIdx + 1 < pTarget.length &&
      lcaIdx + 1 < pSource.length &&
      pTarget[lcaIdx + 1] === pSource[lcaIdx + 1]
    ) {
      lcaIdx++;
    }

    const upSteps: Array<{ from: FrameId; to: FrameId; inverse: boolean }> = [];
    for (let i = pTarget.length - 1; i > lcaIdx; i--) {
      upSteps.push({ from: pTarget[i - 1], to: pTarget[i], inverse: true });
    }
    const downSteps: Array<{ from: FrameId; to: FrameId; inverse: boolean }> = [];
    for (let i = lcaIdx; i < pSource.length - 1; i++) {
      downSteps.push({ from: pSource[i], to: pSource[i + 1], inverse: false });
    }

    const steps = [...upSteps, ...downSteps];
    const rel = mulSE2(invSE2(poses.worldPose[targetFrame]), poses.worldPose[sourceFrame]);
    const c = Math.cos(rel.theta);
    const s = Math.sin(rel.theta);
    const headingDeg = Math.round(((rel.theta * 180) / Math.PI + 540) % 360 - 180);

    return { steps, rel, c, s, headingDeg };
  }, [targetFrame, sourceFrame, poses]);

  const reset = () => {
    setShoulderDeg(42);
    setWristDeg(-32);
    setMugX(0.25);
    setMugY(0.18);
    setTargetFrame("camera");
    setSourceFrame("mug");
  };

  // Map world coordinates to right-hand scene SVG
  const scale = 88;
  const scx = 180;
  const scy = 185;
  const toScene = (p: SE2) => ({
    x: scx + p.x * scale,
    y: scy - p.y * scale,
    rotDeg: (-p.theta * 180) / Math.PI,
  });

  const baseS = toScene(poses.worldPose.base);
  const shoulderS = toScene(poses.worldPose.shoulder);
  const wristS = toScene(poses.worldPose.wrist);
  const cameraS = toScene(poses.worldPose.camera);
  const tableS = toScene(poses.worldPose.table);
  const mugS = toScene(poses.worldPose.mug);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <label htmlFor={`${uid}-source`} className="font-medium text-[var(--ink-secondary)]">
              Find
            </label>
            <select
              id={`${uid}-source`}
              value={sourceFrame}
              onChange={(e) => setSourceFrame(e.target.value as FrameId)}
              className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 font-mono font-semibold text-[var(--ink-primary)]"
            >
              {ALL_FRAMES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor={`${uid}-target`} className="font-medium text-[var(--ink-secondary)]">
              from
            </label>
            <select
              id={`${uid}-target`}
              value={targetFrame}
              onChange={(e) => setTargetFrame(e.target.value as FrameId)}
              className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 font-mono font-semibold text-[var(--ink-primary)]"
            >
              {ALL_FRAMES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <span className="font-medium text-[var(--ink-secondary)]">&apos;s point of view</span>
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
        {/* Left: Directed TF Tree Graph */}
        <div className="p-3 lg:col-span-5 flex flex-col justify-between gap-2 bg-[var(--surface-subtle)]/30">
          <div className="space-y-1 px-1">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono text-[var(--ink-muted)]">
              <span className="font-sans font-semibold text-[var(--ink-primary)]">
                Transform Tree (TF)
              </span>
              <span>
                <span className="text-[var(--brand-accent)]">blue solid = parent→child (T)</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--ink-muted)]">
              <span className="font-mono text-amber-600 dark:text-amber-400">
                amber dashed = reverse child→parent (T⁻¹)
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 300 285"
            className="h-[245px] w-full select-none"
            role="img"
            aria-label={`Transform tree highlighting path from ${targetFrame} to ${sourceFrame}`}
          >
            {ALL_FRAMES.map((child) => {
              const parent = PARENT_OF[child];
              if (!parent) return null;
              const p1 = NODE_POS[parent];
              const p2 = NODE_POS[child];
              const step = chain.steps.find(
                (st) => st.from === parent && st.to === child
              );
              const stroke = step
                ? step.inverse
                  ? "#d97706"
                  : "var(--brand-accent)"
                : "var(--border-strong)";

              return (
                <g key={`${parent}-${child}`}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={stroke}
                    strokeWidth={step ? 3 : 1.5}
                    strokeDasharray={step?.inverse ? "5 3" : undefined}
                  />
                </g>
              );
            })}

            {ALL_FRAMES.map((id) => {
              const pos = NODE_POS[id];
              const isTarget = id === targetFrame;
              const isSource = id === sourceFrame;
              return (
                <g
                  key={id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Switch point-of-view frame to ${id}`}
                  onClick={() => setTargetFrame(id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setTargetFrame(id);
                    if (e.key === " ") e.preventDefault();
                  }}
                  onKeyUp={(e) => {
                    if (e.key === " ") setTargetFrame(id);
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={pos.x - 42}
                    y={pos.y - 13}
                    width={84}
                    height={26}
                    rx={6}
                    fill={
                      isTarget
                        ? "var(--brand-accent)"
                        : "var(--surface-card)"
                    }
                    stroke={
                      isSource
                        ? "#f97316"
                        : isTarget
                        ? "var(--brand-accent)"
                        : "var(--border-strong)"
                    }
                    strokeWidth={isSource || isTarget ? 2.2 : 1.2}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    className="font-mono"
                    fill={isTarget ? "#ffffff" : "var(--ink-primary)"}
                  >
                    {id}
                  </text>
                </g>
              );
            })}
          </svg>

          <p className="px-1 text-[11px] text-[var(--ink-muted)]">
            Tip: click any node in the tree to switch the camera view.
          </p>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-2.5 font-mono text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1">
              Chained Transform Lookup
            </div>
            {chain.steps.length === 0 ? (
              <span>Identity (same frame — zero offset)</span>
            ) : (
              <div className="flex flex-wrap items-center gap-1">
                {chain.steps.map((st, idx) => (
                  <span key={`${st.from}-${st.to}-${idx}`} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-[var(--ink-muted)]">·</span>}
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        st.inverse
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                      }`}
                    >
                      {st.inverse
                        ? `(T_${st.from}→${st.to})⁻¹`
                        : `T_${st.from}→${st.to}`}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: 2D Tabletop Scene + Sliders + Matrix */}
        <div className="p-3 lg:col-span-7 space-y-3 bg-engineering-grid flex flex-col justify-between">
          <svg viewBox="0 0 360 230" className="h-[205px] w-full select-none" role="img" aria-label="2D tabletop scene with robot arm, wrist camera, table, and mug">
            {/* Table */}
            <rect
              x={tableS.x - 44}
              y={tableS.y - 6}
              width={110}
              height={12}
              rx={3}
              fill="var(--surface-subtle)"
              stroke="var(--border-strong)"
              strokeWidth={1.5}
            />

            {/* Arm links */}
            <line x1={baseS.x} y1={baseS.y} x2={shoulderS.x} y2={shoulderS.y} stroke="var(--ink-muted)" strokeWidth={7} strokeLinecap="round" />
            <line x1={shoulderS.x} y1={shoulderS.y} x2={wristS.x} y2={wristS.y} stroke="var(--ink-primary)" strokeWidth={6} strokeLinecap="round" />
            <line x1={wristS.x} y1={wristS.y} x2={cameraS.x} y2={cameraS.y} stroke="var(--brand-accent)" strokeWidth={4} strokeLinecap="round" />

            {/* Camera FOV cone */}
            <g transform={`translate(${cameraS.x}, ${cameraS.y}) rotate(${cameraS.rotDeg})`}>
              <polygon points="0,0 78,-22 78,22" fill="var(--brand-accent)" fillOpacity={0.14} stroke="var(--brand-accent)" strokeWidth={1} strokeDasharray="3 3" />
              <rect x={-7} y={-5} width={14} height={10} rx={2} fill="var(--brand-accent)" />
            </g>

            {/* Mug */}
            <g transform={`translate(${mugS.x}, ${mugS.y}) rotate(${mugS.rotDeg})`}>
              <rect x={-9} y={-10} width={18} height={20} rx={3} fill="#f97316" fillOpacity={0.85} stroke="#ea580c" strokeWidth={1.5} />
            </g>

            {/* Local RGB axes for key frames */}
            {[
              { id: "world", pt: toScene(poses.worldPose.world) },
              { id: "base", pt: baseS },
              { id: "wrist", pt: wristS },
              { id: "camera", pt: cameraS },
              { id: "mug", pt: mugS },
            ].map(({ id, pt }) => (
              <g key={id} transform={`translate(${pt.x}, ${pt.y}) rotate(${pt.rotDeg})`}>
                <line x1={0} y1={0} x2={18} y2={0} stroke="var(--axis-x)" strokeWidth={1.8} />
                <line x1={0} y1={0} x2={0} y2={-18} stroke="var(--axis-y)" strokeWidth={1.8} />
              </g>
            ))}
          </svg>

          <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 sm:grid-cols-2">
            <div className="space-y-2 text-xs">
              <div>
                <div className="flex justify-between">
                  <label htmlFor={`${uid}-shoulder`} className="text-[var(--ink-secondary)]">
                    Shoulder Angle (<span className="font-mono">θ₁</span>)
                  </label>
                  <span className="font-mono">{shoulderDeg}°</span>
                </div>
                <input
                  id={`${uid}-shoulder`}
                  type="range"
                  min={-20}
                  max={110}
                  value={shoulderDeg}
                  onChange={(e) => setShoulderDeg(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor={`${uid}-wrist`} className="text-[var(--ink-secondary)]">
                    Wrist Angle (<span className="font-mono">θ₂</span>)
                  </label>
                  <span className="font-mono">{wristDeg}°</span>
                </div>
                <input
                  id={`${uid}-wrist`}
                  type="range"
                  min={-90}
                  max={90}
                  value={wristDeg}
                  onChange={(e) => setWristDeg(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor={`${uid}-mugx`} className="text-[var(--ink-secondary)]">
                      Mug X (<span className="font-mono">m</span>)
                    </label>
                    <span className="font-mono">{mugX.toFixed(2)}</span>
                  </div>
                  <input
                    id={`${uid}-mugx`}
                    type="range"
                    min={-0.35}
                    max={0.55}
                    step={0.05}
                    value={mugX}
                    onChange={(e) => setMugX(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor={`${uid}-mugy`} className="text-[var(--ink-secondary)]">
                      Mug Y (<span className="font-mono">m</span>)
                    </label>
                    <span className="font-mono">{mugY.toFixed(2)}</span>
                  </div>
                  <input
                    id={`${uid}-mugy`}
                    type="range"
                    min={0.05}
                    max={0.45}
                    step={0.02}
                    value={mugY}
                    onChange={(e) => setMugY(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-2.5 font-mono text-[11px]">
              <div className="font-sans text-[10.5px] font-medium text-[var(--ink-muted)] mb-0.5">
                <span className="font-mono text-[var(--ink-primary)]">{sourceFrame}</span> from{" "}
                <span className="font-mono text-[var(--ink-primary)]">{targetFrame}</span>&apos;s POV
              </div>
              <div className="text-xs font-semibold text-[var(--ink-primary)] mb-1">
                ({chain.rel.x.toFixed(2)}, {chain.rel.y.toFixed(2)}) m · {chain.headingDeg}°
              </div>
              <div className="text-[10px] text-[var(--ink-muted)] mb-1">
                [ Rot X | Rot Y | Pos (x,y) ]
              </div>
              <pre
                tabIndex={0}
                role="region"
                aria-label="Relative transform 3 by 3 matrix"
                className="overflow-x-auto text-[10.5px] leading-snug text-[var(--ink-secondary)]"
              >
                <code>{`[ ${chain.c.toFixed(2).padStart(5)}  ${(-chain.s).toFixed(2).padStart(5)}  ${chain.rel.x.toFixed(2).padStart(5)} ]
[ ${chain.s.toFixed(2).padStart(5)}  ${chain.c.toFixed(2).padStart(5)}  ${chain.rel.y.toFixed(2).padStart(5)} ]
[  0.00   0.00   1.00 ]`}</code>
              </pre>
            </div>
          </div>

          <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]/95 px-3 py-2 text-xs text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink-primary)]">What to notice:</strong> No sensor directly connects{" "}
            <span className="font-mono">camera</span> to <span className="font-mono">mug</span> — TF climbs{" "}
            <em>up</em> the tree using inverse steps (<span className="font-mono text-amber-600 dark:text-amber-400">T⁻¹</span>) and{" "}
            <em>down</em> to the target (<span className="font-mono text-[var(--brand-accent)]">T</span>) automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
