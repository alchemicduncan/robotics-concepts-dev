"use client";

import { useMemo, useRef, useState } from "react";
import { RotateCcw, Shuffle } from "lucide-react";

const COLS = 14;
const ROWS = 10;
const START = { c: 1, r: 5 };
const GOAL = { c: 12, r: 5 };

type Algorithm = "BFS" | "Dijkstra" | "A*" | "RRT";
type PresetId = "u-trap" | "narrow-gap" | "clear";

const ALGO_LABELS: Record<Algorithm, string> = {
  BFS: "BFS (Breadth-First)",
  Dijkstra: "Dijkstra (Cost-Aware)",
  "A*": "A* (Goal-Guided)",
  RRT: "RRT (Random Tree)",
};

function createGrid(preset: PresetId): boolean[][] {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(false));

  if (preset === "u-trap") {
    // U-shaped obstacle facing the start on the left
    for (let r = 2; r <= 7; r++) grid[r][8] = true;
    for (let c = 5; c <= 8; c++) {
      grid[2][c] = true;
      grid[7][c] = true;
    }
    grid[3][5] = true;
    grid[6][5] = true;
  } else if (preset === "narrow-gap") {
    // Full vertical barrier at col 6 with a single 1-cell gap at row 2, plus a secondary baffle
    for (let r = 0; r < ROWS; r++) {
      if (r !== 2) grid[r][6] = true;
    }
    for (let r = 1; r <= 6; r++) {
      grid[r][9] = true;
    }
  }

  grid[START.r][START.c] = false;
  grid[GOAL.r][GOAL.c] = false;
  return grid;
}

// Deterministic seeded PRNG (Mulberry32) so RRT never calls Math.random() during render/SSR
function createMulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SearchResult {
  exploredCells: Array<{ c: number; r: number }>;
  treeEdges: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  pathPoints: Array<{ x: number; y: number }>;
  samplesCount: number;
  pathLength: number | null;
}

const NEIGHBORS: Array<{ dc: number; dr: number; dist: number }> = [
  { dc: 1, dr: 0, dist: 1 },
  { dc: -1, dr: 0, dist: 1 },
  { dc: 0, dr: 1, dist: 1 },
  { dc: 0, dr: -1, dist: 1 },
  { dc: 1, dr: 1, dist: Math.SQRT2 },
  { dc: 1, dr: -1, dist: Math.SQRT2 },
  { dc: -1, dr: 1, dist: Math.SQRT2 },
  { dc: -1, dr: -1, dist: Math.SQRT2 },
];

function computeWallPenalty(grid: boolean[][], c: number, r: number): number {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dc === 0 && dr === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc]) {
        return 0.35;
      }
    }
  }
  return 0;
}

function runGridSearch(
  grid: boolean[][],
  algo: "BFS" | "Dijkstra" | "A*"
): SearchResult {
  const key = (c: number, r: number) => `${c},${r}`;
  const startKey = key(START.c, START.r);
  const goalKey = key(GOAL.c, GOAL.r);

  const exploredOrder: Array<{ c: number; r: number }> = [];
  const visited = new Set<string>();
  const parent = new Map<string, string>();
  const gScore = new Map<string, number>();

  gScore.set(startKey, 0);

  if (algo === "BFS") {
    const queue: Array<{ c: number; r: number }> = [START];
    visited.add(startKey);
    let head = 0;

    while (head < queue.length) {
      const curr = queue[head++];
      const currKey = key(curr.c, curr.r);
      exploredOrder.push(curr);
      if (currKey === goalKey) break;

      for (const { dc, dr } of NEIGHBORS) {
        const nc = curr.c + dc;
        const nr = curr.r + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        if (grid[nr][nc]) continue;
        // Prevent corner cutting on diagonal steps
        if (dc !== 0 && dr !== 0 && (grid[curr.r][nc] || grid[nr][curr.c])) {
          continue;
        }
        const nKey = key(nc, nr);
        if (visited.has(nKey)) continue;
        visited.add(nKey);
        parent.set(nKey, currKey);
        gScore.set(nKey, (gScore.get(currKey) ?? 0) + Math.hypot(dc, dr));
        queue.push({ c: nc, r: nr });
      }
    }
  } else {
    const open: Array<{ c: number; r: number; f: number; g: number }> = [
      {
        c: START.c,
        r: START.r,
        g: 0,
        f: algo === "A*" ? Math.hypot(GOAL.c - START.c, GOAL.r - START.r) : 0,
      },
    ];

    while (open.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const curr = open.splice(bestIdx, 1)[0];
      const currKey = key(curr.c, curr.r);
      if (visited.has(currKey)) continue;
      visited.add(currKey);
      exploredOrder.push({ c: curr.c, r: curr.r });
      if (currKey === goalKey) break;

      for (const { dc, dr, dist } of NEIGHBORS) {
        const nc = curr.c + dc;
        const nr = curr.r + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        if (grid[nr][nc]) continue;
        if (dc !== 0 && dr !== 0 && (grid[curr.r][nc] || grid[nr][curr.c])) {
          continue;
        }
        const nKey = key(nc, nr);
        if (visited.has(nKey)) continue;

        const penalty = computeWallPenalty(grid, nc, nr);
        const tentativeG = curr.g + dist + penalty;
        if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
          gScore.set(nKey, tentativeG);
          parent.set(nKey, currKey);
          const h =
            algo === "A*" ? Math.hypot(GOAL.c - nc, GOAL.r - nr) : 0;
          open.push({ c: nc, r: nr, g: tentativeG, f: tentativeG + h });
        }
      }
    }
  }

  // Reconstruct path
  const pathPoints: Array<{ x: number; y: number }> = [];
  let pathLength: number | null = null;
  if (parent.has(goalKey)) {
    const rev: Array<{ c: number; r: number }> = [];
    let walk: string | undefined = goalKey;
    while (walk) {
      const [cs, rs] = walk.split(",");
      rev.push({ c: Number(cs), r: Number(rs) });
      walk = parent.get(walk);
    }
    rev.reverse();
    let len = 0;
    for (let i = 0; i < rev.length; i++) {
      pathPoints.push({ x: rev[i].c + 0.5, y: rev[i].r + 0.5 });
      if (i > 0) {
        len += Math.hypot(rev[i].c - rev[i - 1].c, rev[i].r - rev[i - 1].r);
      }
    }
    pathLength = len;
  }

  return {
    exploredCells: exploredOrder,
    treeEdges: [],
    pathPoints,
    samplesCount: exploredOrder.length,
    pathLength,
  };
}

