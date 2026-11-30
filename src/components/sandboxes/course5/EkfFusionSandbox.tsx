"use client";

import { useMemo, useState } from "react";
import { Play, RotateCcw, StepForward } from "lucide-react";

const RAD_TO_DEG = 180 / Math.PI;

type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number]
];
type Mat3x2 = [[number, number], [number, number], [number, number]];
type Mat2x3 = [
  [number, number, number],
  [number, number, number]
];
type Mat2 = [[number, number], [number, number]];

interface Pose {
  x: number;
  y: number;
  theta: number;
}

interface Landmark {
  id: string;
  x: number;
  y: number;
}

const LANDMARKS: Landmark[] = [
  { id: "L1", x: -1.85, y: 1.35 },
  { id: "L2", x: 1.85, y: 1.35 },
  { id: "L3", x: 1.9, y: -1.3 },
  { id: "L4", x: -1.85, y: -1.25 },
];

function wrapAngle(rad: number) {
  let a = rad;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

function deterministicNoise(step: number, salt: number) {
  const x = Math.sin((step + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  const frac = x - Math.floor(x);
  return (frac - 0.5) * 2;
}

function mul3(A: Mat3, B: Mat3): Mat3 {
  const out: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return out;
}

function transpose3(A: Mat3): Mat3 {
  return [
    [A[0][0], A[1][0], A[2][0]],
    [A[0][1], A[1][1], A[2][1]],
    [A[0][2], A[1][2], A[2][2]],
  ];
}

function commandAtStep(step: number): { v: number; w: number } {
  const phase = step % 28;
  // Curved figure-oval around the beacon room
  const w = phase < 14 ? 0.42 : 0.48;
  const v = 0.52 + 0.12 * Math.cos((phase / 14) * Math.PI);
  return { v, w };
}

function stepMotion(pose: Pose, v: number, w: number, dt: number): Pose {
  const midTheta = pose.theta + 0.5 * w * dt;
  return {
    x: pose.x + v * dt * Math.cos(midTheta),
    y: pose.y + v * dt * Math.sin(midTheta),
    theta: wrapAngle(pose.theta + w * dt),
  };
}

function runPredict(state: EkfState, qScale: number): EkfState {
  const dt = 0.5;
  const nextStep = state.step + 1;
  const { v, w } = commandAtStep(state.step);

  // True motion has slight physical slip & perturbation scaled by Q
  const trueV =
    v * (1 + 0.06 * qScale + 0.08 * qScale * deterministicNoise(nextStep, 1));
  const trueW =
    w + 0.08 * qScale + 0.1 * qScale * deterministicNoise(nextStep, 2);
  const nextTrue = stepMotion(state.truePose, trueV, trueW, dt);

  // EKF nominal motion prediction
  const nextEst = stepMotion(state.estPose, v, w, dt);

  const c = Math.cos(state.estPose.theta);
  const s = Math.sin(state.estPose.theta);
  const F: Mat3 = [
    [1, 0, -v * dt * s],
    [0, 1, v * dt * c],
    [0, 0, 1],
  ];

  // Anisotropic motion noise aligned with robot heading (larger forward uncertainty)
  const varAlong = Math.pow(0.11 * qScale, 2);
  const varCross = Math.pow(0.055 * qScale, 2);
  const varTheta = Math.pow(0.085 * qScale, 2);

  const q00 = c * c * varAlong + s * s * varCross;
  const q01 = c * s * (varAlong - varCross);
  const q11 = s * s * varAlong + c * c * varCross;
  const Q: Mat3 = [
    [q00, q01, 0],
    [q01, q11, 0],
    [0, 0, varTheta],
  ];

  const FP = mul3(F, state.P);
  const FPFt = mul3(FP, transpose3(F));
  const nextP: Mat3 = [
    [FPFt[0][0] + Q[0][0], FPFt[0][1] + Q[0][1], FPFt[0][2] + Q[0][2]],
    [FPFt[1][0] + Q[1][0], FPFt[1][1] + Q[1][1], FPFt[1][2] + Q[1][2]],
    [FPFt[2][0] + Q[2][0], FPFt[2][1] + Q[2][1], FPFt[2][2] + Q[2][2]],
  ];

  return {
    step: nextStep,
    truePose: nextTrue,
    estPose: nextEst,
    P: nextP,
    trueTrail: [...state.trueTrail.slice(-45), { x: nextTrue.x, y: nextTrue.y }],
    estTrail: [...state.estTrail.slice(-45), { x: nextEst.x, y: nextEst.y }],
    lastAction: "predict",
    activeLandmarkId: state.activeLandmarkId,
    lastK: state.lastK,
    lastInnov: state.lastInnov,
    updateCount: state.updateCount,
  };
}

function runUpdate(
  state: EkfState,
  rScale: number,
  landmarkDropout: boolean
): EkfState {
  if (landmarkDropout) {
    return {
      ...state,
      lastAction: "dropout",
      activeLandmarkId: null,
    };
  }

  // Pick nearest landmark to true robot
  let best = LANDMARKS[0];
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - state.truePose.x, lm.y - state.truePose.y);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }

  // True noisy range-bearing observation
  const idx = state.step + state.updateCount;
  const trueDx = best.x - state.truePose.x;
  const trueDy = best.y - state.truePose.y;
  const trueRange = Math.hypot(trueDx, trueDy);
  const trueBearing = wrapAngle(
    Math.atan2(trueDy, trueDx) - state.truePose.theta
  );

  const sigmaR = 0.08 * rScale;
  const sigmaB = 0.07 * rScale;
  const zRange = Math.max(0.1, trueRange + sigmaR * deterministicNoise(idx, 5));
  const zBearing = wrapAngle(trueBearing + sigmaB * deterministicNoise(idx, 9));

  // Predicted measurement h(estPose)
  const dx = best.x - state.estPose.x;
  const dy = best.y - state.estPose.y;
  const q = Math.max(1e-4, dx * dx + dy * dy);
  const rHat = Math.sqrt(q);
  const bHat = wrapAngle(Math.atan2(dy, dx) - state.estPose.theta);

  const innov: [number, number] = [zRange - rHat, wrapAngle(zBearing - bHat)];

  // Measurement Jacobian H (2x3)
  const H: Mat2x3 = [
    [-dx / rHat, -dy / rHat, 0],
    [dy / q, -dx / q, -1],
  ];

  // P * H^T (3x2)
  const PHt: Mat3x2 = [
    [
      state.P[0][0] * H[0][0] + state.P[0][1] * H[0][1] + state.P[0][2] * H[0][2],
      state.P[0][0] * H[1][0] + state.P[0][1] * H[1][1] + state.P[0][2] * H[1][2],
    ],
    [
      state.P[1][0] * H[0][0] + state.P[1][1] * H[0][1] + state.P[1][2] * H[0][2],
      state.P[1][0] * H[1][0] + state.P[1][1] * H[1][1] + state.P[1][2] * H[1][2],
    ],
    [
      state.P[2][0] * H[0][0] + state.P[2][1] * H[0][1] + state.P[2][2] * H[0][2],
      state.P[2][0] * H[1][0] + state.P[2][1] * H[1][1] + state.P[2][2] * H[1][2],
    ],
  ];

  const R: Mat2 = [
    [sigmaR * sigmaR + 1e-5, 0],
    [0, sigmaB * sigmaB + 1e-5],
  ];

  // S = H * P * H^T + R (2x2)
  const S: Mat2 = [
    [
      H[0][0] * PHt[0][0] + H[0][1] * PHt[1][0] + H[0][2] * PHt[2][0] + R[0][0],
      H[0][0] * PHt[0][1] + H[0][1] * PHt[1][1] + H[0][2] * PHt[2][1] + R[0][1],
    ],
    [
      H[1][0] * PHt[0][0] + H[1][1] * PHt[1][0] + H[1][2] * PHt[2][0] + R[1][0],
      H[1][0] * PHt[0][1] + H[1][1] * PHt[1][1] + H[1][2] * PHt[2][1] + R[1][1],
    ],
  ];

  const detS = S[0][0] * S[1][1] - S[0][1] * S[1][0];
  const invDet = 1 / Math.max(1e-9, detS);
  const Sinv: Mat2 = [
    [S[1][1] * invDet, -S[0][1] * invDet],
    [-S[1][0] * invDet, S[0][0] * invDet],
  ];

  // Kalman gain K = P * H^T * S^-1 (3x2)
  const K: Mat3x2 = [
    [
      PHt[0][0] * Sinv[0][0] + PHt[0][1] * Sinv[1][0],
      PHt[0][0] * Sinv[0][1] + PHt[0][1] * Sinv[1][1],
    ],
    [
      PHt[1][0] * Sinv[0][0] + PHt[1][1] * Sinv[1][0],
      PHt[1][0] * Sinv[0][1] + PHt[1][1] * Sinv[1][1],
    ],
    [
      PHt[2][0] * Sinv[0][0] + PHt[2][1] * Sinv[1][0],
      PHt[2][0] * Sinv[0][1] + PHt[2][1] * Sinv[1][1],
    ],
  ];

  const nextEst: Pose = {
    x: state.estPose.x + K[0][0] * innov[0] + K[0][1] * innov[1],
    y: state.estPose.y + K[1][0] * innov[0] + K[1][1] * innov[1],
    theta: wrapAngle(
      state.estPose.theta + K[2][0] * innov[0] + K[2][1] * innov[1]
    ),
  };

  // Joseph form covariance update: (I - KH) P (I - KH)^T + K R K^T
  const I_KH: Mat3 = [
    [
      1 - (K[0][0] * H[0][0] + K[0][1] * H[1][0]),
      -(K[0][0] * H[0][1] + K[0][1] * H[1][1]),
      -(K[0][0] * H[0][2] + K[0][1] * H[1][2]),
    ],
    [
      -(K[1][0] * H[0][0] + K[1][1] * H[1][0]),
      1 - (K[1][0] * H[0][1] + K[1][1] * H[1][1]),
      -(K[1][0] * H[0][2] + K[1][1] * H[1][2]),
    ],
    [
      -(K[2][0] * H[0][0] + K[2][1] * H[1][0]),
      -(K[2][0] * H[0][1] + K[2][1] * H[1][1]),
      1 - (K[2][0] * H[0][2] + K[2][1] * H[1][2]),
    ],
  ];
  const coreP = mul3(mul3(I_KH, state.P), transpose3(I_KH));

  const KRK: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      KRK[i][j] =
        K[i][0] * R[0][0] * K[j][0] + K[i][1] * R[1][1] * K[j][1];
    }
  }

  const nextP: Mat3 = [
    [coreP[0][0] + KRK[0][0], coreP[0][1] + KRK[0][1], coreP[0][2] + KRK[0][2]],
    [coreP[1][0] + KRK[1][0], coreP[1][1] + KRK[1][1], coreP[1][2] + KRK[1][2]],
    [coreP[2][0] + KRK[2][0], coreP[2][1] + KRK[2][1], coreP[2][2] + KRK[2][2]],
  ];

  return {
    ...state,
    estPose: nextEst,
    P: nextP,
    estTrail: [...state.estTrail.slice(0, -1), { x: nextEst.x, y: nextEst.y }],
    lastAction: "update",
    activeLandmarkId: best.id,
    lastK: K,
    lastInnov: innov,
    updateCount: state.updateCount + 1,
  };
}

