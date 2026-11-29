"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Shuffle } from "lucide-react";

type ViewFrame = "world" | "base" | "tool";

const DEG_TO_RAD = Math.PI / 180;

export function KinematicsFrameSandbox({ compact = false }: { compact?: boolean }) {
  const [threeLink, setThreeLink] = useState(false);
  const [theta1, setTheta1] = useState(34);
  const [theta2, setTheta2] = useState(-48);
  const [theta3, setTheta3] = useState(28);
  const [link1, setLink1] = useState(1.1);
  const [link2, setLink2] = useState(0.85);
  const [link3, setLink3] = useState(0.55);
  const [pov, setPov] = useState<ViewFrame>("world");
  const [showWorkspace, setShowWorkspace] = useState(true);
  const [showLocalAxes, setShowLocalAxes] = useState(true);
  const [showTriangles, setShowTriangles] = useState(false);

  const kinematics = useMemo(() => {
    const r1 = theta1 * DEG_TO_RAD;
    const r12 = (theta1 + theta2) * DEG_TO_RAD;
    const r123 = (theta1 + theta2 + theta3) * DEG_TO_RAD;

    const baseOffset = { x: 0.35, y: 0.25 };
    const elbow = {
      x: baseOffset.x + link1 * Math.cos(r1),
      y: baseOffset.y + link1 * Math.sin(r1),
    };
    const wrist = {
      x: elbow.x + link2 * Math.cos(r12),
      y: elbow.y + link2 * Math.sin(r12),
    };
    const tool = threeLink
      ? {
          x: wrist.x + link3 * Math.cos(r123),
          y: wrist.y + link3 * Math.sin(r123),
        }
      : wrist;

    const relTool = {
      x: tool.x - baseOffset.x,
      y: tool.y - baseOffset.y,
    };

    const phiDeg = threeLink ? theta1 + theta2 + theta3 : theta1 + theta2;
    const endRad = threeLink ? r123 : r12;
    const maxReach = threeLink ? link1 + link2 + link3 : link1 + link2;
    const minReach = threeLink
      ? Math.max(
          0,
          link1 - link2 - link3,
          link2 - link1 - link3,
          link3 - link1 - link2
        )
      : Math.abs(link1 - link2);

    return {
      r1,
      r12,
      r123,
      endRad,
      baseOffset,
      elbow,
      wrist,
      tool,
      relTool,
      phiDeg,
      maxReach,
      minReach,
    };
  }, [threeLink, theta1, theta2, theta3, link1, link2, link3]);

  const handleReset = () => {
    setTheta1(34);
    setTheta2(-48);
    setTheta3(28);
    setLink1(1.1);
    setLink2(0.85);
    setLink3(0.55);
    setPov("world");
  };

  const handleRandomize = () => {
    setTheta1(Math.round(-120 + Math.random() * 240));
    setTheta2(Math.round(-135 + Math.random() * 270));
    if (threeLink) {
      setTheta3(Math.round(-120 + Math.random() * 240));
    }
  };

  const scale = 72;
  const cx = 210;
  const cy = 180;

  const cameraTransform = useMemo(() => {
    if (pov === "world") return `translate(${cx}, ${cy})`;
    if (pov === "base") {
      return `translate(${cx - kinematics.baseOffset.x * scale}, ${
        cy + kinematics.baseOffset.y * scale
      })`;
    }
    const tx = kinematics.tool.x * scale;
    const ty = -kinematics.tool.y * scale;
    return `translate(${cx}, ${cy}) rotate(${kinematics.phiDeg}) translate(${-tx}, ${-ty})`;
  }, [pov, kinematics, scale]);

  const toSvg = (pt: { x: number; y: number }) => ({
    x: pt.x * scale,
    y: -pt.y * scale,
  });

  const baseSvg = toSvg(kinematics.baseOffset);
  const elbowSvg = toSvg(kinematics.elbow);
  const wristSvg = toSvg(kinematics.wrist);
  const toolSvg = toSvg(kinematics.tool);

  const cosPhi = Math.cos(kinematics.endRad);
  const sinPhi = Math.sin(kinematics.endRad);

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
            Interactive Sandbox · {threeLink ? "3-Link" : "2-Link"} Planar FK &amp; Frame Switcher
          </span>
          <div
            role="group"
            aria-label="Arm link count"
            className="ml-1 inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => setThreeLink(false)}
              aria-pressed={!threeLink}
              className={`rounded px-2 py-0.5 font-medium ${
                !threeLink
                  ? "bg-[var(--brand-accent)] text-white"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              2-Link
            </button>
            <button
              type="button"
              onClick={() => setThreeLink(true)}
              aria-pressed={threeLink}
              className={`rounded px-2 py-0.5 font-medium ${
                threeLink
                  ? "bg-[var(--brand-accent)] text-white"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              3-Link
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Pose
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div
        className={`grid ${
          compact ? "lg:grid-cols-12" : "lg:grid-cols-12"
        } divide-y lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]`}
      >
        {/* Interactive SVG Viewport */}
        <div className="relative bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div
              role="group"
              aria-label="Point of view coordinate frame"
              className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
            >
              {(
                [
                  { id: "world", label: "World Frame" },
                  { id: "base", label: "Base Frame" },
                  { id: "tool", label: "Tool Frame" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPov(option.id)}
                  aria-pressed={pov === option.id}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    pov === option.id
                      ? "bg-[var(--brand-accent)] text-white"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--axis-x)]" />X
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--axis-y)]" />Y
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 420 340"
            className="h-[290px] w-full select-none sm:h-[320px]"
            role="img"
            aria-label={`${threeLink ? "3-link" : "2-link"} planar robot arm viewed from ${pov} frame`}
          >
            <g transform={cameraTransform}>
              {/* World grid lines */}
              {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
                <g key={i} opacity={i === 0 ? 0.35 : 0.14}>
                  <line
                    x1={i * scale}
                    y1={-320}
                    x2={i * scale}
                    y2={320}
                    stroke="currentColor"
                    strokeWidth={i === 0 ? 1.2 : 0.8}
                  />
                  <line
                    x1={-320}
                    y1={i * scale}
                    x2={320}
                    y2={i * scale}
                    stroke="currentColor"
                    strokeWidth={i === 0 ? 1.2 : 0.8}
                  />
                </g>
              ))}

              {/* World Frame Origin Axes */}
              <g>
                <line x1={0} y1={0} x2={34} y2={0} stroke="var(--axis-x)" strokeWidth={2} />
                <line x1={0} y1={0} x2={0} y2={-34} stroke="var(--axis-y)" strokeWidth={2} />
                <circle cx={0} cy={0} r={3} fill="var(--ink-muted)" />
                <text x={6} y={14} fontSize={10} fill="var(--ink-muted)" className="font-mono">
                  W(0,0)
                </text>
              </g>

              {/* Reachable Workspace Annulus */}
              {showWorkspace && (
                <g opacity={0.18}>
                  <circle
                    cx={baseSvg.x}
                    cy={baseSvg.y}
                    r={kinematics.maxReach * scale}
                    fill="var(--brand-accent)"
                    fillOpacity={0.25}
                    stroke="var(--brand-accent)"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />
                  {kinematics.minReach > 0.05 && (
                    <circle
                      cx={baseSvg.x}
                      cy={baseSvg.y}
                      r={kinematics.minReach * scale}
                      fill="var(--surface-page)"
                      stroke="var(--brand-accent)"
                      strokeWidth={1}
                      strokeDasharray="3 3"
                    />
                  )}
                </g>
              )}

              {/* Right-Triangle Projection Legs */}
              {showTriangles && (
                <g opacity={0.85}>
                  {/* Link 1 triangle: base -> (elbow.x, base.y) -> elbow */}
                  <line
                    x1={baseSvg.x}
                    y1={baseSvg.y}
                    x2={elbowSvg.x}
                    y2={baseSvg.y}
                    stroke="var(--axis-x)"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={elbowSvg.x}
                    y1={baseSvg.y}
                    x2={elbowSvg.x}
                    y2={elbowSvg.y}
                    stroke="var(--axis-y)"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                  {/* Link 2 triangle */}
                  <line
                    x1={elbowSvg.x}
                    y1={elbowSvg.y}
                    x2={wristSvg.x}
                    y2={elbowSvg.y}
                    stroke="var(--axis-x)"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={wristSvg.x}
                    y1={elbowSvg.y}
                    x2={wristSvg.x}
                    y2={wristSvg.y}
                    stroke="var(--axis-y)"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                  {/* Link 3 triangle if enabled */}
                  {threeLink && (
                    <>
                      <line
                        x1={wristSvg.x}
                        y1={wristSvg.y}
                        x2={toolSvg.x}
                        y2={wristSvg.y}
                        stroke="var(--axis-x)"
                        strokeWidth={1.6}
                        strokeDasharray="4 3"
                      />
                      <line
                        x1={toolSvg.x}
                        y1={wristSvg.y}
                        x2={toolSvg.x}
                        y2={toolSvg.y}
                        stroke="var(--axis-y)"
                        strokeWidth={1.6}
                        strokeDasharray="4 3"
                      />
                    </>
                  )}
                </g>
              )}

              {/* Links */}
              <line
                x1={baseSvg.x}
                y1={baseSvg.y}
                x2={elbowSvg.x}
                y2={elbowSvg.y}
                stroke="var(--ink-primary)"
                strokeWidth={7}
                strokeLinecap="round"
                opacity={0.85}
              />
              <line
                x1={elbowSvg.x}
                y1={elbowSvg.y}
                x2={wristSvg.x}
                y2={wristSvg.y}
                stroke="var(--brand-accent)"
                strokeWidth={5.5}
                strokeLinecap="round"
              />
              {threeLink && (
                <line
                  x1={wristSvg.x}
                  y1={wristSvg.y}
                  x2={toolSvg.x}
                  y2={toolSvg.y}
                  stroke="#059669"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                />
              )}

              {/* Local Frame Axes */}
              {showLocalAxes && (
                <>
                  <g transform={`translate(${baseSvg.x}, ${baseSvg.y})`}>
                    <line x1={0} y1={0} x2={24} y2={0} stroke="var(--axis-x)" strokeWidth={1.8} />
                    <line x1={0} y1={0} x2={0} y2={-24} stroke="var(--axis-y)" strokeWidth={1.8} />
                  </g>
                  <g transform={`translate(${elbowSvg.x}, ${elbowSvg.y}) rotate(${-theta1})`}>
                    <line x1={0} y1={0} x2={22} y2={0} stroke="var(--axis-x)" strokeWidth={1.8} />
                    <line x1={0} y1={0} x2={0} y2={-22} stroke="var(--axis-y)" strokeWidth={1.8} />
                  </g>
                  {threeLink && (
                    <g transform={`translate(${wristSvg.x}, ${wristSvg.y}) rotate(${-(theta1 + theta2)})`}>
                      <line x1={0} y1={0} x2={20} y2={0} stroke="var(--axis-x)" strokeWidth={1.8} />
                      <line x1={0} y1={0} x2={0} y2={-20} stroke="var(--axis-y)" strokeWidth={1.8} />
                    </g>
                  )}
                  <g transform={`translate(${toolSvg.x}, ${toolSvg.y}) rotate(${-kinematics.phiDeg})`}>
                    <line x1={0} y1={0} x2={28} y2={0} stroke="var(--axis-x)" strokeWidth={2.2} />
                    <line x1={0} y1={0} x2={0} y2={-28} stroke="var(--axis-y)" strokeWidth={2.2} />
                  </g>
                </>
              )}

              {/* Joints */}
              <circle cx={baseSvg.x} cy={baseSvg.y} r={7} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.5} />
              <circle cx={elbowSvg.x} cy={elbowSvg.y} r={5.5} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2.2} />
              {threeLink && (
                <circle cx={wristSvg.x} cy={wristSvg.y} r={5} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2} />
              )}
              <circle cx={toolSvg.x} cy={toolSvg.y} r={5.5} fill="var(--brand-accent)" stroke="var(--surface-card)" strokeWidth={2} />
            </g>
          </svg>

          <p className="text-xs text-[var(--ink-muted)]">
            Try switching to <strong className="text-[var(--ink-primary)]">Tool Frame</strong>{" "}
            and dragging <span className="font-mono">θ₁</span>, or toggle{" "}
            <strong className="text-[var(--ink-primary)]">Triangle projections</strong>{" "}
            to see how each link contributes{" "}
            <span className="font-mono">L·cos</span> and{" "}
            <span className="font-mono">L·sin</span>.
          </p>
        </div>

        {/* Controls & Live Transform Readout */}
        <div className="flex flex-col justify-between gap-4 p-4 lg:col-span-5">
          <div className="space-y-3.5">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="slider-theta1" className="font-medium text-[var(--ink-primary)]">
                  Joint 1 Angle (<span className="font-mono">θ₁</span>)
                </label>
                <span className="font-mono text-[var(--ink-secondary)]">{theta1}°</span>
              </div>
              <input id="slider-theta1" type="range" min={-180} max={180} value={theta1} onChange={(e) => setTheta1(Number(e.target.value))} className="w-full cursor-pointer" />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="slider-theta2" className="font-medium text-[var(--ink-primary)]">
                  Joint 2 Angle (<span className="font-mono">θ₂</span>)
                </label>
                <span className="font-mono text-[var(--ink-secondary)]">{theta2}°</span>
              </div>
              <input id="slider-theta2" type="range" min={-165} max={165} value={theta2} onChange={(e) => setTheta2(Number(e.target.value))} className="w-full cursor-pointer" />
            </div>

            {threeLink && (
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label htmlFor="slider-theta3" className="font-medium text-[var(--ink-primary)]">
                    Joint 3 Angle (<span className="font-mono">θ₃</span>)
                  </label>
                  <span className="font-mono text-[var(--ink-secondary)]">{theta3}°</span>
                </div>
                <input id="slider-theta3" type="range" min={-165} max={165} value={theta3} onChange={(e) => setTheta3(Number(e.target.value))} className="w-full cursor-pointer" />
              </div>
            )}

            <div className={`grid gap-3 ${threeLink ? "grid-cols-3" : "grid-cols-2"}`}>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label htmlFor="slider-l1" className="text-[var(--ink-secondary)]">L₁</label>
                  <span className="font-mono text-[var(--ink-muted)]">{link1.toFixed(2)}m</span>
                </div>
                <input id="slider-l1" type="range" min={0.5} max={1.4} step={0.05} value={link1} onChange={(e) => setLink1(Number(e.target.value))} className="w-full cursor-pointer" />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label htmlFor="slider-l2" className="text-[var(--ink-secondary)]">L₂</label>
                  <span className="font-mono text-[var(--ink-muted)]">{link2.toFixed(2)}m</span>
                </div>
                <input id="slider-l2" type="range" min={0.4} max={1.2} step={0.05} value={link2} onChange={(e) => setLink2(Number(e.target.value))} className="w-full cursor-pointer" />
              </div>
              {threeLink && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label htmlFor="slider-l3" className="text-[var(--ink-secondary)]">L₃</label>
                    <span className="font-mono text-[var(--ink-muted)]">{link3.toFixed(2)}m</span>
                  </div>
                  <input id="slider-l3" type="range" min={0.3} max={0.9} step={0.05} value={link3} onChange={(e) => setLink3(Number(e.target.value))} className="w-full cursor-pointer" />
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)]">
                <input type="checkbox" checked={showWorkspace} onChange={(e) => setShowWorkspace(e.target.checked)} />
                <span>Workspace</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)]">
                <input type="checkbox" checked={showLocalAxes} onChange={(e) => setShowLocalAxes(e.target.checked)} />
                <span>Local axes</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)]">
                <input type="checkbox" checked={showTriangles} onChange={(e) => setShowTriangles(e.target.checked)} />
                <span>Triangle projections</span>
              </label>
            </div>
          </div>

          {/* Live SE(2) Readout */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-xs">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span>End-Effector in Base Frame</span>
              <span>SE(2) Matrix</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pb-2.5 text-center border-b border-[var(--border-subtle)]">
              <div className="rounded bg-[var(--surface-card)] px-2 py-1">
                <div className="text-[10px] text-[var(--ink-muted)]">x</div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {kinematics.relTool.x.toFixed(2)}m
                </div>
              </div>
              <div className="rounded bg-[var(--surface-card)] px-2 py-1">
                <div className="text-[10px] text-[var(--ink-muted)]">y</div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {kinematics.relTool.y.toFixed(2)}m
                </div>
              </div>
              <div className="rounded bg-[var(--surface-card)] px-2 py-1">
                <div className="text-[10px] text-[var(--ink-muted)]">φ</div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {kinematics.phiDeg}°
                </div>
              </div>
            </div>
            <pre className="mt-2.5 overflow-x-auto text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              {`${threeLink ? "T₀³" : "T₀²"} = [ ${cosPhi.toFixed(2).padStart(5)}  ${(-sinPhi)
                .toFixed(2)
                .padStart(5)}  ${kinematics.relTool.x.toFixed(2).padStart(5)} ]
      [ ${sinPhi.toFixed(2).padStart(5)}  ${cosPhi
                .toFixed(2)
                .padStart(5)}  ${kinematics.relTool.y.toFixed(2).padStart(5)} ]
      [  0.00   0.00   1.00 ]`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