function isPointFree(grid: boolean[][], x: number, y: number): boolean {
  if (x < 0.08 || x > COLS - 0.08 || y < 0.08 || y > ROWS - 0.08) return false;
  const offsets = [-0.08, 0.08];
  for (const ox of offsets) {
    for (const oy of offsets) {
      const c = Math.floor(x + ox);
      const r = Math.floor(y + oy);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS || grid[r][c]) {
        return false;
      }
    }
  }
  return true;
}

function isSegmentFree(
  grid: boolean[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number
): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(dist / 0.12));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!isPointFree(grid, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) {
      return false;
    }
  }
  return true;
}

function runRRT(grid: boolean[][], seed: number): SearchResult {
  const rand = createMulberry32(seed);
  const startPt = { x: START.c + 0.5, y: START.r + 0.5 };
  const goalPt = { x: GOAL.c + 0.5, y: GOAL.r + 0.5 };

  const nodes: Array<{ x: number; y: number; parent: number }> = [
    { x: startPt.x, y: startPt.y, parent: -1 },
  ];
  const treeEdges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

  const maxIters = 750;
  const stepSize = 0.85;
  const goalBias = 0.16;
  let goalNodeIdx: number | null = null;

  for (let iter = 0; iter < maxIters; iter++) {
    const sample =
      rand() < goalBias
        ? goalPt
        : { x: rand() * COLS, y: rand() * ROWS };

    let nearestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const d = Math.hypot(sample.x - nodes[i].x, sample.y - nodes[i].y);
      if (d < bestDist) {
        bestDist = d;
        nearestIdx = i;
      }
    }

    const near = nodes[nearestIdx];
    const dist = Math.hypot(sample.x - near.x, sample.y - near.y);
    if (dist < 1e-6) continue;
    const step = Math.min(stepSize, dist);
    const nx = near.x + ((sample.x - near.x) / dist) * step;
    const ny = near.y + ((sample.y - near.y) / dist) * step;

    if (!isSegmentFree(grid, near.x, near.y, nx, ny)) continue;

    const newIdx = nodes.length;
    nodes.push({ x: nx, y: ny, parent: nearestIdx });
    treeEdges.push({ x1: near.x, y1: near.y, x2: nx, y2: ny });

    if (
      Math.hypot(goalPt.x - nx, goalPt.y - ny) <= 0.95 &&
      isSegmentFree(grid, nx, ny, goalPt.x, goalPt.y)
    ) {
      goalNodeIdx = nodes.length;
      nodes.push({ x: goalPt.x, y: goalPt.y, parent: newIdx });
      treeEdges.push({ x1: nx, y1: ny, x2: goalPt.x, y2: goalPt.y });
      break;
    }
  }

  const pathPoints: Array<{ x: number; y: number }> = [];
  let pathLength: number | null = null;

  if (goalNodeIdx !== null) {
    let cur = goalNodeIdx;
    while (cur !== -1) {
      pathPoints.push({ x: nodes[cur].x, y: nodes[cur].y });
      cur = nodes[cur].parent;
    }
    pathPoints.reverse();
    let len = 0;
    for (let i = 1; i < pathPoints.length; i++) {
      len += Math.hypot(
        pathPoints[i].x - pathPoints[i - 1].x,
        pathPoints[i].y - pathPoints[i - 1].y
      );
    }
    pathLength = len;
  }

  return {
    exploredCells: [],
    treeEdges,
    pathPoints,
    samplesCount: nodes.length,
    pathLength,
  };
}

