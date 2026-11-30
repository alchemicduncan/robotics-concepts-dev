import type { LessonContent } from "./lessonTypes";

export const COURSE_3_LESSONS: Record<string, LessonContent> = {
  "c3-m1": {
    moduleId: "c3-m1",
    readTime: "7 min read",
    intro:
      "When I first tried to plan a path for a robot arm around a table, I kept drawing neat curves for the gripper in 3D room coordinates — and then watching helplessly as the elbow smashed into a desk lamp. You cannot just steer the fingertips; you have to steer the robot's entire body at once.",
    sectionsBeforeSandbox: [
      {
        heading: "Why steering the hand isn't enough",
        paragraphs: [
          "Picture carrying a ten-foot wooden ladder around a tight hallway corner. Tracing a safe line for the front tip tells you almost nothing about whether the back end is about to gouge the drywall behind you.",
          "Robots face the exact same geometry headache inside the **Workspace** — the physical 2D floor or 3D room filled with tables, shelves, and coffee mugs. Because an arm has upper links, elbows, and wrists swinging through different arcs simultaneously, testing a whole multi-link silhouette directly in room coordinates gets messy fast.",
        ],
      },
      {
        heading: "Shrinking a whole robot down to a single dot",
        paragraphs: [
          "Here is the mental flip that makes motion planning click: instead of drawing the physical room, plot the robot's joint angles — say `(θ₁, θ₂)` for a 2-joint arm — on an X/Y chart called **Configuration Space** (or **C-space**). Every single point on that chart represents one complete posture of the robot:",
        ],
        bullets: [
          "**In Workspace**, the robot is a sprawling multi-link mechanism dodging simple round or rectangular obstacles.",
          "**In C-space**, the entire robot shrinks down to a single dimensionless dot at `(θ₁, θ₂)`, while room obstacles warp into curved forbidden islands (`C_obs`).",
          "**Pac-Man wraparound**: if a joint can spin a full `360°` without hitting a cable stop, `-180°` and `+180°` are the exact same physical angle — so a dot exiting the right edge of the C-space map wraps seamlessly onto the left edge just like Pac-Man!",
        ],
        codeSnippet: {
          language: "python",
          caption: "Translating set-builder notation for C_free directly into a 3-line Python list comprehension",
          code: `# Math: C_free = { q in C | Robot(q) intersect Obstacles == empty }
c_free = [
    q for q in all_joint_pairs
    if not hits_obstacle(arm_segments(q), obstacles)
]`,
        },
      },
    ],
    sandboxPrompt:
      "Slide the circular obstacle around the arm's workspace on the left, then click any cell inside the 24×24 `(θ₁, θ₂)` C-space grid on the right. Notice how a simple round obstacle in the room turns into a curved forbidden island in joint-angle space.",
    sectionsAfterSandbox: [
      {
        heading: "Reading collision islands in joint-angle space",
        paragraphs: [
          "Try dragging the obstacle close enough to the base that Link 1 bumps into it. Immediately, a tall vertical red stripe cuts top-to-bottom across the C-space plot: once shoulder angle `θ₁` swings Link 1 into the obstacle, bending elbow `θ₂` cannot rescue it.",
          "Push the obstacle farther out so only Link 2 can touch it, and the forbidden region morphs into slanted diagonal bands instead. Once you have that map, planning is vastly simpler: any continuous path from start `(θ₁, θ₂)` to goal `(θ₁*, θ₂*)` that stays inside the open cells (`C_free`) guarantees every link clears the room.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Collision-free Configuration Space (C_free)",
      formula: "C_free = { q ∈ C | Robot(q) ∩ Obstacles = ∅ }",
      explanation:
        "Read the curly-brace notation just like a Python filter: `C_free` collects every joint vector `q` inside joint space `C` such that the 3D robot body `Robot(q)` has zero overlap with any obstacle.",
      symbolTable: [
        {
          symbol: "q ∈ C",
          meaning: "Joint configuration `q` (e.g. `(θ₁, θ₂)`) belonging to (`∈`, Python `in`) the full joint space `C`",
        },
        {
          symbol: "|",
          meaning: "'Such that' — separates the variable being collected from the filter condition (`if ...`)",
        },
        {
          symbol: "∩",
          meaning: "Geometric intersection (overlap) between the robot's links and physical obstacles",
        },
        {
          symbol: "∅",
          meaning: "The empty set — zero overlap, meaning the posture is completely collision-free",
        },
        {
          symbol: "θ₁*, θ₂*",
          meaning: "Starred angles denote the target goal joint configuration we want the robot to reach",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "If an obstacle sits close enough to the shoulder that Link 1 collides with it at `θ₁ = 35°`, what shape does that collision paint on a `(θ₁, θ₂)` C-space plot?",
      options: [
        "A single isolated dot at `(35°, 0°)`",
        "A full vertical strip around `θ₁ = 35°` spanning every possible elbow angle `θ₂`",
        "A horizontal line along `θ₂ = 35°`",
      ],
      correctIndex: 1,
      explanation:
        "Link 1's position only depends on `θ₁`. Once Link 1 hits the obstacle at `θ₁ = 35°`, the robot is in collision no matter where elbow `θ₂` points.",
    },
    modernRoboticsNote:
      "Real 6-DOF and 7-DOF arm libraries like MoveIt, Drake, and NVIDIA cuRobo never pre-compute a full multi-dimensional C-space grid — instead, they evaluate fast **signed-distance** queries (distance to the nearest obstacle surface, negative when overlapping) on the fly at candidate postures `q`.",
  },

  "c3-m2": {
    moduleId: "c3-m2",
    readTime: "8 min read",
    intro:
      "Once you have a clean 2D map — whether that's a warehouse floorplan or the 2-joint C-space grid we just built — the next practical question is: how does code find the best route from Start to Goal without exploring every dead-end room in the building?",
    sectionsBeforeSandbox: [
      {
        heading: "Occupancy grids, costmaps, and distance rulers",
        paragraphs: [
          "To make a continuous floor searchable, mobile robots chop it into a checkerboard called an **occupancy grid**, marking each square as open, wall, or unknown. On a basic **unweighted grid**, stepping into any neighboring open square costs `1` step. Real robots, however, hate scraping paint off doorframes, so navigation stacks add a **costmap** on top — charging higher step penalties near walls so paths naturally stay centered down hallways.",
          "Before comparing search algorithms, we also need two quick ways to measure remaining distance to a goal `(dx, dy)` away: **Manhattan distance** (`|dx| + |dy|`, counting horizontal plus vertical blocks like walking a city street grid) and **Euclidean distance** (`√(dx² + dy²)`, straight-line 'as-the-crow-flies' distance).",
        ],
      },
      {
        heading: "BFS, Dijkstra, and the Google Maps ETA intuition for A*",
        paragraphs: [
          "Almost every grid planner keeps a **priority queue** (`heapq` in Python) — a smart to-do list that always pops whichever frontier square has the lowest score next. What separates the big three algorithms is how they score that queue:",
        ],
        bullets: [
          "**Breadth-First Search (BFS)**: expands outward in uniform rings from Start. Guarantees the fewest steps on an unweighted grid, yet ignores terrain costs and searches backward just as eagerly as forward.",
          "**Dijkstra's Algorithm**: pops the lowest exact cost-paid-so-far `g(n)`. Handles soft wall-proximity costmaps cleanly, though it still balloons outward in all 360° directions.",
          "`A*` **Search**: works just like **Google Maps sorting routes by total ETA** — `f(n) = minutes_already_driven + optimistic_straight_line_minutes_left` (`g(n) + h(n)`). Adding that forward-looking estimate `h(n)` aims the search beam straight toward the goal!",
        ],
        codeSnippet: {
          language: "python",
          caption: "Core A* priority-queue scoring loop using Python's heapq",
          code: `import heapq, math

# Priority queue stores (f_total_eta, cell); start has g = 0
pq = [(0.0, start)]
g_cost = {start: 0.0}

while pq:
    _, cell = heapq.heappop(pq)  # Always expand lowest f(n) = g(n) + h(n) next
    for nbr, step_cost in neighbors(cell):
        tentative_g = g_cost[cell] + step_cost
        if tentative_g < g_cost.get(nbr, math.inf):
            g_cost[nbr] = tentative_g
            h = math.hypot(goal[0] - nbr[0], goal[1] - nbr[1])  # Euclidean straight-line guess
            heapq.heappush(pq, (tentative_g + h, nbr))`,
        },
      },
    ],
    sandboxPrompt:
      "Switch between BFS, Dijkstra, and A* on the U-Trap and Narrow Gap maps below, or click cells to paint your own walls. Compare how many squares each algorithm visits before locking onto the shortest path.",
    sectionsAfterSandbox: [
      {
        heading: "Why an optimistic heuristic guarantees the shortest path",
        paragraphs: [
          "What happens if your distance guess `h(n)` exaggerates — say, multiplying Euclidean distance by `10`? Search finishes even faster (a trick called **Weighted** `A*`), at the price of occasionally missing a quieter shortcut.",
          "Whenever `h(n)` never overestimates the true remaining cost `h*(n)` — called an **admissible heuristic** — A* is mathematically guaranteed to return the exact optimal path while inspecting a fraction of the cells Dijkstra touches. Straight-line Euclidean distance is naturally admissible on any flat floor because no detour can ever beat a straight line.",
        ],
      },
    ],
    mathTakeaway: {
      title: "The A* total-ETA priority score",
      formula: "f(n) = g(n) + h(n)   with   0 ≤ h(n) ≤ h*(n)",
      explanation:
        "Every candidate cell `n` in the priority queue is ranked by exact cost already spent `g(n)` plus an optimistic remaining-cost estimate `h(n)`. Keeping `h(n) ≤ h*(n)` preserves shortest-path optimality.",
      symbolTable: [
        {
          symbol: "n",
          meaning: "Candidate grid cell or graph node currently sitting on the search frontier",
        },
        {
          symbol: "g(n)",
          meaning: "Exact accumulated path cost already paid from Start to reach cell `n`",
        },
        {
          symbol: "h(n)",
          meaning: "Heuristic estimate of remaining cost from `n` to Goal (e.g. Euclidean `√(dx² + dy²)` or Manhattan `|dx| + |dy|`)",
        },
        {
          symbol: "f(n)",
          meaning: "Total estimated route cost (`ETA`) used to sort the priority queue (`heapq`)",
        },
        {
          symbol: "h*(n)",
          meaning: "True (unknown ahead of time) minimum remaining cost from `n` to Goal around obstacles",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "On a U-shaped cul-de-sac opening toward Start and blocking Goal, how does standard A* behave compared to a purely greedy search that only looks at `h(n)`?",
      options: [
        "A* gets permanently trapped inside the U-shaped pocket",
        "A* enters the pocket briefly, sees `g(n)` climbing inside the dead end, and smoothly pops outer cells from its priority queue to route around the wall",
        "A* ignores walls whenever `h(n)` is small",
      ],
      correctIndex: 1,
      explanation:
        "Because A* scores `g(n) + h(n)`, backtracking inside a dead end drives `g(n)` up until frontier cells swinging around the outside become cheaper in the priority queue.",
    },
    modernRoboticsNote:
      "Warehouse and hospital mobile robots running ROS 2 Nav2 use **Hybrid** `A*` (Smac Planner), which pairs this exact `f(n) = g(n) + h(n)` priority queue with continuous `(x, y, θ)` steering arcs so wheeled bases never try to slide sideways.",
  },

  "c3-m3": {
    moduleId: "c3-m3",
    readTime: "8 min read",
    intro:
      "After watching A* zip across a 2D maze, my first instinct was to run the exact same grid search on a 7-joint robot arm. Then I multiplied out how many grid cells that would take — and realized my laptop didn't have enough RAM on the planet.",
    sectionsBeforeSandbox: [
      {
        heading: "Seven nested for-loops and the curse of dimensionality",
        paragraphs: [
          "To build a grid, you **discretize** (chop a smooth continuous angle range into fixed-size steps) every joint. Suppose you slice each joint into a modest `50` steps — roughly `7°` per bin. For a 2-joint arm, `50² = 2,500` cells: two nested `for` loops finish in milliseconds.",
          "Now add five more joints for a 7-DOF arm like a Franka Research robot. Allocating that grid is like writing **7 nested** `for` **loops** of length `50`: `50⁷ = 781,250,000,000` cells! Even at 8 bytes per cell, storing the map alone takes over 6 terabytes before you check a single collision. That exponential `N^d` wall is the **curse of dimensionality**.",
        ],
      },
      {
        heading: "Growing random trees instead of tiling every room",
        paragraphs: [
          "If we can't afford to allocate the whole grid, we flip the strategy: leave space continuous and explore it by tossing random dart samples and checking collisions only along promising branches:",
        ],
        bullets: [
          "**Probabilistic Roadmaps (PRM)**: scatter random collision-free postures across C-space, link nearby dots that have clear straight-line segments between them, and reuse that sparse 'highway network' for many A* queries.",
          "**Rapidly-Exploring Random Trees (RRT)**: start a tree at `q_start`. Repeatedly pick a random target `q_rand`, find the closest existing tree node `q_near`, and take a small fixed step `ε` toward `q_rand`. Big empty regions statistically catch more random darts, pulling branches outward fast!",
          "`RRT*` (**RRT-star**): adds a local neighborhood check after each step, rewiring nearby tree branches whenever routing through the new node shortens total path length.",
        ],
        codeSnippet: {
          language: "python",
          caption: "Stepping ε radians/meters from q_near toward a random sample q_rand in NumPy",
          code: `import numpy as np

def rrt_step(q_near: np.ndarray, q_rand: np.ndarray, step_size: float) -> np.ndarray:
    direction = q_rand - q_near
    dist = float(np.linalg.norm(direction))
    return q_near + (direction / dist) * min(step_size, dist)  # Unit vector * step_size`,
        },
      },
    ],
    sandboxPrompt:
      "Select RRT in the pathfinding sandbox below and run it on the Narrow Gap map. Watch how rapidly branches fill open space, why the first valid path zigzags, and why squeezing through a tight gap takes patience.",
    sectionsAfterSandbox: [
      {
        heading: "Goal-biasing, narrow passages, and post-smoothing",
        paragraphs: [
          "Pure random sampling can wander past the goal without touching it, so real RRT implementations add **goal-biasing**: `5–10%` of the time, instead of picking a random point, the sampler aims `q_rand` straight at `q_goal` to reel the tree home whenever the coast is clear. As sample count grows, RRT's chance of finding a valid path approaches `100%` (**probabilistic completeness**).",
          "Two practical trade-offs remain: narrow doorways are tiny targets for random darts (often solved with **RRT-Connect**, growing two trees simultaneously from Start and Goal until they meet in the middle), and raw RRT paths look jagged — which is why real pipelines shortcut and smooth them before spinning any motors.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Exponential grids vs. dimension-free RRT steps",
      formula: "Grid size = N^d   vs.   q_new = q_near + ε · (q_rand − q_near) / ‖q_rand − q_near‖",
      explanation:
        "Uniform grids explode as `N^d` with joint count `d`, whereas RRT's vector-normalization step looks identical whether `q` has `2` joints or `14`.",
      symbolTable: [
        {
          symbol: "N, d",
          meaning: "Bins per joint (`N`) raised to the number of robot degrees of freedom (`d`)",
        },
        {
          symbol: "q_near, q_rand",
          meaning: "Closest existing tree configuration `q_near` and newly sampled target `q_rand`",
        },
        {
          symbol: "‖q_rand − q_near‖",
          meaning: "Euclidean length (`np.linalg.norm`) of the vector from `q_near` to `q_rand`; dividing by it makes a unit vector",
        },
        {
          symbol: "ε",
          meaning: "Small maximum step size (`epsilon`, e.g. `0.1` rad) taken along that unit direction to place `q_new`",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "Why does vanilla RRT almost always return a zigzagging, longer-than-necessary path on its first hit, whereas RRT* straightens paths out given extra samples?",
      options: [
        "Vanilla RRT can only move horizontally and vertically",
        "Vanilla RRT attaches each sample to its single nearest neighbor and never rewires older branches when a shorter collision-free shortcut appears",
        "RRT* builds a full `50⁷` grid first",
      ],
      correctIndex: 1,
      explanation:
        "Standard RRT freezes every parent edge the moment it is added; RRT* inspects nearby nodes within a radius and re-parents branches whenever passing through `q_new` reduces cost-from-start.",
    },
    modernRoboticsNote:
      "Bidirectional **RRT-Connect** (via OMPL and MoveIt) remains the workhorse fallback planner for multi-arm manipulation cells, frequently paired with shortcutting or GPU-parallel trajectory optimizers like cuRobo.",
  },

  "c3-m4": {
    moduleId: "c3-m4",
    readTime: "8 min read",
    intro:
      "Global planners like A* and RRT shine when the room stays still. Out on a real warehouse floor, someone steps around a rack pushing a cart, and your robot has 50 milliseconds inside its control loop to swerve safely. Since this module pairs with our companion Python notebook rather than an embedded canvas, let's walk through that 50 ms reflex loop step by step.",
    sectionsBeforeSandbox: [
      {
        heading: "Artificial Potential Fields: a marble on a rubber sheet",
        paragraphs: [
          "The quickest reactive controller to code is an **Artificial Potential Field**. Imagine stretching an elastic rubber sheet across the room with height `U(x)`: you press a deep bowl downward at the goal (`U_att`) so the marble wants to roll home, and you poke steep tent poles upward under every obstacle (`U_rep`) detected by **LiDAR** (spinning laser rangefinders that measure wall distances).",
          "At any robot position `x`, reading the steepest **downhill slope arrow** (`−∇U(x)`, the negative gradient) gives an instant push vector toward open floor — zero graph search required! The catch shows up when an obstacle sits squarely between you and the goal: forward pull and backward push can cancel to `0`, trapping the robot shivering in a **local minimum** right in front of a chair.",
        ],
      },
      {
        heading: "Dynamic Window Approach (DWA): physics inside update(dt)",
        paragraphs: [
          "To dodge obstacles smoothly **and** honor real motor limits, mobile robots run the **Dynamic Window Approach (DWA)** inside a fast game-like `update(dt)` tick (say `dt = 0.1 s` at `10 Hz`). Suppose your robot is rolling forward at `v = 1.0 m/s` and its motors can speed up or brake at most `a_max = 2.0 m/s²`. Over the next `Δt = 0.1 s` tick, physics says your wheels can only reach speeds within `1.0 ± (2.0 × 0.1)` — a narrow **dynamic window** of `[0.8, 1.2] m/s`! Testing `-0.5 m/s` reverse would be pointless because the robot physically cannot slam into reverse in `0.1 s`.",
        ],
        bullets: [
          "**1. Compute the reachable window**: clamp candidate forward speeds `v` and spin rates `ω` to `[v − a_max·dt, v + a_max·dt]` and `[ω − α_max·dt, ω + α_max·dt]`.",
          "**2. Roll out short circular arcs**: simulate `1.5–2.0 s` forward trajectories for a small grid of `(v, ω)` pairs inside that reachable window.",
          "**3. Score safe survivors**: throw out any arc where the robot couldn't brake to a stop before touching an obstacle, and pick the arc balancing goal alignment, obstacle clearance, and forward speed.",
        ],
        codeSnippet: {
          language: "python",
          caption: "Computing DWA's physically reachable speed window for the next dt control tick",
          code: `def dynamic_speed_window(
    v: float, v_max: float, a_max: float, dt: float
) -> tuple[float, float]:
    # Example: v=1.0 m/s, a_max=2.0 m/s^2, dt=0.1s -> reachable [0.8, 1.2] m/s
    min_v = max(-v_max, v - a_max * dt)
    max_v = min(v_max, v + a_max * dt)
    return min_v, max_v`,
        },
      },
    ],
    sandboxPrompt:
      "Open the companion marimo notebook (`04_local_reactive_obstacle_avoidance.py`) to drop obstacles directly between Start and Goal, watch a pure potential-field robot stall in a dead-spot local minimum, and inspect the fan of `(v, ω)` rollout arcs DWA scores each tick.",
    sectionsAfterSandbox: [
      {
        heading: "Why real robots pair a global map with a local reflex",
        paragraphs: [
          "Neither layer wants to do the other's job alone. DWA only peeks two seconds ahead, so without guidance it can still turn into a long cul-de-sac; global A* sees the whole building, yet costs too much compute to re-plan from scratch at `20–50 Hz` every time a shoe moves.",
          "Production navigation stacks team them up: A* refreshes a coarse global path every second or so, and a fast local controller like DWA tracks the next nearby breadcrumb on that path while smoothly arcing around people and carts.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Potential-field slope & DWA reachable speed window",
      formula: "F_total(x) = −∇U_att(x) − ∇U_rep(x)   |   v_next ∈ [v − a_max·Δt, v + a_max·Δt]",
      explanation:
        "Left: potential fields steer downhill (`−∇U`), stalling wherever goal pull and obstacle push cancel to zero. Right: DWA restricts candidate velocities to the `±a_max·Δt` band motors can physically achieve in one control tick `Δt`.",
      symbolTable: [
        {
          symbol: "U_att(x), U_rep(x)",
          meaning: "Scalar 'rubber-sheet height' functions: bowl sloping down to Goal (`U_att`) and hills around obstacles (`U_rep`)",
        },
        {
          symbol: "−∇U(x)",
          meaning: "Negative gradient (`minus nabla U`) — the 2D downhill slope arrow pointing which way a marble rolls at `x`",
        },
        {
          symbol: "v, a_max",
          meaning: "Current forward speed `v` (m/s) and maximum motor acceleration/braking rate `a_max` (m/s²)",
        },
        {
          symbol: "Δt",
          meaning: "Control-loop timestep `dt` in seconds (e.g. `0.05 s` for a `20 Hz` controller)",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "A robot is driving at `1.0 m/s` with max acceleration/braking `a_max = 2.0 m/s²` and control tick `Δt = 0.1 s`. Why does DWA only evaluate candidate forward speeds inside `[0.8, 1.2] m/s` on this tick?",
      options: [
        "Because LiDAR lasers turn off above `1.2 m/s`",
        "Because real motors obey acceleration limits — `±a_max·Δt` (`±0.2 m/s`) is the full range physically reachable before the next tick",
        "Because DWA forbids braking once a robot starts moving",
      ],
      correctIndex: 1,
      explanation:
        "Over `Δt = 0.1 s` at `2.0 m/s²`, speed can change by at most `±0.2 m/s`. Filtering to `[v − a_max·Δt, v + a_max·Δt]` guarantees whatever arc wins can actually be executed by the wheels.",
    },
    modernRoboticsNote:
      "DWA's forward-rollout DNA evolved directly into **MPPI** (Model Predictive Path Integral control), which simulates thousands of noisy multi-step control rollouts in parallel on a GPU at `50 Hz` against live LiDAR and depth-camera maps.",
  },

  "c3-m5": {
    moduleId: "c3-m5",
    readTime: "8 min read",
    intro:
      "If you feed raw A* or RRT waypoints straight into real **actuators** (motors), the robot will shudder, slam into sharp corners, and sound like it is rattling its own screws loose. A geometric path only tells you **where** to go — turning it into a **trajectory** adds **when** to be at each point so velocities and forces stay gentle.",
    sectionsBeforeSandbox: [
      {
        heading: "The 4-rung motion ladder: why jerk shakes hardware apart",
        paragraphs: [
          "To feel why smooth timing matters, climb the four-rung derivative ladder using an everyday car or elevator ride:",
        ],
        bullets: [
          "**Position** (`q(t)`): where you are right now along the track or joint arc (meters or radians).",
          "**Velocity** (`v(t)`): your speedometer reading — how fast position changes (`m/s`).",
          "**Acceleration** (`a(t)`): how hard you get pressed back into your seat when hitting the gas or brakes (`m/s²`).",
          "**Jerk** (`j(t)`): the rate of change of acceleration (`m/s³`) — that sudden **whiplash lurch** when an impatient driver stomps the brake pedal instantly from `0` to `100%`, or when an old elevator starts with a clunk! High jerk rings metal links like a tuning fork.",
        ],
      },
      {
        heading: "Trapezoidal ramps vs. Ken Perlin's smootherstep spline",
        paragraphs: [
          "To connect waypoints smoothly, controllers fit **splines** — smooth polynomial curves stitched together across points, just like CSS `cubic-bezier()` easing or pen curves in Figma. Two classic profiles dominate robotics:",
          "A **trapezoidal velocity profile** floors acceleration at `+a_max`, cruises flat at `v_max`, and brakes hard at `−a_max`. It wins on raw speed, yet those instant jumps between `0` and `±a_max` create infinite jerk spikes at all four corners! A **minimum-jerk quintic polynomial** instead eases acceleration gently from zero and back to zero. And if you have ever written game animations or GPU shaders, look closely at its formula `10s³ − 15s⁴ + 6s⁵` — it is **literally Ken Perlin's** `smootherstep(s)` **easing function**:",
        ],
        codeSnippet: {
          language: "typescript",
          caption: "Minimum-jerk quintic time-scaling is identical to game-dev's smootherstep(s)!",
          code: `export function minimumJerkPosition(qStart: number, qGoal: number, t: number, durationT: number): number {
  const s = Math.min(Math.max(t / durationT, 0), 1); // Normalized progress s in [0, 1]
  const smootherstep = s * s * s * (10 - 15 * s + 6 * s * s); // 10s^3 - 15s^4 + 6s^5
  return qStart + (qGoal - qStart) * smootherstep; // Zero velocity AND zero acceleration at s=0 & s=1!
}`,
        },
      },
    ],
    sandboxPrompt:
      "Adjust travel distance `Δq`, `v_max`, and `a_max` below, then toggle between Trapezoidal and Minimum-Jerk (Quintic). Compare the sharp acceleration steps and jerk spikes on the trapezoid against the silky S-curve of `smootherstep`.",
    sectionsAfterSandbox: [
      {
        heading: "Trading a fraction of a second for mechanical longevity",
        paragraphs: [
          "Watch the total move duration `T` as you flip between the two modes under identical `v_max` and `a_max` ceilings. Trapezoidal ramping always shaves off a few milliseconds because it pins acceleration straight against the hardware limit.",
          "The quintic minimum-jerk curve takes slightly longer, yet it dramatically cuts structural vibration, keeps open coffee cups from sloshing on a delivery tray, and protects **harmonic drives** (the ultra-precise, zero-backlash robot gearboxes inside industrial wrists and humanoids) from premature wear.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Quintic minimum-jerk scaling (Perlin smootherstep)",
      formula: "q(s) = q₀ + Δq · (10s³ − 15s⁴ + 6s⁵),   with   s = t / T ∈ [0, 1]",
      explanation:
        "Using normalized progress `s = t / T` (so we never confuse time progress with motor torque `τ`), this 5th-degree curve starts and ends with zero velocity and zero acceleration while minimizing `∫ j(t)² dt` — the total accumulated whiplash over the move.",
      symbolTable: [
        {
          symbol: "s = t / T",
          meaning: "Normalized move progress from `0` (start at `t = 0`) to `1` (arrival at `t = T`)",
        },
        {
          symbol: "q₀, Δq",
          meaning: "Starting joint position `q₀` and total signed travel distance `Δq = q_goal − q₀`",
        },
        {
          symbol: "10s³ − 15s⁴ + 6s⁵",
          meaning: "Unique 5th-degree ('quintic') S-curve — Ken Perlin's `smootherstep(s)` — with flat 1st and 2nd derivatives at `0` and `1`",
        },
        {
          symbol: "∫ j(t)² dt",
          meaning: "Integral of squared jerk from `0` to `T`: a single score measuring total accumulated whiplash across the move",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "Suppose you command a short `0.3 m` move with a high speed limit `v_max = 3.0 m/s` and moderate acceleration `a_max = 1.5 m/s²`. What happens to a trapezoidal velocity profile?",
      options: [
        "It refuses to start moving because `v_max` cannot be reached",
        "The flat cruise phase disappears and it becomes a triangle — accelerating to the midpoint and immediately braking",
        "It jumps instantaneously to `3.0 m/s` with infinite acceleration",
      ],
      correctIndex: 1,
      explanation:
        "Reaching `3.0 m/s` at `1.5 m/s²` and braking back down would require `v_max² / a_max = 6.0 m`. On a short `0.3 m` hop, the profile accelerates halfway (`0.15 m`) and immediately brakes, forming a clean triangle.",
    },
    modernRoboticsNote:
      "Modern arms and Vision-Language-Action (VLA) policies that output coarse 10–20 Hz action chunks rely on online trajectory generators like **Ruckig** and spline interpolators running at `500–1000 Hz` underneath so motors receive smooth, jerk-limited commands every millisecond.",
  },
};

export function getCourse3Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_3_LESSONS[moduleId];
}
