"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Shuffle, Sparkles, StepForward } from "lucide-react";

const DEG = Math.PI / 180;
const NUM_PARTICLES = 80;
const NUM_RAYS = 8;

interface Vec2 {
  x: number;
  y: number;
}

interface Pose {
  x: number;
  y: number;
  theta: number;
}

interface Particle {
  x: number;
  y: number;
  theta: number;
  weight: number;
}

// Closed 12-vertex boundary of the symmetric 2-corridor floorplan with an asymmetric alcove
const FLOORPLAN_POLY: Vec2[] = [
  { x: 0.4, y: 0.6 },
  { x: 9.4, y: 0.6 },
  { x: 9.4, y: 2.2 },
  { x: 2.0, y: 2.2 },
  { x: 2.0, y: 3.8 },
  { x: 7.4, y: 3.8 },
  { x: 7.4, y: 2.7 },
  { x: 9.0, y: 2.7 },
  { x: 9.0, y: 3.8 },
  { x: 9.4, y: 3.8 },
  { x: 9.4, y: 5.4 },
  { x: 0.4, y: 5.4 },
];

const PATROL_WAYPOINTS: Pose[] = [
  { x: 2.6, y: 4.6, theta: 0 },
  { x: 3.4, y: 4.6, theta: 0 },
  { x: 4.2, y: 4.6, theta: 0 },
  { x: 5.0, y: 4.6, theta: 0 },
  { x: 5.8, y: 4.6, theta: 0 },
  { x: 6.6, y: 4.6, theta: 0 },
  { x: 7.4, y: 4.6, theta: 0 },
  { x: 8.2, y: 4.6, theta: 0 },
  { x: 8.2, y: 3.9, theta: -Math.PI / 2 },
  { x: 8.2, y: 3.3, theta: -Math.PI / 2 },
  { x: 8.2, y: 4.6, theta: Math.PI / 2 },
  { x: 6.8, y: 4.6, theta: Math.PI },
  { x: 5.2, y: 4.6, theta: Math.PI },
  { x: 3.6, y: 4.6, theta: Math.PI },
  { x: 1.2, y: 4.6, theta: Math.PI },
  { x: 1.2, y: 3.0, theta: -Math.PI / 2 },
  { x: 1.2, y: 1.4, theta: -Math.PI / 2 },
  { x: 2.8, y: 1.4, theta: 0 },
  { x: 4.4, y: 1.4, theta: 0 },
  { x: 6.0, y: 1.4, theta: 0 },
  { x: 7.6, y: 1.4, theta: 0 },
  { x: 8.4, y: 1.4, theta: 0 },
  { x: 6.6, y: 1.4, theta: Math.PI },
  { x: 4.6, y: 1.4, theta: Math.PI },
  { x: 2.6, y: 1.4, theta: Math.PI },
  { x: 1.2, y: 1.4, theta: Math.PI },
  { x: 1.2, y: 3.2, theta: Math.PI / 2 },
  { x: 1.2, y: 4.6, theta: Math.PI / 2 },
];

const KIDNAP_TARGETS: Array<{ waypointIdx: number }> = [
  { waypointIdx: 18 }, // Bottom corridor facing East
  { waypointIdx: 22 }, // Bottom corridor facing West
  { waypointIdx: 9 }, // Top alcove
  { waypointIdx: 15 }, // Left spine
];

function nextRng(seed: number): [number, number] {
  const a = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a >>> 0];
}

function nextNormal(seed: number): [number, number] {
  const [u1Raw, s1] = nextRng(seed);
  const [u2, s2] = nextRng(s1);
  const u1 = Math.max(1e-7, u1Raw);
  return [Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2), s2];
}