export function PathfindingSandbox() {
  const [preset, setPreset] = useState<PresetId>("u-trap");
  const [grid, setGrid] = useState<boolean[][]>(() => createGrid("u-trap"));
  const [algo, setAlgo] = useState<Algorithm>("A*");
  const [rrtSeed, setRrtSeed] = useState<number>(42);
  const paintModeRef = useRef<boolean | null>(null);
  const gridSvgRef = useRef<SVGSVGElement | null>(null);

  const selectPreset = (next: PresetId) => {
    setPreset(next);
    setGrid(createGrid(next));
  };

  const setCellWall = (c: number, r: number, makeWall: boolean) => {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    if ((c === START.c && r === START.r) || (c === GOAL.c && r === GOAL.r)) {
      return;
    }
    setGrid((prev) => {
      if (prev[r][c] === makeWall) return prev;
      return prev.map((row, ri) =>
        ri === r ? row.map((val, ci) => (ci === c ? makeWall : val)) : row
      );
    });
  };

  const result = useMemo<SearchResult>(() => {
    if (algo === "RRT") {
      return runRRT(grid, rrtSeed);
    }
    return runGridSearch(grid, algo);
  }, [grid, algo, rrtSeed]);

  const cellPx = 32;
  const svgW = COLS * cellPx;
  const svgH = ROWS * cellPx;

  const paintFromPointer = (clientX: number, clientY: number) => {
    if (paintModeRef.current === null) return;
    const svg = gridSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const c = Math.floor(((clientX - rect.left) / rect.width) * COLS);
    const r = Math.floor(((clientY - rect.top) / rect.height) * ROWS);
    setCellWall(c, r, paintModeRef.current);
  };

  const exploredMap = useMemo(() => {
    const map = new Map<string, number>();
    result.exploredCells.forEach((cell, idx) => {
      map.set(`${cell.c},${cell.r}`, idx);
    });
    return map;
  }, [result.exploredCells]);

  const polylinePts = result.pathPoints
    .map((p) => `${(p.x * cellPx).toFixed(1)},${(p.y * cellPx).toFixed(1)}`)
    .join(" ");

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5">
        {/* Algorithms */}
        <div
          role="group"
          aria-label="Pathfinding algorithm"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(["BFS", "Dijkstra", "A*", "RRT"] as Algorithm[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setAlgo(item)}
              aria-pressed={algo === item}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                algo === item
                  ? "bg-[var(--brand-accent)] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {ALGO_LABELS[item]}
            </button>
          ))}
        </div>

        {/* Presets & Reset */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Obstacle map presets"
            className="inline-flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: "u-trap", label: "U-Trap" },
                { id: "narrow-gap", label: "Narrow Gap" },
                { id: "clear", label: "Clear" },
              ] as Array<{ id: PresetId; label: string }>
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p.id)}
                aria-pressed={preset === p.id}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  preset === p.id
                    ? "border border-[var(--brand-accent)] bg-[var(--surface-card)] text-[var(--brand-accent)]"
                    : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {algo === "RRT" && (
            <button
              type="button"
              onClick={() => setRrtSeed((s) => s + 1)}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              Resample Tree
            </button>
          )}

          <button
            type="button"
            onClick={() => selectPreset(preset)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2 text-xs">
        <span className="text-[var(--ink-secondary)]">
          Click or drag across grid squares to paint/erase walls.
        </span>
        <div className="flex flex-wrap items-center gap-4 font-mono">
          <span className="text-[var(--ink-primary)]">
            {algo === "RRT" ? "Tree Samples" : "Nodes Explored"}:{" "}
            <strong className="text-[var(--brand-accent)]">
              {result.samplesCount}
            </strong>
          </span>
          <span className="text-[var(--ink-primary)]">
            Path Length:{" "}
            <strong
              style={{
                color:
                  result.pathLength === null
                    ? "var(--axis-x)"
                    : "var(--axis-y)",
              }}
            >
              {result.pathLength === null
                ? "Blocked"
                : `${result.pathLength.toFixed(2)} m`}
            </strong>
          </span>
        </div>
      </div>

      {/* Interactive 14x10 Grid SVG */}
      <div className="bg-engineering-grid p-4 space-y-2.5">
        <svg
          ref={gridSvgRef}
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto w-full max-w-[600px] select-none touch-none rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
          role="img"
          aria-label={`14 by 10 pathfinding grid running ${ALGO_LABELS[algo]}`}
          onPointerMove={(e) => {
            if (paintModeRef.current !== null) {
              paintFromPointer(e.clientX, e.clientY);
            }
          }}
          onPointerUp={() => {
            paintModeRef.current = null;
          }}
          onPointerCancel={() => {
            paintModeRef.current = null;
          }}
          onPointerLeave={() => {
            paintModeRef.current = null;
          }}
        >
          {/* Grid cells */}
          {grid.map((row, r) =>
            row.map((isWall, c) => {
              const isStart = c === START.c && r === START.r;
              const isGoal = c === GOAL.c && r === GOAL.r;
              const expIdx = exploredMap.get(`${c},${r}`);
              const exploredFrac =
                expIdx !== undefined && result.exploredCells.length > 0
                  ? 0.14 + 0.24 * (expIdx / result.exploredCells.length)
                  : 0;

              let fill = "transparent";
              if (isWall) fill = "var(--ink-primary)";
              else if (expIdx !== undefined) fill = "var(--brand-accent)";

              return (
                <rect
                  key={`${c}-${r}`}
                  x={c * cellPx}
                  y={r * cellPx}
                  width={cellPx}
                  height={cellPx}
                  fill={fill}
                  fillOpacity={
                    isWall ? 0.85 : expIdx !== undefined ? exploredFrac : 1
                  }
                  stroke="var(--border-subtle)"
                  strokeWidth={0.8}
                  className={
                    isStart || isGoal ? "cursor-default" : "cursor-pointer"
                  }
                  onPointerDown={(e) => {
                    if (isStart || isGoal) return;
                    e.preventDefault();
                    const nextWall = !isWall;
                    paintModeRef.current = nextWall;
                    setCellWall(c, r, nextWall);
                  }}
                  onPointerEnter={() => {
                    if (paintModeRef.current !== null) {
                      setCellWall(c, r, paintModeRef.current);
                    }
                  }}
                />
              );
            })
          )}

          {/* RRT Tree Edges */}
          {result.treeEdges.map((e, idx) => (
            <line
              key={idx}
              x1={e.x1 * cellPx}
              y1={e.y1 * cellPx}
              x2={e.x2 * cellPx}
              y2={e.y2 * cellPx}
              stroke="var(--brand-accent)"
              strokeWidth={1.4}
              strokeOpacity={0.55}
              pointerEvents="none"
            />
          ))}

          {/* RRT Nodes */}
          {result.treeEdges.map((e, idx) => (
            <circle
              key={`n-${idx}`}
              cx={e.x2 * cellPx}
              cy={e.y2 * cellPx}
              r={2}
              fill="var(--brand-accent)"
              fillOpacity={0.65}
              pointerEvents="none"
            />
          ))}

          {/* Final Path Polyline */}
          {result.pathPoints.length > 1 && (
            <polyline
              points={polylinePts}
              fill="none"
              stroke="var(--axis-y)"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}

          {/* Start Marker */}
          <g pointerEvents="none">
            <circle
              cx={(START.c + 0.5) * cellPx}
              cy={(START.r + 0.5) * cellPx}
              r={10}
              fill="var(--brand-accent)"
              stroke="var(--surface-card)"
              strokeWidth={2}
            />
            <text
              x={(START.c + 0.5) * cellPx}
              y={(START.r + 0.5) * cellPx + 3.5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="white"
            >
              S
            </text>
          </g>

          {/* Goal Marker */}
          <g pointerEvents="none">
            <circle
              cx={(GOAL.c + 0.5) * cellPx}
              cy={(GOAL.r + 0.5) * cellPx}
              r={10}
              fill="var(--axis-x)"
              stroke="var(--surface-card)"
              strokeWidth={2}
            />
            <text
              x={(GOAL.c + 0.5) * cellPx}
              y={(GOAL.r + 0.5) * cellPx + 3.5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="white"
            >
              G
            </text>
          </g>
        </svg>

        <p className="mx-auto max-w-[600px] rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)]/95 px-3 py-1.5 text-center text-[11px] text-[var(--ink-secondary)]">
          <strong className="font-mono text-[var(--brand-accent)]">S</strong> = Start ·{" "}
          <strong className="font-mono" style={{ color: "var(--axis-x)" }}>
            G
          </strong>{" "}
          = Goal · <strong>Note:</strong> Dijkstra/A* include a gentle wall-clearance buffer cost so paths don&apos;t scrape walls.
        </p>
      </div>
    </div>
  );
}
