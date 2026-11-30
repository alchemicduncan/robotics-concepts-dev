"use client";

import { useId, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";

type RobotPreset = "arm" | "quadruped";
type ViewMode = "overlay" | "visual" | "collision";

const DEG = Math.PI / 180;

export function UrdfCapsuleSandbox() {
  const uid = useId();
  const [preset, setPreset] = useState<RobotPreset>("arm");
  const [linkLength, setLinkLength] = useState(0.42);
  const [capsuleRadius, setCapsuleRadius] = useState(0.055);
  const [visualOpacity, setVisualOpacity] = useState(0.75);
  const [viewMode, setViewMode] = useState<ViewMode>("overlay");
  const [jointBend, setJointBend] = useState(32);

  const effectiveVisualOpacity =
    viewMode === "visual" ? 1 : viewMode === "collision" ? 0.08 : visualOpacity;
  const effectiveCollisionOpacity =
    viewMode === "visual" ? 0 : viewMode === "collision" ? 0.95 : 0.72;

  const armGeometry = useMemo(() => {
    const scale = 175;
    const baseX = 115;
    const baseY = 232;
    const l1 = linkLength;
    const l2 = Number((linkLength * 0.85).toFixed(2));
    const t1 = (-70 + jointBend * 0.4) * DEG;
    const t2 = (jointBend + 22) * DEG;

    const j1 = { x: baseX, y: baseY - 26 };
    const j2 = {
      x: j1.x + l1 * scale * Math.cos(t1),
      y: j1.y + l1 * scale * Math.sin(t1),
    };
    const tip = {
      x: j2.x + l2 * scale * Math.cos(t1 + t2),
      y: j2.y + l2 * scale * Math.sin(t1 + t2),
    };
    const rPx = capsuleRadius * scale;

    return { baseX, baseY, j1, j2, tip, l1, l2, rPx, t1, t2 };
  }, [linkLength, capsuleRadius, jointBend]);

  const quadGeometry = useMemo(() => {
    const scale = 155;
    const bodyCx = 210;
    const bodyCy = 128;
    const bodyHalfW = Math.max(76, linkLength * 190);
    const bodyHalfH = 24;

    const thighLen = linkLength * 0.85;
    const shinLen = linkLength * 0.78;
    const rPx = capsuleRadius * scale;

    const hipAngle = (112 - jointBend * 0.35) * DEG;
    const kneeDelta = (-38 + jointBend * 0.5) * DEG;

    const legs = [
      { id: "rear", hipX: bodyCx - bodyHalfW * 0.72, hipY: bodyCy + 10 },
      { id: "rear-far", hipX: bodyCx - bodyHalfW * 0.56, hipY: bodyCy + 6, far: true },
      { id: "front", hipX: bodyCx + bodyHalfW * 0.72, hipY: bodyCy + 10 },
      { id: "front-far", hipX: bodyCx + bodyHalfW * 0.56, hipY: bodyCy + 6, far: true },
    ].map((leg) => {
      const a1 = leg.far ? hipAngle + 0.14 : hipAngle;
      const a2 = a1 + (leg.far ? kneeDelta - 0.1 : kneeDelta);
      const kneeX = leg.hipX + thighLen * scale * Math.cos(a1);
      const kneeY = leg.hipY + thighLen * scale * Math.sin(a1);
      const footX = kneeX + shinLen * scale * Math.cos(a2);
      const footY = kneeY + shinLen * scale * Math.sin(a2);
      return { ...leg, kneeX, kneeY, footX, footY };
    });

    return { bodyCx, bodyCy, bodyHalfW, bodyHalfH, rPx, thighLen, shinLen, legs };
  }, [linkLength, capsuleRadius, jointBend]);

  const counts = useMemo(() => {
    if (preset === "arm") {
      return {
        links: 4,
        joints: 3,
        capsules: 2,
        spheres: 2,
        boxes: 2,
        totalPrimitives: 6,
        visualTriangles: "42,800",
      };
    }
    return {
      links: 13,
      joints: 12,
      capsules: 8,
      spheres: 4,
      boxes: 1,
      totalPrimitives: 13,
      visualTriangles: "96,400",
    };
  }, [preset]);

  const urdfSnippet = useMemo(() => {
    const r = capsuleRadius.toFixed(3);
    const l1 = linkLength.toFixed(2);
    if (preset === "arm") {
      const l2 = (linkLength * 0.85).toFixed(2);
      return `<robot name="planar_manipulator">
  <!-- rpy = roll-pitch-yaw angles (radians) | effort = max motor torque (N·m) -->
  <link name="base_link">
    <visual><geometry><mesh filename="meshes/base.stl"/></geometry></visual>
    <collision><geometry><box size="0.18 0.18 0.12"/></geometry></collision>
  </link>
  <joint name="shoulder_pitch" type="revolute">
    <parent link="base_link"/>
    <child link="upper_arm"/>
    <origin xyz="0 0 0.12" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
    <limit lower="-2.40" upper="2.40" effort="85" velocity="3.2"/>
  </joint>
  <link name="upper_arm">
    <visual><geometry><mesh filename="meshes/upper_arm.obj"/></geometry></visual>
    <collision>
      <origin xyz="${(linkLength / 2).toFixed(3)} 0 0" rpy="0 1.5708 0"/>
      <geometry><cylinder length="${l1}" radius="${r}"/></geometry>
    </collision>
  </link>
  <joint name="elbow_pitch" type="revolute">
    <parent link="upper_arm"/>
    <child link="forearm"/>
    <origin xyz="${l1} 0 0" rpy="0 0 0"/>
    <limit lower="-2.60" upper="2.60" effort="55" velocity="4.0"/>
  </joint>
  <link name="forearm">
    <collision>
      <origin xyz="${(Number(l2) / 2).toFixed(3)} 0 0" rpy="0 1.5708 0"/>
      <geometry><cylinder length="${l2}" radius="${r}"/></geometry>
    </collision>
  </link>
</robot>`;
    }

    const thigh = (linkLength * 0.85).toFixed(2);
    const shin = (linkLength * 0.78).toFixed(2);
    return `<robot name="branched_quadruped">
  <!-- rpy = roll-pitch-yaw angles (radians) | effort = max motor torque (N·m) -->
  <link name="torso">
    <visual><geometry><mesh filename="meshes/torso_shell.obj"/></geometry></visual>
    <collision><geometry><box size="${(linkLength * 1.35).toFixed(2)} 0.28 0.14"/></geometry></collision>
  </link>
  <!-- Branch 1 of 4: Front-Left Leg -->
  <joint name="fl_hip_pitch" type="revolute">
    <parent link="torso"/>
    <child link="fl_thigh"/>
    <origin xyz="${(linkLength * 0.52).toFixed(2)} 0.14 0" rpy="0 0 0"/>
    <limit lower="-1.40" upper="2.10" effort="48" velocity="8.5"/>
  </joint>
  <link name="fl_thigh">
    <collision>
      <origin xyz="0 0 -${(Number(thigh) / 2).toFixed(3)}"/>
      <geometry><cylinder length="${thigh}" radius="${r}"/></geometry>
    </collision>
  </link>
  <joint name="fl_knee" type="revolute">
    <parent link="fl_thigh"/>
    <child link="fl_shin"/>
    <origin xyz="0 0 -${thigh}" rpy="0 0 0"/>
  </joint>
  <link name="fl_shin">
    <collision>
      <origin xyz="0 0 -${(Number(shin) / 2).toFixed(3)}"/>
      <geometry><cylinder length="${shin}" radius="${r}"/></geometry>
    </collision>
  </link>
  <joint name="fl_ankle" type="fixed">
    <parent link="fl_shin"/>
    <child link="fl_foot"/>
    <origin xyz="0 0 -${shin}" rpy="0 0 0"/>
  </joint>
  <link name="fl_foot">
    <collision><geometry><sphere radius="${(capsuleRadius * 1.15).toFixed(3)}"/></geometry></collision>
  </link>
</robot>`;
  }, [preset, linkLength, capsuleRadius]);

  const reset = () => {
    setLinkLength(0.42);
    setCapsuleRadius(0.055);
    setVisualOpacity(0.75);
    setViewMode("overlay");
    setJointBend(32);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
            URDF (XML Robot Skeleton &amp; Hitboxes)
          </span>
          <div
            role="group"
            aria-label="Robot kinematic tree preset"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
          >
            {(
              [
                { id: "arm", label: "Articulated Arm" },
                { id: "quadruped", label: "4-Legged Robot Dog (Branched Tree)" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                aria-pressed={preset === item.id}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  preset === item.id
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
            aria-label="Geometry visibility mode"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 text-xs"
          >
            {(
              [
                { id: "overlay", label: "Both (Overlay)" },
                { id: "visual", label: "3D Shell (Visual Mesh)" },
                { id: "collision", label: "Hitboxes Only (Collision)" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                aria-pressed={viewMode === m.id}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  viewMode === m.id
                    ? "bg-[var(--ink-primary)] text-[var(--surface-card)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {m.label}
              </button>
            ))}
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

      {/* Prominent Takeaway Banner */}
      <div className="border-b border-[var(--border-subtle)] bg-emerald-500/10 px-4 py-2 text-xs text-[var(--ink-primary)]">
        <strong>Why separate Visual vs. Collision?</strong> Physics engines test{" "}
        <strong className="font-mono text-[var(--brand-accent)]">
          {counts.totalPrimitives} simple capsules/boxes
        </strong>{" "}
        instead of{" "}
        <strong className="font-mono">{counts.visualTriangles} visual mesh triangles</strong>{" "}
        — making collision checks <strong>~7,000× faster</strong> at 1,000 Hz!
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* SVG Inspector Canvas */}
        <div className="bg-engineering-grid p-3 lg:col-span-6 flex flex-col justify-between">
          <svg
            viewBox="0 0 420 280"
            className="h-[260px] w-full select-none"
            role="img"
            aria-label="Robot kinematic tree preview showing visual mesh silhouette and simplified collision capsules"
          >
            {/* Floor reference */}
            <line
              x1={24}
              y1={242}
              x2={396}
              y2={242}
              stroke="var(--border-subtle)"
              strokeWidth={1.5}
            />
            <line
              x1={42}
              y1={242}
              x2={78}
              y2={242}
              stroke="var(--axis-x)"
              strokeWidth={2}
            />
            <line
              x1={42}
              y1={242}
              x2={42}
              y2={206}
              stroke="var(--axis-y)"
              strokeWidth={2}
            />
            <text x={82} y={245} fontSize={9} fill="var(--axis-x)" className="font-mono">
              X
            </text>
            <text x={38} y={200} fontSize={9} fill="var(--axis-y)" className="font-mono">
              Z
            </text>

            {preset === "arm" ? (
              <g>
                {/* Visual CAD Silhouette */}
                <g opacity={effectiveVisualOpacity}>
                  {/* Pedestal base */}
                  <path
                    d={`M ${armGeometry.baseX - 30} 242 L ${armGeometry.baseX - 24} 214 L ${armGeometry.baseX + 24} 214 L ${armGeometry.baseX + 30} 242 Z`}
                    fill="var(--surface-subtle)"
                    stroke="var(--ink-primary)"
                    strokeWidth={1.8}
                  />
                  {/* Upper arm tapered CAD housing */}
                  <line
                    x1={armGeometry.j1.x}
                    y1={armGeometry.j1.y}
                    x2={armGeometry.j2.x}
                    y2={armGeometry.j2.y}
                    stroke="var(--ink-primary)"
                    strokeWidth={20}
                    strokeLinecap="round"
                    opacity={0.28}
                  />
                  <line
                    x1={armGeometry.j1.x}
                    y1={armGeometry.j1.y}
                    x2={armGeometry.j2.x}
                    y2={armGeometry.j2.y}
                    stroke="var(--ink-primary)"
                    strokeWidth={12}
                    strokeLinecap="butt"
                  />
                  {/* Forearm CAD housing */}
                  <line
                    x1={armGeometry.j2.x}
                    y1={armGeometry.j2.y}
                    x2={armGeometry.tip.x}
                    y2={armGeometry.tip.y}
                    stroke="var(--ink-primary)"
                    strokeWidth={15}
                    strokeLinecap="round"
                    opacity={0.28}
                  />
                  <line
                    x1={armGeometry.j2.x}
                    y1={armGeometry.j2.y}
                    x2={armGeometry.tip.x}
                    y2={armGeometry.tip.y}
                    stroke="var(--ink-primary)"
                    strokeWidth={9}
                  />
                  {/* Detailed parallel gripper jaws */}
                  <g
                    transform={`translate(${armGeometry.tip.x}, ${armGeometry.tip.y}) rotate(${((armGeometry.t1 + armGeometry.t2) * 180) / Math.PI})`}
                  >
                    <rect
                      x={0}
                      y={-11}
                      width={12}
                      height={22}
                      rx={3}
                      fill="var(--surface-card)"
                      stroke="var(--ink-primary)"
                      strokeWidth={1.5}
                    />
                    <path
                      d="M 12 -9 L 28 -9 L 28 -5 L 12 -5 Z M 12 5 L 28 5 L 28 9 L 12 9 Z"
                      fill="var(--ink-secondary)"
                    />
                  </g>
                  {/* Servo caps */}
                  <circle cx={armGeometry.j1.x} cy={armGeometry.j1.y} r={11} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2} />
                  <circle cx={armGeometry.j2.x} cy={armGeometry.j2.y} r={9} fill="var(--surface-card)" stroke="var(--ink-primary)" strokeWidth={2} />
                </g>

                {/* Collision Primitives Overlay */}
                {effectiveCollisionOpacity > 0 && (
                  <g opacity={effectiveCollisionOpacity}>
                    {/* Base box */}
                    <rect
                      x={armGeometry.baseX - 32}
                      y={210}
                      width={64}
                      height={32}
                      rx={2}
                      fill="var(--brand-accent)"
                      fillOpacity={0.18}
                      stroke="var(--brand-accent)"
                      strokeWidth={1.8}
                      strokeDasharray="4 2"
                    />
                    {/* Upper arm capsule */}
                    <line
                      x1={armGeometry.j1.x}
                      y1={armGeometry.j1.y}
                      x2={armGeometry.j2.x}
                      y2={armGeometry.j2.y}
                      stroke="var(--brand-accent)"
                      strokeOpacity={0.22}
                      strokeWidth={armGeometry.rPx * 2}
                      strokeLinecap="round"
                    />
                    <line
                      x1={armGeometry.j1.x}
                      y1={armGeometry.j1.y}
                      x2={armGeometry.j2.x}
                      y2={armGeometry.j2.y}
                      stroke="var(--brand-accent)"
                      strokeWidth={1.6}
                      strokeDasharray="3 3"
                    />
                    {/* Forearm capsule */}
                    <line
                      x1={armGeometry.j2.x}
                      y1={armGeometry.j2.y}
                      x2={armGeometry.tip.x}
                      y2={armGeometry.tip.y}
                      stroke="var(--axis-y)"
                      strokeOpacity={0.22}
                      strokeWidth={armGeometry.rPx * 2}
                      strokeLinecap="round"
                    />
                    {/* Wrist + Gripper collision sphere & box */}
                    <circle
                      cx={armGeometry.tip.x}
                      cy={armGeometry.tip.y}
                      r={armGeometry.rPx * 1.15}
                      fill="var(--axis-x)"
                      fillOpacity={0.15}
                      stroke="var(--axis-x)"
                      strokeWidth={1.6}
                      strokeDasharray="3 2"
                    />
                  </g>
                )}
              </g>
            ) : (
              <g>
                {/* Branched Quadruped Visual Silhouette */}
                <g opacity={effectiveVisualOpacity}>
                  {/* Far legs */}
                  {quadGeometry.legs
                    .filter((l) => l.far)
                    .map((leg) => (
                      <g key={leg.id} opacity={0.45}>
                        <line
                          x1={leg.hipX}
                          y1={leg.hipY}
                          x2={leg.kneeX}
                          y2={leg.kneeY}
                          stroke="var(--ink-secondary)"
                          strokeWidth={10}
                          strokeLinecap="round"
                        />
                        <line
                          x1={leg.kneeX}
                          y1={leg.kneeY}
                          x2={leg.footX}
                          y2={leg.footY}
                          stroke="var(--ink-secondary)"
                          strokeWidth={7}
                          strokeLinecap="round"
                        />
                      </g>
                    ))}
                  {/* Torso chassis with sensor head */}
                  <rect
                    x={quadGeometry.bodyCx - quadGeometry.bodyHalfW}
                    y={quadGeometry.bodyCy - quadGeometry.bodyHalfH}
                    width={quadGeometry.bodyHalfW * 2}
                    height={quadGeometry.bodyHalfH * 2}
                    rx={12}
                    fill="var(--surface-subtle)"
                    stroke="var(--ink-primary)"
                    strokeWidth={2}
                  />
                  {/* LiDAR dome & camera visor */}
                  <rect
                    x={quadGeometry.bodyCx - 16}
                    y={quadGeometry.bodyCy - quadGeometry.bodyHalfH - 11}
                    width={32}
                    height={11}
                    rx={4}
                    fill="var(--ink-primary)"
                  />
                  <rect
                    x={quadGeometry.bodyCx + quadGeometry.bodyHalfW - 6}
                    y={quadGeometry.bodyCy - 9}
                    width={12}
                    height={18}
                    rx={4}
                    fill="var(--brand-accent)"
                    opacity={0.7}
                  />
                  {/* Near legs */}
                  {quadGeometry.legs
                    .filter((l) => !l.far)
                    .map((leg) => (
                      <g key={leg.id}>
                        <line
                          x1={leg.hipX}
                          y1={leg.hipY}
                          x2={leg.kneeX}
                          y2={leg.kneeY}
                          stroke="var(--ink-primary)"
                          strokeWidth={12}
                          strokeLinecap="round"
                        />
                        <line
                          x1={leg.kneeX}
                          y1={leg.kneeY}
                          x2={leg.footX}
                          y2={leg.footY}
                          stroke="var(--ink-primary)"
                          strokeWidth={8}
                          strokeLinecap="round"
                        />
                        <circle
                          cx={leg.hipX}
                          cy={leg.hipY}
                          r={8}
                          fill="var(--surface-card)"
                          stroke="var(--ink-primary)"
                          strokeWidth={1.8}
                        />
                        <circle
                          cx={leg.kneeX}
                          cy={leg.kneeY}
                          r={6}
                          fill="var(--surface-card)"
                          stroke="var(--ink-primary)"
                          strokeWidth={1.6}
                        />
                      </g>
                    ))}
                </g>

                {/* Quadruped Collision Primitives */}
                {effectiveCollisionOpacity > 0 && (
                  <g opacity={effectiveCollisionOpacity}>
                    {/* Torso box */}
                    <rect
                      x={quadGeometry.bodyCx - quadGeometry.bodyHalfW - 4}
                      y={quadGeometry.bodyCy - quadGeometry.bodyHalfH - 4}
                      width={quadGeometry.bodyHalfW * 2 + 8}
                      height={quadGeometry.bodyHalfH * 2 + 8}
                      rx={4}
                      fill="var(--brand-accent)"
                      fillOpacity={0.14}
                      stroke="var(--brand-accent)"
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                    />
                    {quadGeometry.legs.map((leg) => (
                      <g key={`col-${leg.id}`} opacity={leg.far ? 0.5 : 1}>
                        <line
                          x1={leg.hipX}
                          y1={leg.hipY}
                          x2={leg.kneeX}
                          y2={leg.kneeY}
                          stroke="var(--axis-y)"
                          strokeOpacity={0.22}
                          strokeWidth={quadGeometry.rPx * 2}
                          strokeLinecap="round"
                        />
                        <line
                          x1={leg.kneeX}
                          y1={leg.kneeY}
                          x2={leg.footX}
                          y2={leg.footY}
                          stroke="var(--brand-accent)"
                          strokeOpacity={0.22}
                          strokeWidth={quadGeometry.rPx * 1.85}
                          strokeLinecap="round"
                        />
                        <circle
                          cx={leg.footX}
                          cy={leg.footY}
                          r={quadGeometry.rPx * 1.15}
                          fill="var(--axis-x)"
                          fillOpacity={0.22}
                          stroke="var(--axis-x)"
                          strokeWidth={1.4}
                        />
                      </g>
                    ))}
                  </g>
                )}
              </g>
            )}
          </svg>

          {/* Stats Footer */}
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1.5">
              <div className="text-[10px] text-[var(--ink-muted)]">Skeleton Tree</div>
              <div className="font-mono font-semibold text-[var(--ink-primary)]">
                {counts.links} links / {counts.joints} joints
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1.5">
              <div className="text-[10px] text-[var(--ink-muted)]">Physics Hitboxes</div>
              <div className="font-mono font-semibold text-[var(--brand-accent)]">
                {counts.totalPrimitives} simple shapes
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1.5">
              <div className="text-[10px] text-[var(--ink-muted)]">3D Visual Mesh</div>
              <div className="font-mono font-semibold text-[var(--ink-secondary)]">
                ~{counts.visualTriangles} tris
              </div>
            </div>
          </div>
        </div>

        {/* Sliders + Live URDF XML Panel */}
        <div className="flex flex-col justify-between gap-3 p-4 lg:col-span-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="text-xs">
              <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                <label htmlFor={`${uid}-link-len`}>
                  Link Length (<span className="font-mono">L</span>)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {linkLength.toFixed(2)} m
                </span>
              </div>
              <input
                id={`${uid}-link-len`}
                type="range"
                min={0.26}
                max={0.58}
                step={0.02}
                value={linkLength}
                onChange={(e) => setLinkLength(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="text-xs">
              <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                <label htmlFor={`${uid}-cap-rad`}>
                  Hitbox Capsule Radius (<span className="font-mono">r</span>)
                </label>
                <span className="font-mono text-[var(--brand-accent)]">
                  {capsuleRadius.toFixed(3)} m
                </span>
              </div>
              <input
                id={`${uid}-cap-rad`}
                type="range"
                min={0.025}
                max={0.095}
                step={0.005}
                value={capsuleRadius}
                onChange={(e) => setCapsuleRadius(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="text-xs">
              <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                <label htmlFor={`${uid}-vis-op`}>Visual Mesh Opacity</label>
                <span className="font-mono text-[var(--ink-secondary)]">
                  {Math.round(effectiveVisualOpacity * 100)}%
                </span>
              </div>
              <input
                id={`${uid}-vis-op`}
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={visualOpacity}
                disabled={viewMode !== "overlay"}
                onChange={(e) => setVisualOpacity(Number(e.target.value))}
                className="w-full cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              />
            </div>

            <div className="text-xs">
              <div className="mb-1 flex justify-between font-medium text-[var(--ink-primary)]">
                <label htmlFor={`${uid}-joint-bend`}>
                  Joint Pose Angle (<span className="font-mono">θ</span>)
                </label>
                <span className="font-mono text-[var(--ink-secondary)]">
                  {jointBend}°
                </span>
              </div>
              <input
                id={`${uid}-joint-bend`}
                type="range"
                min={-30}
                max={75}
                step={2}
                value={jointBend}
                onChange={(e) => setJointBend(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-xs">
              <span
                id={`${uid}-urdf-caption`}
                className="font-semibold text-[var(--ink-primary)]"
              >
                Live URDF XML Snippet (Skeleton &amp; Hitboxes)
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {counts.capsules} capsules · {counts.spheres} spheres ·{" "}
                {counts.boxes} {counts.boxes === 1 ? "box" : "boxes"}
              </span>
            </div>
            <pre
              tabIndex={0}
              role="region"
              aria-labelledby={`${uid}-urdf-caption`}
              className="max-h-[210px] overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-[11px] leading-relaxed text-[var(--ink-primary)]"
            >
              <code>{urdfSnippet}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