function wrapAngle(rad: number) {
  let a = rad;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

function isFreeSpace(x: number, y: number, margin = 0.16) {
  const inSpine =
    x >= 0.4 + margin &&
    x <= 2.0 - margin &&
    y >= 0.6 + margin &&
    y <= 5.4 - margin;
  const inTop =
    x >= 2.0 - margin &&
    x <= 9.4 - margin &&
    y >= 3.8 + margin &&
    y <= 5.4 - margin;
  const inBot =
    x >= 2.0 - margin &&
    x <= 9.4 - margin &&
    y >= 0.6 + margin &&
    y <= 2.2 - margin;
  const inAlcove =
    x >= 7.4 + margin &&
    x <= 9.0 - margin &&
    y >= 2.7 + margin &&
    y <= 3.8 + margin;
  return inSpine || inTop || inBot || inAlcove;
}

function sampleFreePose(seed: number): [Pose, number] {
  let s = seed;
  for (let tries = 0; tries < 60; tries++) {
    const [rx, s1] = nextRng(s);
    const [ry, s2] = nextRng(s1);
    const [rt, s3] = nextRng(s2);
    s = s3;
    const x = 0.55 + rx * 8.7;
    const y = 0.75 + ry * 4.5;
    if (isFreeSpace(x, y)) {
      const headings = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
      const baseH = headings[Math.floor(rt * headings.length)];
      const [jitter, s4] = nextRng(s);
      s = s4;
      return [{ x, y, theta: wrapAngle(baseH + (jitter - 0.5) * 0.25) }, s];
    }
  }
  return [{ x: 1.2, y: 3.0, theta: 0 }, s];
}

function castRay(ox: number, oy: number, angle: number, maxRange = 10): number {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let bestT = maxRange;

  for (let i = 0; i < FLOORPLAN_POLY.length; i++) {
    const a = FLOORPLAN_POLY[i];
    const b = FLOORPLAN_POLY[(i + 1) % FLOORPLAN_POLY.length];
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-8) continue;

    const qpx = a.x - ox;
    const qpy = a.y - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;

    if (t >= 0 && t < bestT && u >= -1e-6 && u <= 1 + 1e-6) {
      bestT = t;
    }
  }
  return bestT;
}

function senseLidar(pose: Pose): number[] {
  const ranges: number[] = [];
  for (let i = 0; i < NUM_RAYS; i++) {
    const beamAngle = pose.theta + (i / NUM_RAYS) * 2 * Math.PI;
    ranges.push(castRay(pose.x, pose.y, beamAngle));
  }
  return ranges;
}

interface PfState {
  waypointIdx: number;
  truePose: Pose;
  particles: Particle[];
  rngSeed: number;
  lastAvgLikelihood: number;
  stepCount: number;
  kidnappedFlag: boolean;
  lastScan: number[];
}

function createInitialPfState(): PfState {
  let seed = 90210;
  const particles: Particle[] = [];
  for (let i = 0; i < NUM_PARTICLES; i++) {
    const [pose, nextS] = sampleFreePose(seed);
    seed = nextS;
    particles.push({ ...pose, weight: 1 / NUM_PARTICLES });
  }
  const truePose = PATROL_WAYPOINTS[0];
  return {
    waypointIdx: 0,
    truePose,
    particles,
    rngSeed: seed,
    lastAvgLikelihood: 1,
    stepCount: 0,
    kidnappedFlag: false,
    lastScan: senseLidar(truePose),
  };
}

function computeNeff(particles: Particle[]) {
  let sumSq = 0;
  for (const p of particles) {
    sumSq += p.weight * p.weight;
  }
  return sumSq > 0 ? 1 / sumSq : 0;
}

