"use client";

import { useId, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react";

const L1 = 0.95;
const L2 = 0.75;
const DEG = Math.PI / 180;
const GRID_N = 24;
const CELL_DEG = 360 / GRID_N; // 15 deg per cell

interface Point2D {
  x: number;
  y: number;
}

function fk2(theta1Deg: number, theta2Deg: number) {
  const r1 = theta1Deg * DEG;
  const r12 = (theta1Deg + theta2Deg) * DEG;
  const base: Point2D = { x: 0, y: 0 };
  const elbow: Point2D = { x: L1 * Math.cos(r1), y: L1 * Math.sin(r1) };
  const tip: Point2D = {
    x: elbow.x + L2 * Math.cos(r12),
    y: elbow.y + L2 * Math.sin(r12),
  };
  return { base, elbow, tip };
}

function distPointToSegment(p: Point2D, a: Point2D, b: Point2D): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  const projX = a.x + t * vx;
  const projY = a.y + t * vy;
  return Math.hypot(p.x - projX, p.y - projY);
}

function checkArmCollision(
  theta1Deg: number,
  theta2Deg: number,
  obsX: number,
  obsY: number,
  obsR: number
) {
  const { base, elbow, tip } = fk2(theta1Deg, theta2Deg);
  const obs: Point2D = { x: obsX, y: obsY };
  const link1Hit = distPointToSegment(obs, base, elbow) <= obsR + 0.04;
  const link2Hit = distPointToSegment(obs, elbow, tip) <= obsR + 0.04;
  return { base, elbow, tip, link1Hit, link2Hit, anyHit: link1Hit || link2Hit };
}