interface EkfState {
  step: number;
  truePose: Pose;
  estPose: Pose;
  P: Mat3;
  trueTrail: Array<{ x: number; y: number }>;
  estTrail: Array<{ x: number; y: number }>;
  lastAction: "init" | "predict" | "update" | "both" | "dropout";
  activeLandmarkId: string | null;
  lastK: Mat3x2;
  lastInnov: [number, number];
  updateCount: number;
}

function createInitialState(): EkfState {
  const startPose: Pose = { x: -1.1, y: -0.7, theta: 0.25 };
  return {
    step: 0,
    truePose: startPose,
    estPose: { ...startPose },
    P: [
      [0.035, 0.008, 0],
      [0.008, 0.025, 0],
      [0, 0, 0.02],
    ],
    trueTrail: [{ x: startPose.x, y: startPose.y }],
    estTrail: [{ x: startPose.x, y: startPose.y }],
    lastAction: "init",
    activeLandmarkId: null,
    lastK: [
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    lastInnov: [0, 0],
    updateCount: 0,
  };
}

export function EkfFusionSandbox() {
  const [qNoise, setQNoise] = useState(1.2);
  const [rNoise, setRNoise] = useState(1.0);
  const [landmarkDropout, setLandmarkDropout] = useState(false);
  const [ekf, setEkf] = useState<EkfState>(() => createInitialState());

  const ellipse = useMemo(() => {
    const p00 = ekf.P[0][0];
    const p01 = 0.5 * (ekf.P[0][1] + ekf.P[1][0]);
    const p11 = ekf.P[1][1];
    const mean = 0.5 * (p00 + p11);
    const disc = Math.sqrt(
      Math.max(0, Math.pow(0.5 * (p00 - p11), 2) + p01 * p01)
    );
    const lambda1 = Math.max(1e-5, mean + disc);
    const lambda2 = Math.max(1e-5, mean - disc);
    const rx = 2 * Math.sqrt(lambda1);
    const ry = 2 * Math.sqrt(lambda2);
    const angleRad = 0.5 * Math.atan2(2 * p01, p00 - p11);
    return {
      rx,
      ry,
      angleDeg: angleRad * RAD_TO_DEG,
    };
  }, [ekf.P]);

  const posError = Math.hypot(
    ekf.estPose.x - ekf.truePose.x,
    ekf.estPose.y - ekf.truePose.y
  );

  const scale = 68;
  const cx = 210;
  const cy = 150;
  const toSvg = (wx: number, wy: number) => ({
    x: cx + wx * scale,
    y: cy - wy * scale,
  });

  const trueSvg = toSvg(ekf.truePose.x, ekf.truePose.y);
  const estSvg = toSvg(ekf.estPose.x, ekf.estPose.y);

  const activeBeacon =
    LANDMARKS.find((l) => l.id === ekf.activeLandmarkId) ?? null;

  const handlePredict = () => setEkf((prev) => runPredict(prev, qNoise));
  const handleUpdate = () =>
    setEkf((prev) => runUpdate(prev, rNoise, landmarkDropout));
  const handleStepBoth = () =>
    setEkf((prev) => {
      const predicted = runPredict(prev, qNoise);
      const updated = runUpdate(predicted, rNoise, landmarkDropout);
      return {
        ...updated,
        lastAction: landmarkDropout ? "dropout" : "both",
      };
    });
  const handleReset = () => setEkf(createInitialState());

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Header + Action Toolbar */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[var(--ink-primary)]">
              Extended Kalman Filter (EKF) Sensor Fusion
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              Fuses drifting wheel guesses with landmark range-bearing pings
            </div>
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

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handlePredict}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--brand-accent)]"
          >
            1. Predict (Move on Wheels — Bubble Grows)
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--brand-accent)]"
          >
            2. Update (Ping Beacon — Bubble Shrinks)
          </button>
          <button
            type="button"
            onClick={handleStepBoth}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--brand-accent)] px-3 py-1 text-xs font-medium text-white hover:opacity-95"
          >
            {ekf.step === 0 ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Step Both
          </button>
        </div>
      </div>

      <div className="grid divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0 divide-[var(--border-subtle)]">
        {/* Room Canvas */}
        <div className="bg-engineering-grid p-3 lg:col-span-7 flex flex-col justify-between gap-2">
          <svg
            viewBox="0 0 420 300"
            className="h-[290px] w-full select-none"
            role="img"
            aria-label={`Extended Kalman Filter room view showing true robot, EKF estimate, 95% confidence bubble (${ellipse.rx.toFixed(2)} by ${ellipse.ry.toFixed(2)} meters), and 4 landmark beacons`}
          >
            {/* World origin */}
            <g opacity={0.45}>
              <line
                x1={cx}
                y1={cy}
                x2={cx + 28}
                y2={cy}
                stroke="var(--axis-x)"
                strokeWidth={1.5}
              />
              <line
                x1={cx}
                y1={cy}
                x2={cx}
                y2={cy - 28}
                stroke="var(--axis-y)"
                strokeWidth={1.5}
              />
              <circle cx={cx} cy={cy} r={2.5} fill="var(--ink-muted)" />
            </g>

            {/* Landmark beacons */}
            {LANDMARKS.map((lm) => {
              const p = toSvg(lm.x, lm.y);
              const isObserved = activeBeacon?.id === lm.id;
              return (
                <g key={lm.id} transform={`translate(${p.x}, ${p.y})`}>
                  {isObserved && (
                    <circle r={13} fill="var(--axis-y)" fillOpacity={0.18} />
                  )}
                  <polygon
                    points="0,-8 7,6 -7,6"
                    fill={isObserved ? "var(--axis-y)" : "var(--surface-card)"}
                    stroke="var(--axis-y)"
                    strokeWidth={1.8}
                  />
                  <text
                    x={10}
                    y={4}
                    fontSize={10}
                    fill="var(--ink-secondary)"
                    className="font-mono font-semibold"
                  >
                    Beacon {lm.id}
                  </text>
                </g>
              );
            })}

            {/* Active sensor measurement ray */}
            {activeBeacon && (
              <line
                x1={estSvg.x}
                y1={estSvg.y}
                x2={toSvg(activeBeacon.x, activeBeacon.y).x}
                y2={toSvg(activeBeacon.x, activeBeacon.y).y}
                stroke="var(--axis-y)"
                strokeWidth={1.6}
                strokeDasharray="4 4"
                opacity={0.85}
              />
            )}

            {/* Trails */}
            <polyline
              points={ekf.trueTrail
                .map((p) => {
                  const s = toSvg(p.x, p.y);
                  return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
                })
                .join(" ")}
              fill="none"
              stroke="var(--axis-y)"
              strokeWidth={2}
              strokeOpacity={0.6}
            />
            <polyline
              points={ekf.estTrail
                .map((p) => {
                  const s = toSvg(p.x, p.y);
                  return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
                })
                .join(" ")}
              fill="none"
              stroke="var(--brand-accent)"
              strokeWidth={2}
              strokeDasharray="5 3"
            />

            {/* 95% Confidence Bubble (2-sigma Covariance Ellipse) */}
            <g
              transform={`translate(${estSvg.x}, ${estSvg.y}) rotate(${-ellipse.angleDeg})`}
            >
              <ellipse
                cx={0}
                cy={0}
                rx={Math.max(4, ellipse.rx * scale)}
                ry={Math.max(4, ellipse.ry * scale)}
                fill="var(--brand-accent)"
                fillOpacity={0.16}
                stroke="var(--brand-accent)"
                strokeWidth={1.8}
              />
            </g>

            {/* Ground truth robot */}
            <g
              transform={`translate(${trueSvg.x}, ${trueSvg.y}) rotate(${
                -ekf.truePose.theta * RAD_TO_DEG
              })`}
            >
              <circle
                r={7}
                fill="var(--surface-card)"
                stroke="var(--axis-y)"
                strokeWidth={2.2}
              />
              <line
                x1={0}
                y1={0}
                x2={12}
                y2={0}
                stroke="var(--axis-y)"
                strokeWidth={2.2}
              />
            </g>

            {/* EKF Mean robot */}
            <g
              transform={`translate(${estSvg.x}, ${estSvg.y}) rotate(${
                -ekf.estPose.theta * RAD_TO_DEG
              })`}
            >
              <circle r={4.5} fill="var(--brand-accent)" />
              <line
                x1={0}
                y1={0}
                x2={11}
                y2={0}
                stroke="var(--brand-accent)"
                strokeWidth={2}
              />
            </g>
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--axis-y)] inline-block" />
                True robot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-accent)] inline-block" />
                EKF estimate &amp; 95% Confidence Bubble (2σ)
              </span>
            </div>
            <span className="font-mono">
              Step {ekf.step} ·{" "}
              {ekf.lastAction === "predict"
                ? "Predicted (bubble grew)"
                : ekf.lastAction === "update"
                ? `Updated via Beacon ${ekf.activeLandmarkId}`
                : ekf.lastAction === "both"
                ? `Predict + Update (${ekf.activeLandmarkId})`
                : ekf.lastAction === "dropout"
                ? "Blocked — no beacon!"
                : "Ready"}
            </span>
          </div>
        </div>

        {/* Sliders & Kalman Gain Readout */}
        <div className="p-4 lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="ekf-q"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Wheel Slip Uncertainty (Process Noise Q)
                </label>
                <span className="font-mono font-medium text-[var(--ink-primary)]">
                  {qNoise.toFixed(1)}×
                </span>
              </div>
              <input
                id="ekf-q"
                type="range"
                min={0.3}
                max={3.0}
                step={0.1}
                value={qNoise}
                onChange={(e) => setQNoise(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label
                  htmlFor="ekf-r"
                  className="font-medium text-[var(--ink-primary)]"
                >
                  Beacon Rangefinder Jitter (Measurement Noise R)
                </label>
                <span className="font-mono font-medium text-[var(--ink-primary)]">
                  {rNoise.toFixed(1)}×
                </span>
              </div>
              <input
                id="ekf-r"
                type="range"
                min={0.3}
                max={3.0}
                step={0.1}
                value={rNoise}
                onChange={(e) => setRNoise(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
              <label
                htmlFor="ekf-dropout"
                className="cursor-pointer font-medium text-[var(--ink-primary)]"
              >
                Block Beacon Line-of-Sight (Sensor Dropout)
              </label>
              <input
                id="ekf-dropout"
                type="checkbox"
                checked={landmarkDropout}
                onChange={(e) => setLandmarkDropout(e.target.checked)}
                className="h-4 w-4 cursor-pointer"
              />
            </div>
          </div>

          {/* Kalman Gain & Uncertainty Readout */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 space-y-2.5">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Kalman Gain K (3×2) &amp; 95% Confidence Bubble (2σ)
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                Blend weight (0 = ignore beacon, higher = trust beacon): how strongly a sensor surprise pulls [x, y, heading].
              </p>
            </div>

            <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2 font-mono text-[11px] space-y-1">
              <div className="grid grid-cols-3 text-[10px] text-[var(--ink-muted)]">
                <span>State</span>
                <span className="text-right">Range</span>
                <span className="text-right">Bearing</span>
              </div>
              {(["x pos (Δx)", "y pos (Δy)", "heading (Δθ)"] as const).map(
                (rowLabel, rIdx) => (
                  <div
                    key={rowLabel}
                    className="grid grid-cols-3 text-[var(--ink-primary)]"
                  >
                    <span className="text-[var(--ink-secondary)]">{rowLabel}</span>
                    <span className="text-right">
                      {ekf.lastK[rIdx][0].toFixed(2)}
                    </span>
                    <span className="text-right">
                      {ekf.lastK[rIdx][1].toFixed(2)}
                    </span>
                  </div>
                )
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  95% Bubble Size (2σ)
                </div>
                <div className="font-semibold text-[var(--brand-accent)]">
                  {ellipse.rx.toFixed(2)} × {ellipse.ry.toFixed(2)} m
                </div>
              </div>
              <div className="rounded bg-[var(--surface-card)] px-2.5 py-1.5">
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Position Error
                </div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {posError.toFixed(2)} m
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Guided prompt footer */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-4 py-2 text-xs text-[var(--ink-secondary)]">
        <strong className="font-semibold text-[var(--ink-primary)]">What to try:</strong>{" "}
        Click <span className="font-medium text-[var(--ink-primary)]">1. Predict</span>{" "}
        three times in a row to watch the 95% confidence bubble inflate, then click{" "}
        <span className="font-medium text-[var(--ink-primary)]">2. Update</span>{" "}
        to ping a landmark beacon and snap the bubble tight again!
      </div>
    </div>
  );
}