export function ParticleFilterSandbox() {
  const [pf, setPf] = useState<PfState>(() => createInitialPfState());
  const [kidnapCount, setKidnapCount] = useState(0);

  const stats = useMemo(() => {
    const nEff = computeNeff(pf.particles);

    // Weighted circular mean for pose estimate
    let mx = 0;
    let my = 0;
    let mc = 0;
    let ms = 0;
    let topClusterWeight = 0;
    let botClusterWeight = 0;

    for (const p of pf.particles) {
      mx += p.weight * p.x;
      my += p.weight * p.y;
      mc += p.weight * Math.cos(p.theta);
      ms += p.weight * Math.sin(p.theta);
      if (p.y > 3.0) topClusterWeight += p.weight;
      else botClusterWeight += p.weight;
    }

    const estPose: Pose = { x: mx, y: my, theta: Math.atan2(ms, mc) };
    const meanError = Math.hypot(
      estPose.x - pf.truePose.x,
      estPose.y - pf.truePose.y
    );

    // Standard deviation of particle cloud around weighted mean
    let variance = 0;
    for (const p of pf.particles) {
      const dx = p.x - mx;
      const dy = p.y - my;
      variance += p.weight * (dx * dx + dy * dy);
    }
    const spread = Math.sqrt(variance);

    let statusLabel = "Spread Everywhere — 80 equal guesses across the whole floorplan";
    if (pf.kidnappedFlag && pf.lastAvgLikelihood < 0.08) {
      statusLabel =
        "Teleported (\"Kidnapped\")! Laser scan disagrees with old cloud — click Resample then Move + Scan";
    } else if (spread < 0.75 && meanError < 0.85) {
      statusLabel = "Locked On! Particle cloud converged to the true hallway";
    } else if (
      topClusterWeight > 0.25 &&
      botClusterWeight > 0.25 &&
      pf.stepCount > 0
    ) {
      statusLabel =
        "50/50 Split (Bimodal) — top & bottom hallways look identical to the laser scanner until passing the unique alcove!";
    } else if (pf.stepCount > 0) {
      statusLabel =
        "Narrowing Guesses — weighting particles whose simulated laser rays match the real scan";
    }

    return { nEff, estPose, meanError, spread, statusLabel };
  }, [pf]);

  const handleMoveAndSense = () => {
    setPf((prev) => {
      const nextIdx = (prev.waypointIdx + 1) % PATROL_WAYPOINTS.length;
      const prevTrue = prev.truePose;
      const nextTrue = PATROL_WAYPOINTS[nextIdx];

      const dxWorld = nextTrue.x - prevTrue.x;
      const dyWorld = nextTrue.y - prevTrue.y;
      const stepDist = Math.hypot(dxWorld, dyWorld);
      const travelAngle =
        stepDist > 0.02 ? Math.atan2(dyWorld, dxWorld) : prevTrue.theta;
      const relDriveHeading = wrapAngle(travelAngle - prevTrue.theta);
      const dThetaFinal = wrapAngle(nextTrue.theta - prevTrue.theta);

      // Robot LiDAR measurement at new true pose
      const zScan = senseLidar(nextTrue);

      let seed = prev.rngSeed;
      const rawWeights: number[] = [];
      const movedParticles: Particle[] = [];
      const sigmaScan = 0.55;

      for (const p of prev.particles) {
        const [nDist, s1] = nextNormal(seed);
        const [nAng, s2] = nextNormal(s1);
        seed = s2;

        const noisyDist = Math.max(0, stepDist + nDist * 0.09);
        const moveAngle = p.theta + relDriveHeading;
        const nx = p.x + noisyDist * Math.cos(moveAngle);
        const ny = p.y + noisyDist * Math.sin(moveAngle);
        const nTheta = wrapAngle(p.theta + dThetaFinal + nAng * (6 * DEG));

        const inside = isFreeSpace(nx, ny, 0.08);
        const px = inside ? nx : p.x;
        const py = inside ? ny : p.y;

        if (!inside) {
          movedParticles.push({ x: px, y: py, theta: nTheta, weight: p.weight });
          rawWeights.push(1e-8);
          continue;
        }

        const pScan = senseLidar({ x: px, y: py, theta: nTheta });
        let sqErr = 0;
        for (let k = 0; k < NUM_RAYS; k++) {
          const diff = zScan[k] - pScan[k];
          sqErr += diff * diff;
        }
        const likelihood = Math.exp(
          -0.5 * (sqErr / (NUM_RAYS * sigmaScan * sigmaScan))
        );
        const unnorm = p.weight * Math.max(1e-7, likelihood);
        movedParticles.push({ x: px, y: py, theta: nTheta, weight: unnorm });
        rawWeights.push(likelihood);
      }

      const sumW = movedParticles.reduce((acc, p) => acc + p.weight, 0);
      const avgLikelihood =
        rawWeights.reduce((acc, w) => acc + w, 0) / NUM_PARTICLES;

      const normalized = movedParticles.map((p) => ({
        ...p,
        weight: sumW > 0 ? p.weight / sumW : 1 / NUM_PARTICLES,
      }));

      return {
        waypointIdx: nextIdx,
        truePose: nextTrue,
        particles: normalized,
        rngSeed: seed,
        lastAvgLikelihood: avgLikelihood,
        stepCount: prev.stepCount + 1,
        kidnappedFlag: avgLikelihood > 0.25 ? false : prev.kidnappedFlag,
        lastScan: zScan,
      };
    });
  };

  const handleResample = () => {
    setPf((prev) => {
      let seed = prev.rngSeed;
      const [u0, s1] = nextRng(seed);
      seed = s1;

      // Inject extra exploratory particles if scan likelihood collapsed (kidnapped recovery)
      const randomFrac = prev.lastAvgLikelihood < 0.08 ? 0.35 : 0.06;
      const numRandom = Math.round(NUM_PARTICLES * randomFrac);
      const numKeep = NUM_PARTICLES - numRandom;

      const resampled: Particle[] = [];
      let cdf = prev.particles[0].weight;
      let idx = 0;
      const step = 1 / numKeep;
      const start = u0 * step;

      for (let m = 0; m < numKeep; m++) {
        const target = start + m * step;
        while (target > cdf && idx < prev.particles.length - 1) {
          idx++;
          cdf += prev.particles[idx].weight;
        }
        const chosen = prev.particles[idx];
        const [jx, s2] = nextNormal(seed);
        const [jy, s3] = nextNormal(s2);
        const [jt, s4] = nextNormal(s3);
        seed = s4;

        const nx = chosen.x + jx * 0.05;
        const ny = chosen.y + jy * 0.05;
        resampled.push({
          x: isFreeSpace(nx, ny, 0.1) ? nx : chosen.x,
          y: isFreeSpace(nx, ny, 0.1) ? ny : chosen.y,
          theta: wrapAngle(chosen.theta + jt * (4 * DEG)),
          weight: 1 / NUM_PARTICLES,
        });
      }

      for (let r = 0; r < numRandom; r++) {
        const [pose, nextS] = sampleFreePose(seed);
        seed = nextS;
        resampled.push({ ...pose, weight: 1 / NUM_PARTICLES });
      }

      return {
        ...prev,
        particles: resampled,
        rngSeed: seed,
      };
    });
  };

  const handleKidnap = () => {
    const target = KIDNAP_TARGETS[kidnapCount % KIDNAP_TARGETS.length];
    setKidnapCount((c) => c + 1);
    setPf((prev) => {
      const nextTrue = PATROL_WAYPOINTS[target.waypointIdx];
      return {
        ...prev,
        waypointIdx: target.waypointIdx,
        truePose: nextTrue,
        kidnappedFlag: true,
        lastAvgLikelihood: 0.02,
        lastScan: senseLidar(nextTrue),
      };
    });
  };

  const handleReset = () => {
    setKidnapCount(0);
    setPf(createInitialPfState());
  };

  // Map metric [0..10] x [0..6] into SVG viewBox 420 x 260
  const scale = 40;
  const padX = 12;
  const padY = 250;
  const toSvg = (wx: number, wy: number) => ({
    x: Math.round((padX + wx * scale) * 100) / 100,
    y: Math.round((padY - wy * scale) * 100) / 100,
  });

  const polyPoints = FLOORPLAN_POLY.map((v) => {
    const p = toSvg(v.x, v.y);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(" ");

  const trueSvg = toSvg(pf.truePose.x, pf.truePose.y);
  const estSvg = toSvg(stats.estPose.x, stats.estPose.y);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Toolbar + Kidnapped Robot Test Explanation */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleMoveAndSense}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--brand-accent)] px-3 py-1 text-xs font-medium text-white hover:opacity-95"
            >
              <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
              Move + Scan Lasers (LiDAR)
            </button>
            <button
              type="button"
              onClick={handleResample}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--brand-accent)]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Resample
            </button>
            <button
              type="button"
              onClick={handleKidnap}
              aria-describedby="pf-kidnap-caption"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--axis-x)] hover:border-[var(--axis-x)]"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              Teleport (&ldquo;Kidnap&rdquo;) Robot
            </button>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <p id="pf-kidnap-caption" className="text-[11px] text-[var(--ink-muted)]">
          <strong className="font-medium text-[var(--ink-secondary)]">
            Teleport (&ldquo;Kidnap&rdquo;) test:
          </strong>{" "}
          Secretly teleports the true robot to a new spot — watch the cloud of guesses spread out and re-discover where it is using laser rays (LiDAR)!
        </p>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Floorplan SVG */}
        <div className="bg-engineering-grid p-3 lg:col-span-8 flex flex-col justify-between gap-2">
          <svg
            viewBox="0 0 420 260"
            className="h-[270px] w-full select-none"
            role="img"
            aria-label={`Two-hallway floorplan with unique alcove showing true robot casting 8 laser rays and ${NUM_PARTICLES} weighted particle guesses`}
          >
            {/* Outer building block fill */}
            <rect
              x={padX + 0.4 * scale}
              y={padY - 5.4 * scale}
              width={9.0 * scale}
              height={4.8 * scale}
              rx={4}
              fill="var(--surface-subtle)"
              stroke="var(--border-subtle)"
              strokeWidth={1}
            />

            {/* Walkable corridors + alcove */}
            <polygon
              points={polyPoints}
              fill="var(--surface-card)"
              stroke="var(--ink-primary)"
              strokeWidth={2}
              strokeLinejoin="round"
            />

            {/* Label the unique alcove landmark */}
            <text
              x={toSvg(8.2, 3.05).x}
              y={toSvg(8.2, 3.05).y}
              textAnchor="middle"
              fontSize={9}
              fill="var(--ink-muted)"
              className="font-mono font-semibold"
            >
              Unique Alcove
            </text>

            {/* 2D LiDAR beams from true robot */}
            {pf.lastScan.map((dist, idx) => {
              const beamAngle =
                pf.truePose.theta + (idx / NUM_RAYS) * 2 * Math.PI;
              const hit = toSvg(
                pf.truePose.x + dist * Math.cos(beamAngle),
                pf.truePose.y + dist * Math.sin(beamAngle)
              );
              return (
                <g key={idx}>
                  <line
                    x1={trueSvg.x}
                    y1={trueSvg.y}
                    x2={hit.x}
                    y2={hit.y}
                    stroke="var(--axis-y)"
                    strokeWidth={1.1}
                    strokeOpacity={0.45}
                    strokeDasharray="3 2"
                  />
                  <circle
                    cx={hit.x}
                    cy={hit.y}
                    r={2}
                    fill="var(--axis-y)"
                    opacity={0.75}
                  />
                </g>
              );
            })}

            {/* 80 Weighted Particles */}
            {pf.particles.map((p, idx) => {
              const sp = toSvg(p.x, p.y);
              const relW = p.weight * NUM_PARTICLES;
              const r = Math.max(
                1.8,
                Math.min(5.5, 1.8 + Math.sqrt(relW) * 1.4)
              );
              const opacity = Math.max(
                0.2,
                Math.min(0.95, 0.22 + relW * 0.45)
              );
              const hx = sp.x + Math.cos(p.theta) * (r + 3.5);
              const hy = sp.y - Math.sin(p.theta) * (r + 3.5);
              return (
                <g key={idx} opacity={opacity}>
                  <line
                    x1={sp.x}
                    y1={sp.y}
                    x2={hx}
                    y2={hy}
                    stroke="var(--brand-accent)"
                    strokeWidth={1.2}
                  />
                  <circle cx={sp.x} cy={sp.y} r={r} fill="var(--brand-accent)" />
                </g>
              );
            })}

            {/* Weighted mean estimate crosshair */}
            {pf.stepCount > 0 && (
              <g transform={`translate(${estSvg.x}, ${estSvg.y})`} opacity={0.85}>
                <circle
                  r={7}
                  fill="none"
                  stroke="var(--brand-accent)"
                  strokeWidth={1.4}
                  strokeDasharray="2 2"
                />
              </g>
            )}

            {/* Simulated True Robot */}
            <g
              transform={`translate(${trueSvg.x}, ${trueSvg.y}) rotate(${(
                (-pf.truePose.theta * 180) /
                Math.PI
              ).toFixed(2)})`}
            >
              <circle
                r={7}
                fill="var(--surface-card)"
                stroke="var(--axis-y)"
                strokeWidth={2.4}
              />
              <polygon points="2,-4 9,0 2,4" fill="var(--axis-y)" />
            </g>
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--axis-y)] inline-block" />
                True robot + 8 laser rays (LiDAR)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-accent)] inline-block" />
                80 particle guesses (bigger dot = better scan match)
              </span>
            </div>
            <span className="font-mono">Steps: {pf.stepCount}</span>
          </div>
        </div>

        {/* Convergence & Readout Panel */}
        <div className="p-4 lg:col-span-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                Cloud Belief State
              </div>
              <div className="mt-1 text-xs font-semibold leading-snug text-[var(--ink-primary)]">
                {stats.statusLabel}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 space-y-2.5">
              <div>
                <div className="flex justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink-primary)]">
                    Matching Particle Guesses (N_eff)
                  </span>
                  <span className="shrink-0 font-mono font-semibold text-[var(--brand-accent)]">
                    {stats.nEff.toFixed(1)} / {NUM_PARTICLES}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                  Click <strong>Resample</strong> when low to replace dead wall-guesses with copies of good ones.
                </p>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-card)]">
                  <div
                    className="h-full rounded-full bg-[var(--brand-accent)] transition-all"
                    style={{
                      width: `${Math.min(100, (stats.nEff / NUM_PARTICLES) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-xs pt-1">
                <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                  <div className="text-[10px] text-[var(--ink-muted)]">
                    Avg Guess Error
                  </div>
                  <div className="font-semibold text-[var(--ink-primary)]">
                    {stats.meanError.toFixed(2)} m
                  </div>
                </div>
                <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                  <div className="text-[10px] text-[var(--ink-muted)]">
                    Cloud Spread
                  </div>
                  <div className="font-semibold text-[var(--ink-primary)]">
                    {stats.spread.toFixed(2)} m
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink-secondary)]">What to try:</strong>{" "}
            Alternate{" "}
            <span className="font-medium text-[var(--ink-primary)]">
              Move + Scan Lasers
            </span>{" "}
            and{" "}
            <span className="font-medium text-[var(--ink-primary)]">Resample</span>{" "}
            until the robot passes the{" "}
            <span className="font-medium text-[var(--ink-primary)]">Unique Alcove</span>{" "}
            and breaks the 50/50 tie!
          </p>
        </div>
      </div>
    </div>
  );
}
