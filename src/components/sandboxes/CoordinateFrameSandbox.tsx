"use client";

import { useId, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

type PovMode = "world" | "robot";

const DEG = Math.PI / 180;

export function CoordinateFrameSandbox() {
  const uid = useId();
  const [robotX, setRobotX] = useState(0.8);
  const [robotY, setRobotY] = useState(0.5);
  const [heading, setHeading] = useState(35);
  const [coneWorld, setConeWorld] = useState({ x: 1.9, y: 1.35 });
  const [pov, setPov] = useState<PovMode>("world");
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const math = useMemo(() => {
    const rad = heading * DEG;
    const c = Math.cos(rad);
    const s = Math.sin(rad);

    // P_robot = R(theta)^T * (P_world - t)
    const dx = coneWorld.x - robotX;
    const dy = coneWorld.y - robotY;
    const localX = c * dx + s * dy;
    const localY = -s * dx + c * dy;

    return { c, s, localX, localY };
  }, [robotX, robotY, heading, coneWorld]);

  const scale = 64;
  const cx = 195;
  const cy = 190;

  const cameraTransform = useMemo(() => {
    if (pov === "world") {
      return `translate(${cx}, ${cy})`;
    }
    const rx = robotX * scale;
    const ry = -robotY * scale;
    return `translate(${cx}, ${cy}) rotate(${heading}) translate(${-rx}, ${-ry})`;
  }, [pov, robotX, robotY, heading]);

  const updateConeFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * 420;
    const vy = ((clientY - rect.top) / rect.height) * 320;

    if (pov === "world") {
      const wx = Math.max(-2.4, Math.min(2.6, (vx - cx) / scale));
      const wy = Math.max(-1.6, Math.min(2.2, (cy - vy) / scale));
      setConeWorld({ x: Number(wx.toFixed(2)), y: Number(wy.toFixed(2)) });
    } else {
      // Inverse transform from robot POV back into world coordinates
      const rx = (vx - cx) / scale;
      const ry = (cy - vy) / scale;
      const rad = heading * DEG;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      const wx = robotX + c * rx - s * ry;
      const wy = robotY + s * rx + c * ry;
      setConeWorld({
        x: Number(Math.max(-2.4, Math.min(2.6, wx)).toFixed(2)),
        y: Number(Math.max(-1.6, Math.min(2.2, wy)).toFixed(2)),
      });
    }
  };

  const reset = () => {
    setRobotX(0.8);
    setRobotY(0.5);
    setHeading(35);
    setConeWorld({ x: 1.9, y: 1.35 });
    setPov("world");
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div
          role="group"
          aria-label="Coordinate frame point of view"
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
        >
          {(
            [
              { id: "world", label: "Room (World) Frame" },
              { id: "robot", label: "Robot Local Frame" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPov(item.id)}
              aria-pressed={pov === item.id}
              className={`rounded-md px-3 py-1 font-medium transition-colors ${
                pov === item.id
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
        {/* Top-down Canvas */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <svg
            ref={svgRef}
            viewBox="0 0 420 320"
            className="h-[290px] w-full select-none touch-none cursor-crosshair"
            role="img"
            aria-label="Top-down room showing world origin, mobile robot local frame, and orange target cone"
            onPointerDown={(e) => {
              setDragging(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              updateConeFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (dragging) updateConeFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDragging(false)}
          >
            <g transform={cameraTransform}>
              {/* Grid */}
              {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
                <g key={i} opacity={i === 0 ? 0.35 : 0.14}>
                  <line x1={i * scale} y1={-320} x2={i * scale} y2={320} stroke="currentColor" strokeWidth={i === 0 ? 1.2 : 0.8} />
                  <line x1={-320} y1={i * scale} x2={320} y2={i * scale} stroke="currentColor" strokeWidth={i === 0 ? 1.2 : 0.8} />
                </g>
              ))}

              {/* World Origin Frame */}
              <g>
                <line x1={0} y1={0} x2={38} y2={0} stroke="var(--axis-x)" strokeWidth={2} />
                <line x1={0} y1={0} x2={0} y2={-38} stroke="var(--axis-y)" strokeWidth={2} />
                <circle cx={0} cy={0} r={3.5} fill="var(--ink-primary)" />
                <text x={6} y={14} fontSize={10} fill="var(--ink-muted)" className="font-mono">
                  World (0,0)
                </text>
              </g>

              {/* Dotted sightline from robot to cone */}
              <line
                x1={robotX * scale}
                y1={-robotY * scale}
                x2={coneWorld.x * scale}
                y2={-coneWorld.y * scale}
                stroke="var(--brand-accent)"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                opacity={0.75}
              />

              {/* Robot body & local axes */}
              <g transform={`translate(${robotX * scale}, ${-robotY * scale}) rotate(${-heading})`}>
                <rect
                  x={-18}
                  y={-14}
                  width={36}
                  height={28}
                  rx={6}
                  fill="var(--surface-card)"
                  stroke="var(--ink-primary)"
                  strokeWidth={2}
                />
                {/* Forward wedge */}
                <polygon points="10,-7 18,0 10,7" fill="var(--brand-accent)" opacity={0.85} />
                {/* Local X (red) and Local Y (green) */}
                <line x1={0} y1={0} x2={48} y2={0} stroke="var(--axis-x)" strokeWidth={2.4} />
                <line x1={0} y1={0} x2={0} y2={-48} stroke="var(--axis-y)" strokeWidth={2.4} />
                <text x={52} y={4} fontSize={9.5} fill="var(--axis-x)" className="font-mono font-bold">
                  xᵣ (forward)
                </text>
                <text x={-18} y={-53} fontSize={9.5} fill="var(--axis-y)" className="font-mono font-bold">
                  yᵣ (left)
                </text>
              </g>

              {/* Draggable Target Cone */}
              <g transform={`translate(${coneWorld.x * scale}, ${-coneWorld.y * scale})`}>
                <circle r={12} fill="#f97316" fillOpacity={0.2} stroke="#f97316" strokeWidth={1.5} />
                <polygon points="0,-9 8,7 -8,7" fill="#f97316" />
                <text x={12} y={-8} fontSize={10} fill="var(--ink-primary)" className="font-mono font-semibold">
                  Target P
                </text>
              </g>
            </g>
          </svg>
          <p className="text-xs text-[var(--ink-muted)]">
            Click or drag anywhere in the room to move <strong className="text-[var(--ink-primary)]">Target P</strong>. Switch between Room and Robot POV to see the same physical geometry from both perspectives.
          </p>
        </div>

        {/* Controls & Visual 2x2 Matrix */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor={`${uid}-cf-rx`} className="text-[var(--ink-secondary)]">
                  Robot X Position (<span className="font-mono">x</span>)
                </label>
                <span className="font-mono">{robotX.toFixed(2)} m</span>
              </div>
              <input
                id={`${uid}-cf-rx`}
                type="range"
                min={-1.5}
                max={1.8}
                step={0.05}
                value={robotX}
                onChange={(e) => setRobotX(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor={`${uid}-cf-ry`} className="text-[var(--ink-secondary)]">
                  Robot Y Position (<span className="font-mono">y</span>)
                </label>
                <span className="font-mono">{robotY.toFixed(2)} m</span>
              </div>
              <input
                id={`${uid}-cf-ry`}
                type="range"
                min={-1.2}
                max={1.5}
                step={0.05}
                value={robotY}
                onChange={(e) => setRobotY(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label htmlFor={`${uid}-cf-heading`} className="font-medium text-[var(--ink-primary)]">
                  Robot Heading Angle (<span className="font-mono">θ</span>)
                </label>
                <span className="font-mono">{heading}°</span>
              </div>
              <input
                id={`${uid}-cf-heading`}
                type="range"
                min={-180}
                max={180}
                step={1}
                value={heading}
                onChange={(e) => setHeading(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          {/* Visual 2x2 Rotation Matrix Recipe */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
                2×2 Rotation Matrix R(θ)
              </p>
              <span className="text-[10.5px] text-[var(--ink-muted)]">
                Columns = where axes point
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="font-sans text-[10.5px] font-semibold" style={{ color: "var(--axis-x)" }}>
                  Col 1 (Forward Xᵣ)
                </div>
                <div className="mt-1 space-y-0.5 text-[var(--ink-primary)]">
                  <div className="flex justify-between">
                    <span className="text-[10px] text-[var(--ink-muted)]">world x:</span>
                    <span>{math.c >= 0 ? `+${math.c.toFixed(2)}` : math.c.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px] text-[var(--ink-muted)]">world y:</span>
                    <span>{math.s >= 0 ? `+${math.s.toFixed(2)}` : math.s.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
                <div className="font-sans text-[10.5px] font-semibold" style={{ color: "var(--axis-y)" }}>
                  Col 2 (Left Yᵣ)
                </div>
                <div className="mt-1 space-y-0.5 text-[var(--ink-primary)]">
                  <div className="flex justify-between">
                    <span className="text-[10px] text-[var(--ink-muted)]">world x:</span>
                    <span>{-math.s >= 0 ? `+${(-math.s).toFixed(2)}` : (-math.s).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px] text-[var(--ink-muted)]">world y:</span>
                    <span>{math.c >= 0 ? `+${math.c.toFixed(2)}` : math.c.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1 text-xs">
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                  <div className="font-sans text-[10px] text-[var(--ink-muted)]">Target in World</div>
                  <div className="font-semibold text-[var(--ink-primary)]">
                    ({coneWorld.x.toFixed(2)}, {coneWorld.y.toFixed(2)}) m
                  </div>
                </div>
                <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                  <div className="font-sans text-[10px] text-[var(--ink-muted)]">Target in Robot Frame</div>
                  <div className="font-semibold text-[var(--brand-accent)]">
                    ({math.localX.toFixed(2)}, {math.localY.toFixed(2)}) m
                  </div>
                </div>
              </div>
              <p className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-[11.5px] text-[var(--ink-secondary)]">
                →{" "}
                <strong className="text-[var(--ink-primary)]">
                  {Math.abs(math.localX) < 0.005
                    ? "0.00 m ahead/behind"
                    : math.localX >= 0
                    ? `${math.localX.toFixed(2)} m ahead of robot`
                    : `${Math.abs(math.localX).toFixed(2)} m behind robot`}
                </strong>
                ,{" "}
                <strong className="text-[var(--ink-primary)]">
                  {Math.abs(math.localY) < 0.005
                    ? "dead-center (0.00 m sideways)"
                    : math.localY >= 0
                    ? `${math.localY.toFixed(2)} m to its left`
                    : `${Math.abs(math.localY).toFixed(2)} m to its right`}
                </strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