export function WorkspaceCSpaceSandbox() {
  const uid = useId();
  const wsSvgRef = useRef<SVGSVGElement | null>(null);
  const csSvgRef = useRef<SVGSVGElement | null>(null);
  const [draggingObs, setDraggingObs] = useState(false);
  const [draggingCSpace, setDraggingCSpace] = useState(false);

  const [theta1, setTheta1] = useState<number>(38);
  const [theta2, setTheta2] = useState<number>(-60);
  const [obsX, setObsX] = useState<number>(0.85);
  const [obsY, setObsY] = useState<number>(0.65);
  const [obsR, setObsR] = useState<number>(0.3);

  const resetAll = () => {
    setTheta1(38);
    setTheta2(-60);
    setObsX(0.85);
    setObsY(0.65);
    setObsR(0.3);
  };

  const armState = useMemo(
    () => checkArmCollision(theta1, theta2, obsX, obsY, obsR),
    [theta1, theta2, obsX, obsY, obsR]
  );

  // 24x24 C-space collision grid: cols -> theta1 (-180..180), rows -> theta2 (180..-180)
  const cspaceGrid = useMemo(() => {
    const cells: Array<{
      row: number;
      col: number;
      t1: number;
      t2: number;
      link1Hit: boolean;
      link2Hit: boolean;
    }> = [];
    let blockedCount = 0;

    for (let row = 0; row < GRID_N; row++) {
      const t2 = 180 - (row + 0.5) * CELL_DEG;
      for (let col = 0; col < GRID_N; col++) {
        const t1 = -180 + (col + 0.5) * CELL_DEG;
        const hit = checkArmCollision(t1, t2, obsX, obsY, obsR);
        if (hit.anyHit) blockedCount++;
        cells.push({
          row,
          col,
          t1,
          t2,
          link1Hit: hit.link1Hit,
          link2Hit: hit.link2Hit,
        });
      }
    }

    return {
      cells,
      blockedPct: Math.round((blockedCount / (GRID_N * GRID_N)) * 100),
    };
  }, [obsX, obsY, obsR]);

  // Workspace SVG coordinates
  const wsSize = 320;
  const wsCx = wsSize / 2;
  const wsCy = wsSize / 2;
  const wsScale = 80;
  const toWs = (p: Point2D) => ({
    x: wsCx + p.x * wsScale,
    y: wsCy - p.y * wsScale,
  });

  const updateObstacleFromPointer = (clientX: number, clientY: number) => {
    const svg = wsSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * wsSize;
    const vy = ((clientY - rect.top) / rect.height) * wsSize;
    const nx = Math.max(-1.5, Math.min(1.5, (vx - wsCx) / wsScale));
    const ny = Math.max(-1.5, Math.min(1.5, (wsCy - vy) / wsScale));
    setObsX(Number(nx.toFixed(2)));
    setObsY(Number(ny.toFixed(2)));
  };

  const baseSvg = toWs(armState.base);
  const elbowSvg = toWs(armState.elbow);
  const tipSvg = toWs(armState.tip);
  const obsSvg = toWs({ x: obsX, y: obsY });

  // C-Space SVG coordinates
  const csPadLeft = 36;
  const csPadTop = 16;
  const csPlotSize = 240;
  const cellPx = csPlotSize / GRID_N;

  const updateCSpaceFromPointer = (clientX: number, clientY: number) => {
    const svg = csSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * 300;
    const vy = ((clientY - rect.top) / rect.height) * 292;
    const fracX = Math.max(0, Math.min(1, (vx - csPadLeft) / csPlotSize));
    const fracY = Math.max(0, Math.min(1, (vy - csPadTop) / csPlotSize));
    const nextT1 = Math.round(-180 + fracX * 360);
    const nextT2 = Math.round(180 - fracY * 360);
    setTheta1(nextT1);
    setTheta2(nextT2);
  };

  const markerX = csPadLeft + ((theta1 + 180) / 360) * csPlotSize;
  const markerY = csPadTop + ((180 - theta2) / 360) * csPlotSize;

  const collisionLabel = armState.link1Hit && armState.link2Hit
    ? "Collision: Upper Arm & Forearm"
    : armState.link1Hit
    ? "Collision: Upper Arm (Link 1)"
    : armState.link2Hit
    ? "Collision: Forearm (Link 2)"
    : "Collision-Free";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold"
            style={{
              backgroundColor: armState.anyHit
                ? "color-mix(in srgb, var(--axis-x) 16%, transparent)"
                : "color-mix(in srgb, var(--axis-y) 16%, transparent)",
              color: armState.anyHit ? "var(--axis-x)" : "var(--axis-y)",
            }}
          >
            {armState.anyHit ? (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {collisionLabel}
          </span>
          <span className="font-mono text-xs text-[var(--ink-secondary)]">
            (Shoulder θ₁, Elbow θ₂) = ({Math.round(theta1)}°, {Math.round(theta2)}°)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            C-Space Blocked: {cspaceGrid.blockedPct}%
          </span>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Split Viewports */}
      <div className="grid divide-y md:grid-cols-2 md:divide-x md:divide-y-0 divide-[var(--border-subtle)]">
        {/* Left: Workspace */}
        <div className="bg-engineering-grid p-3 flex flex-col justify-between">
          <div className="space-y-0.5 px-1 pb-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--ink-primary)]">
                1. Physical Workspace (x, y)
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                Tip: ({armState.tip.x.toFixed(2)}, {armState.tip.y.toFixed(2)}) m
              </span>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Click or drag anywhere in the room to move the red obstacle circle
            </p>
          </div>

          <svg
            ref={wsSvgRef}
            viewBox={`0 0 ${wsSize} ${wsSize}`}
            className="mx-auto h-[265px] w-full max-w-[320px] select-none touch-none cursor-grab active:cursor-grabbing"
            role="img"
            aria-label="2-link robot arm in physical workspace with draggable red circular obstacle"
            onPointerDown={(e) => {
              setDraggingObs(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              updateObstacleFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (draggingObs) updateObstacleFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDraggingObs(false)}
          >
            {/* Reachability ring */}
            <circle
              cx={wsCx}
              cy={wsCy}
              r={(L1 + L2) * wsScale}
              fill="none"
              stroke="var(--border-subtle)"
              strokeDasharray="4 4"
            />
            {/* Axes */}
            <line
              x1={14}
              y1={wsCy}
              x2={wsSize - 14}
              y2={wsCy}
              stroke="var(--ink-muted)"
              opacity={0.25}
            />
            <line
              x1={wsCx}
              y1={14}
              x2={wsCx}
              y2={wsSize - 14}
              stroke="var(--ink-muted)"
              opacity={0.25}
            />

            {/* Circular obstacle */}
            <circle
              cx={obsSvg.x}
              cy={obsSvg.y}
              r={obsR * wsScale}
              fill="var(--axis-x)"
              fillOpacity={0.2}
              stroke="var(--axis-x)"
              strokeWidth={2}
            />
            <text
              x={obsSvg.x}
              y={obsSvg.y + 4}
              textAnchor="middle"
              fontSize={10}
              fontWeight={600}
              fill="var(--axis-x)"
            >
              Obstacle
            </text>

            {/* Link 1 */}
            <line
              x1={baseSvg.x}
              y1={baseSvg.y}
              x2={elbowSvg.x}
              y2={elbowSvg.y}
              stroke={armState.link1Hit ? "var(--axis-x)" : "var(--ink-primary)"}
              strokeWidth={7}
              strokeLinecap="round"
            />

            {/* Link 2 */}
            <line
              x1={elbowSvg.x}
              y1={elbowSvg.y}
              x2={tipSvg.x}
              y2={tipSvg.y}
              stroke={armState.link2Hit ? "var(--axis-x)" : "var(--brand-accent)"}
              strokeWidth={6}
              strokeLinecap="round"
            />

            {/* Joints & Tip */}
            <circle
              cx={baseSvg.x}
              cy={baseSvg.y}
              r={6}
              fill="var(--surface-card)"
              stroke="var(--ink-primary)"
              strokeWidth={2.5}
            />
            <circle
              cx={elbowSvg.x}
              cy={elbowSvg.y}
              r={5.5}
              fill="var(--surface-card)"
              stroke={armState.link1Hit || armState.link2Hit ? "var(--axis-x)" : "var(--ink-primary)"}
              strokeWidth={2.2}
            />
            <circle
              cx={tipSvg.x}
              cy={tipSvg.y}
              r={5}
              fill={armState.link2Hit ? "var(--axis-x)" : "var(--brand-accent)"}
              stroke="var(--surface-card)"
              strokeWidth={1.8}
            />
          </svg>
        </div>

        {/* Right: 24x24 C-Space Heatmap */}
        <div className="p-3 flex flex-col justify-between bg-[var(--surface-card)]">
          <div className="space-y-0.5 px-1 pb-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--ink-primary)]">
                2. Configuration Space (Shoulder θ₁, Elbow θ₂)
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                Click/drag to pose arm
              </span>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Every pixel on the right is one full (Shoulder θ₁, Elbow θ₂) pose of the arm on the left
            </p>
          </div>

          <svg
            ref={csSvgRef}
            viewBox="0 0 300 292"
            className="mx-auto h-[265px] w-full max-w-[300px] select-none touch-none cursor-crosshair"
            role="img"
            aria-label="24 by 24 configuration space collision map where each cell is a Shoulder theta 1 and Elbow theta 2 pose"
            onPointerDown={(e) => {
              setDraggingCSpace(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              updateCSpaceFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (draggingCSpace) updateCSpaceFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDraggingCSpace(false)}
          >
            {/* Grid cells */}
            {cspaceGrid.cells.map((cell) => {
              const x = csPadLeft + cell.col * cellPx;
              const y = csPadTop + cell.row * cellPx;
              const fill = cell.link1Hit || cell.link2Hit
                ? "var(--axis-x)"
                : "var(--surface-subtle)";
              const opacity = cell.link1Hit ? 0.78 : cell.link2Hit ? 0.48 : 0.85;
              return (
                <rect
                  key={`${cell.row}-${cell.col}`}
                  x={x}
                  y={y}
                  width={cellPx}
                  height={cellPx}
                  fill={fill}
                  fillOpacity={opacity}
                  stroke="var(--border-subtle)"
                  strokeWidth={0.4}
                />
              );
            })}

            {/* Border around C-space plot */}
            <rect
              x={csPadLeft}
              y={csPadTop}
              width={csPlotSize}
              height={csPlotSize}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth={1.2}
              pointerEvents="none"
            />

            {/* Zero-angle crosshairs */}
            <line
              x1={csPadLeft + csPlotSize / 2}
              y1={csPadTop}
              x2={csPadLeft + csPlotSize / 2}
              y2={csPadTop + csPlotSize}
              stroke="var(--ink-muted)"
              strokeDasharray="3 3"
              opacity={0.45}
              pointerEvents="none"
            />
            <line
              x1={csPadLeft}
              y1={csPadTop + csPlotSize / 2}
              x2={csPadLeft + csPlotSize}
              y2={csPadTop + csPlotSize / 2}
              stroke="var(--ink-muted)"
              strokeDasharray="3 3"
              opacity={0.45}
              pointerEvents="none"
            />

            {/* Current (theta1, theta2) marker */}
            <g pointerEvents="none">
              <circle
                cx={markerX}
                cy={markerY}
                r={5.5}
                fill={armState.anyHit ? "var(--axis-x)" : "var(--brand-accent)"}
                stroke="var(--surface-card)"
                strokeWidth={2}
              />
            </g>

            {/* Axis Labels */}
            <text
              x={csPadLeft}
              y={csPadTop + csPlotSize + 15}
              fontSize={10}
              fill="var(--ink-muted)"
              textAnchor="middle"
            >
              -180°
            </text>
            <text
              x={csPadLeft + csPlotSize / 2}
              y={csPadTop + csPlotSize + 15}
              fontSize={10}
              fill="var(--ink-secondary)"
              textAnchor="middle"
              fontWeight={600}
            >
              Shoulder θ₁ (0°)
            </text>
            <text
              x={csPadLeft + csPlotSize}
              y={csPadTop + csPlotSize + 15}
              fontSize={10}
              fill="var(--ink-muted)"
              textAnchor="middle"
            >
              +180°
            </text>

            <text
              x={csPadLeft - 6}
              y={csPadTop + 8}
              fontSize={10}
              fill="var(--ink-muted)"
              textAnchor="end"
            >
              180°
            </text>
            <text
              x={csPadLeft - 6}
              y={csPadTop + csPlotSize / 2 + 3}
              fontSize={10}
              fill="var(--ink-secondary)"
              textAnchor="end"
              fontWeight={600}
            >
              θ₂
            </text>
            <text
              x={csPadLeft - 6}
              y={csPadTop + csPlotSize}
              fontSize={10}
              fill="var(--ink-muted)"
              textAnchor="end"
            >
              -180°
            </text>
          </svg>
        </div>
      </div>

      {/* Controls */}
      <div className="grid gap-4 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-4 sm:grid-cols-2">
        {/* Joint Sliders */}
        <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
          <div className="text-xs font-semibold text-[var(--ink-primary)]">
            Joint Angles (Point in C-Space)
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <label htmlFor={`${uid}-cspace-t1`} className="text-[var(--ink-secondary)]">
                Shoulder Angle (<span className="font-mono">θ₁</span>)
              </label>
              <span className="font-mono text-[var(--ink-primary)]">
                {theta1.toFixed(0)}°
              </span>
            </div>
            <input
              id={`${uid}-cspace-t1`}
              type="range"
              min={-180}
              max={180}
              step={1}
              value={theta1}
              onChange={(e) => setTheta1(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <label htmlFor={`${uid}-cspace-t2`} className="text-[var(--ink-secondary)]">
                Elbow Angle (<span className="font-mono">θ₂</span>)
              </label>
              <span className="font-mono text-[var(--ink-primary)]">
                {theta2.toFixed(0)}°
              </span>
            </div>
            <input
              id={`${uid}-cspace-t2`}
              type="range"
              min={-180}
              max={180}
              step={1}
              value={theta2}
              onChange={(e) => setTheta2(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </div>
        </div>

        {/* Obstacle Sliders */}
        <div className="space-y-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
          <div className="text-xs font-semibold text-[var(--ink-primary)]">
            Workspace Circular Obstacle
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <label htmlFor={`${uid}-obs-x`} className="text-[var(--ink-secondary)]">
                  Obstacle X (m)
                </label>
                <span className="font-mono text-[var(--ink-primary)]">
                  {obsX.toFixed(2)}
                </span>
              </div>
              <input
                id={`${uid}-obs-x`}
                type="range"
                min={-1.5}
                max={1.5}
                step={0.05}
                value={obsX}
                onChange={(e) => setObsX(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <label htmlFor={`${uid}-obs-y`} className="text-[var(--ink-secondary)]">
                  Obstacle Y (m)
                </label>
                <span className="font-mono text-[var(--ink-primary)]">
                  {obsY.toFixed(2)}
                </span>
              </div>
              <input
                id={`${uid}-obs-y`}
                type="range"
                min={-1.5}
                max={1.5}
                step={0.05}
                value={obsY}
                onChange={(e) => setObsY(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <label htmlFor={`${uid}-obs-r`} className="text-[var(--ink-secondary)]">
                  Obstacle Radius (m)
                </label>
                <span className="font-mono text-[var(--ink-primary)]">
                  {obsR.toFixed(2)}
                </span>
              </div>
              <input
                id={`${uid}-obs-r`}
                type="range"
                min={0.12}
                max={0.55}
                step={0.02}
                value={obsR}
                onChange={(e) => setObsR(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          <p className="text-[11px] text-[var(--ink-muted)]">
            Darker red C-space cells = Upper Arm (Link 1) collision; lighter red = Forearm (Link 2) collision.
          </p>
        </div>
      </div>
    </div>
  );
}
