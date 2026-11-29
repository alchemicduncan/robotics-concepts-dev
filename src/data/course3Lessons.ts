import type { LessonContent } from "./course1Lessons";

export const COURSE_3_LESSONS: Record<string, LessonContent> = {
  "c3-m1": {
    moduleId: "c3-m1",
    readTime: "6 min read",
    intro:
      "When I first tried to plan a path for a robot arm around a table, I kept drawing arrows around the table in 3D room coordinates and wondering why the elbow still clipped the lamp. You cannot just steer the fingertips — you have to account for the whole body of the robot.",
    sectionsBeforeSandbox: [
      {
        heading: "Why steering the hand isn't enough",
        paragraphs: [
          "Think about carrying a long wooden ladder through a narrow hallway corner. You can't just trace a neat line for the front tip of the ladder and assume the rest will follow cleanly; the back half swings wide and catches the doorframe.",
          "A robot arm or a mobile base has the exact same problem in what we call the Workspace — the physical 2D or 3D room with tables, walls, and coffee mugs. Because the robot has links, wheels, and elbows sticking out, checking whether a whole multi-part shape fits through every point along a path gets messy fast.",
        ],
      },
      {
        heading: "Shrinking the robot to a single point",
        paragraphs: [
          "Here is the mental flip that makes motion planning click: instead of tracking every link in the room, we list the robot's joint angles — say (θ₁, θ₂) for a two-link arm — and treat that pair of numbers as a point in a new map called Configuration Space (or C-space).",
        ],
        bullets: [
          "In Workspace, the robot is a complicated multi-link shape moving around simple circles and boxes.",
          "In C-Space, the entire robot shrinks down to a single dimensionless dot at coordinates (θ₁, θ₂).",
          "The price we pay for that simplicity is that physical obstacles warp into curved, sometimes surprising forbidden blobs inside C-space.",
        ],
      },
    ],
    sandboxPrompt:
      "Slide the circular obstacle around the arm's workspace on the left, then click any cell inside the 24×24 (θ₁, θ₂) C-space grid on the right. Notice how a simple round obstacle in the room turns into a curved forbidden island in joint-angle space.",
    sectionsAfterSandbox: [
      {
        heading: "Reading the obstacle map in joint angles",
        paragraphs: [
          "Try moving the obstacle close to the base joint so Link 1 can hit it. Suddenly a whole vertical stripe across the C-space grid turns red, because once θ₁ aims Link 1 into the obstacle, no value of θ₂ can save you.",
          "Move the obstacle farther out where only Link 2 can reach it, and you get curved diagonal bands instead. Once that C-space map is built, planning a collision-free motion is much simpler: any continuous curve connecting start (θ₁, θ₂) to goal (θ₁*, θ₂*) through the open white cells is guaranteed not to hit anything in the room.",
        ],
      },
    ],
    mathTakeaway: {
      title: "From Workspace collision to C-space",
      formula: "C_free = { q ∈ C | Robot(q) ∩ Obstacles = ∅ }",
      explanation:
        "Every joint vector q maps to a full robot body pose via forward kinematics. The free space C_free is simply the set of joint configurations where no link touches an obstacle.",
    },
    checkYourIntuition: {
      question:
        "If an obstacle sits close enough to the shoulder that Link 1 collides with it at θ₁ = 35°, what shape does that collision create on a (θ₁, θ₂) C-space plot?",
      options: [
        "A single isolated dot at (35°, 0°)",
        "A full vertical strip around θ₁ = 35° spanning every possible θ₂",
        "A horizontal line along θ₂ = 35°",
      ],
      correctIndex: 1,
      explanation:
        "Link 1's position only depends on θ₁. If Link 1 hits the obstacle at θ₁ = 35°, the arm is in collision regardless of how the elbow θ₂ is bent.",
    },
    modernRoboticsNote:
      "Modern arm planners like MoveIt, cuRobo, and MuJoCo-based trajectory optimizers never actually draw a full grid in 7D C-space — instead, they query fast signed-distance collision checks at candidate joint vectors q along a path.",
  },

  "c3-m2": {
    moduleId: "c3-m2",
    readTime: "7 min read",
    intro:
      "Once you have a clean 2D map — either a floorplan for a wheeled robot or a 2-joint C-space grid — the next question is simple: how does software actually find a path from Start to Goal without wandering around forever?",
    sectionsBeforeSandbox: [
      {
        heading: "Turning a continuous floor into a checkerboard",
        paragraphs: [
          "Computers prefer discrete steps over infinite continuous rooms, so mobile robots slice the floor into a grid of small squares called an occupancy grid. Each cell holds a belief: open floor, solid wall, or unknown territory.",
          "In real warehouse and home robots, you rarely want to hug walls at zero clearance. So we layer a costmap on top of the occupancy grid — inflating obstacles slightly and adding a soft penalty to cells right next to furniture so the planner naturally stays near the middle of hallways.",
        ],
      },
      {
        heading: "BFS, Dijkstra, and why A* feels so much smarter",
        paragraphs: [
          "With a grid in hand, three classic graph search algorithms show up everywhere:",
        ],
        bullets: [
          "Breadth-First Search (BFS): expands outward in even rings like ripples in a pond. It finds the fewest-step path on an unweighted grid, but ignores movement costs and looks equally hard in the wrong direction.",
          "Dijkstra's Algorithm: expands the lowest total cost-so-far first. It handles variable terrain or wall-proximity costs cleanly, though it still searches blindly in every direction around the start.",
          "A* Search: keeps Dijkstra's exact cost-so-far g(n), then adds a guess h(n) — usually straight-line or Manhattan distance — for how far the goal still is. Sorting by f(n) = g(n) + h(n) pulls the search cone straight toward the goal.",
        ],
      },
    ],
    sandboxPrompt:
      "Switch between BFS, Dijkstra, and A* on the U-Trap and Narrow Gap maps below, or click cells to build your own maze. Watch how many squares each algorithm has to visit before reaching the goal.",
    sectionsAfterSandbox: [
      {
        heading: "Why the heuristic cannot lie too much",
        paragraphs: [
          "You might wonder: if adding a heuristic speeds things up, why not multiply h(n) by 10 to race straight for the goal? You can, and weighted A* often runs much faster — but you give up optimality.",
          "A* only guarantees the true shortest path when its heuristic h(n) never overestimates the real remaining cost (called an admissible heuristic). Straight-line Euclidean distance never overestimates because you can never travel shorter than a crow flies. Once h(n) stays optimistic, A* explores far fewer cells than Dijkstra while still finding the exact optimal path.",
        ],
      },
    ],
    mathTakeaway: {
      title: "The A* priority score",
      formula: "f(n) = g(n) + h(n)   with   0 ≤ h(n) ≤ h*(n)",
      explanation:
        "g(n) is the known cost paid from start to cell n, and h(n) is an admissible estimate of the remaining cost to the goal. Keeping h(n) ≤ true remaining cost h*(n) guarantees A* returns an optimal path.",
    },
    checkYourIntuition: {
      question:
        "On a U-shaped cul-de-sac pointing toward the goal, what happens to standard A* compared to a naive greedy search that only follows h(n)?",
      options: [
        "A* gets permanently stuck inside the U-trap",
        "A* hits the inside of the U, sees g(n) rising while paths around the wings stay competitive, and routes cleanly around the outside",
        "A* teleports over the wall using the heuristic",
      ],
      correctIndex: 1,
      explanation:
        "Because A* balances g(n) + h(n), dead-end cells inside the trap accumulate high g(n) without escaping, so the priority queue naturally backtracks and expands around the outer rim.",
    },
    modernRoboticsNote:
      "Grid planners like Nav2's Smac Planner (Hybrid A*) still power most autonomous mobile robots in warehouses and hospitals, extending 2D A* with heading angle θ so cars and forklifts don't try to slide sideways.",
  },

  "c3-m3": {
    moduleId: "c3-m3",
    readTime: "7 min read",
    intro:
      "Grid search feels almost unstoppable in 2D — until you try running A* on a 7-joint robot arm. The first time I computed how much RAM a naive 7D grid takes, I thought I had misplaced a decimal point.",
    sectionsBeforeSandbox: [
      {
        heading: "The grid explosion in 6 and 7 dimensions",
        paragraphs: [
          "Suppose you discretize each joint of a robot arm into just 50 bins — roughly 7 degrees per step, which isn't even very fine. For a 2-link arm, 50 × 50 is 2,500 cells. Easy.",
          "Now try a standard 6-DOF industrial arm: 50⁶ is 15.6 billion cells. On a 7-DOF arm like a Franka Panda, 50⁷ is 781 billion cells. You cannot store that grid in memory, let alone run A* over it before the battery dies. That exponential blowup is the curse of dimensionality.",
        ],
      },
      {
        heading: "Throwing random darts instead of painting every square",
        paragraphs: [
          "Instead of visiting every grid cell in order, sampling-based planners toss random configurations into C-space and check whether they are collision-free. Two families dominate real robotics libraries:",
        ],
        bullets: [
          "Probabilistic Roadmaps (PRM): scatter random valid points across the whole space, connect nearby points with collision-free straight lines to build a reusable highway network, then run graph search on that sparse roadmap.",
          "Rapidly-Exploring Random Trees (RRT): grow a single branching tree outward from the start pose. Each step picks a random target point in space, finds the nearest existing tree node, and extends one small step toward it — naturally pulling branches into unexplored rooms.",
          "RRT*: keeps the fast exploration of RRT, then rewires nearby branches whenever a new sample offers a shorter route back to the start, gradually straightening jagged random paths toward optimal ones.",
        ],
      },
    ],
    sandboxPrompt:
      "Select RRT in the pathfinding sandbox below and test it on the Narrow Gap map. Notice how the tree reaches across open regions quickly, why its first path zigzags, and why squeezing through a tiny doorway takes many samples.",
    sectionsAfterSandbox: [
      {
        heading: "Probabilistic completeness and the narrow-passage headache",
        paragraphs: [
          "Because RRT never builds a uniform grid, it works just as easily in 7 or 14 dimensions as it does in 2D. If a valid path exists, the odds of finding one approach 100% as you add more samples — a property called probabilistic completeness.",
          "The catch is narrow doorways. Random darts mostly land in big open rooms, so threading through a keyhole takes patience (or goal-biasing and bidirectional RRT-Connect, which grows two trees toward each other from both start and goal at once). And raw RRT paths look jittery and circuitous, which is why we always smooth them afterward.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Why grids fail while trees scale",
      formula: "Grid cells = N^d   vs.   RRT step: q_new = q_near + ε · (q_rand − q_near) / ‖q_rand − q_near‖",
      explanation:
        "Grid size grows exponentially with dimension d, making N^d hopeless past 3–4 DOF. RRT only stores sampled vertices and straight local segments, scaling to 7+ DOF arms and multi-robot teams.",
    },
    checkYourIntuition: {
      question:
        "Why does standard RRT almost always produce a jagged, longer-than-necessary path on its first solution, whereas RRT* improves it over time?",
      options: [
        "RRT forbids straight lines between nodes",
        "RRT stops as soon as any branch touches the goal and never rewires existing parent edges when a better shortcut appears",
        "RRT uses Manhattan distance instead of Euclidean distance",
      ],
      correctIndex: 1,
      explanation:
        "Vanilla RRT only connects each new sample to its single nearest neighbor and never revisits older edges. RRT* checks a neighborhood radius and rewires parent links whenever a shorter path through the new node is collision-free.",
    },
    modernRoboticsNote:
      "Bidirectional RRT-Connect (inside OMPL and MoveIt) is still one of the most common default arm planners in factories and research labs, often paired with trajectory optimization or GPU-parallelized rollouts like cuRobo.",
  },

  "c3-m4": {
    moduleId: "c3-m4",
    readTime: "6 min read",
    intro:
      "Global planners like A* and RRT are great when you know the whole map ahead of time. Out in the real world, someone steps into the aisle with a pallet jack, and your robot has 50 milliseconds to decide how not to hit them.",
    sectionsBeforeSandbox: [
      {
        heading: "Goals that pull, obstacles that push",
        paragraphs: [
          "One of the cleanest mental models for reactive avoidance is the Artificial Potential Field. Picture your robot as a marble rolling on a stretchy rubber sheet.",
          "You poke the sheet down at the goal so everything slopes smoothly toward it (an attractive potential), and you push sharp tents upward under every detected obstacle (repulsive potentials). Compute the downhill slope at your robot's current position, and you immediately get a steering velocity — no full graph search needed.",
        ],
      },
      {
        heading: "Where rubber-sheet physics gets trapped",
        paragraphs: [
          "Potential fields are fast and intuitive, which is why people fall in love with them — until their robot parks itself right in front of a couch and shivers in place. When the forward pull of the goal exactly cancels the backward push of an obstacle directly ahead, the net slope hits zero. That dead spot is a local minimum.",
          "To avoid getting stuck while still respecting wheel speed and turning limits, mobile robots commonly use the Dynamic Window Approach (DWA) instead:",
        ],
        bullets: [
          "Look only at velocities (linear v, angular ω) the motors can actually reach in the next fraction of a second — that's the 'dynamic window'.",
          "Simulate short forward arcs (say 1.5 seconds ahead) for dozens of candidate (v, ω) pairs.",
          "Discard any arc that clips an obstacle, then score the surviving arcs by heading toward the goal, speed, and clearance.",
        ],
      },
    ],
    sandboxPrompt:
      "Open the companion marimo notebook (04_local_reactive_obstacle_avoidance.py) to place obstacles directly between start and goal, watch a pure potential-field robot stall in a local minimum, and compare how DWA samples short collision-free velocity arcs around the corner.",
    sectionsAfterSandbox: [
      {
        heading: "Pairing a global map with a fast local reflex",
        paragraphs: [
          "Notice the natural division of labor here. DWA only looks a couple of seconds ahead, so on its own it can still get fooled by a long dead-end corridor. Meanwhile, A* knows the whole building layout, but takes too long to re-run from scratch every 20 milliseconds when a person walks by.",
          "Almost every practical navigation stack puts them together: a global planner lays down a coarse breadcrumb trail every second or two, and a local reactive controller like DWA or MPPI follows the next local breadcrumb while dodging surprise obstacles at high frequency.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Potential field force balance",
      formula: "F_total(x) = −∇U_att(x) − ∇U_rep(x)",
      explanation:
        "The attractive gradient pulls toward the goal while the repulsive gradient pushes away inside an obstacle's influence radius. Whenever those two vectors cancel to zero away from the goal, the robot stalls in a local minimum.",
    },
    checkYourIntuition: {
      question:
        "Why does the Dynamic Window Approach (DWA) restrict its candidate (v, ω) arcs to a small 'window' around the robot's current speed instead of testing any speed up to top speed?",
      options: [
        "Because sensors stop working at high speeds",
        "Because real motors have acceleration limits — the robot can only reach velocities within ±a_max·Δt during the next control tick",
        "Because spinning in place is mathematically illegal in DWA",
      ],
      correctIndex: 1,
      explanation:
        "A robot moving at 1.2 m/s cannot instantly jump to -1.0 m/s in 50 ms. Filtering to dynamically reachable (v, ω) pairs guarantees the winning arc is actually physically drivable.",
    },
    modernRoboticsNote:
      "In modern robotics, DWA's sample-rollout idea evolved directly into Model Predictive Path Integral (MPPI) control and learned local planners, which roll out thousands of short trajectories in parallel on a GPU against live depth or LiDAR costmaps.",
  },

  "c3-m5": {
    moduleId: "c3-m5",
    readTime: "7 min read",
    intro:
      "If you send a raw A* or RRT waypoint list straight to a robot's motors, the machine will shudder, slam into corners, and sound like it's shaking its own bolts loose. A geometric path only tells you where to go — not when to be there or how smoothly to accelerate.",
    sectionsBeforeSandbox: [
      {
        heading: "From geometric breadcrumbs to time-stamped motion",
        paragraphs: [
          "Think about driving to a grocery store. Knowing the turn-by-turn street route is a path. Deciding to ease onto the gas, cruise at 35 mph, and feather the brake before the red light is a trajectory — a path parameterized by time, q(t).",
          "Real actuators cannot teleport from zero speed to full speed in zero seconds (infinite acceleration), and gearboxes hate instantaneous jumps in acceleration (infinite jerk). Every motion controller needs smooth time profiles that stay inside hardware limits.",
        ],
      },
      {
        heading: "Trapezoidal ramps vs. minimum-jerk splines",
        paragraphs: [
          "Two classic velocity profiles show up on nearly every conveyor, CNC machine, and robot arm:",
        ],
        bullets: [
          "Trapezoidal velocity profile: accelerate at full +a_max up to v_max, cruise flat, then brake at −a_max. It finishes the move as fast as possible for given (v_max, a_max), or collapses into a triangle on short moves — at the cost of sharp corners in velocity (infinite jerk spikes).",
          "Minimum-jerk (quintic) polynomial: fits a 5th-degree curve q(t) with zero velocity and zero acceleration at both start and finish. Velocity becomes a smooth bell curve, acceleration rises and falls gently, and jerk stays continuous and bounded.",
        ],
      },
    ],
    sandboxPrompt:
      "Adjust travel distance Δq, v_max, and a_max below, then flip between Trapezoidal and Minimum-Jerk (Quintic). Compare the sharp acceleration steps and jerk spikes on the trapezoidal profile against the smooth S-shaped curves of the quintic spline.",
    sectionsAfterSandbox: [
      {
        heading: "Trading milliseconds for mechanical kindness",
        paragraphs: [
          "Look closely at the total duration T when you toggle modes under the same v_max and a_max bounds. The trapezoidal profile always gets there slightly faster because it spends time pinned right at the hardware ceiling.",
          "The quintic minimum-jerk profile takes a bit longer, yet it dramatically cuts vibration, prevents drinks from sloshing on a tray, and reduces wear on belts and harmonic drives. When chaining multiple waypoints together, cubic or quintic splines keep velocity and acceleration continuous across every intermediate corner so the arm glides instead of stopping and starting at every dot.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Quintic minimum-jerk time scaling",
      formula: "q(τ) = q₀ + Δq · (10τ³ − 15τ⁴ + 6τ⁵),   τ = t / T ∈ [0, 1]",
      explanation:
        "This unique 5th-degree polynomial satisfies zero velocity and zero acceleration at τ = 0 and τ = 1 while minimizing the integral of squared jerk ∫ j(t)² dt over the move.",
    },
    checkYourIntuition: {
      question:
        "Suppose you command a short 0.3 m move with a high v_max = 3.0 m/s and moderate a_max = 1.5 m/s². What happens to a trapezoidal velocity profile?",
      options: [
        "It refuses to move because v_max wasn't reached",
        "It never reaches v_max and collapses into a triangular profile, accelerating halfway and immediately braking",
        "It automatically switches to a constant-speed rectangle",
      ],
      correctIndex: 1,
      explanation:
        "When Δq < v_max² / a_max, there isn't enough distance to accelerate all the way to v_max and brake back down. The cruise phase vanishes and the trapezoid becomes a triangle.",
    },
    modernRoboticsNote:
      "Industrial arms and diffusion/VLA action-chunking policies alike rely on smooth trajectory execution: libraries like Ruckig compute jerk-limited S-curve profiles online in microseconds, while robot controllers interpolate policy waypoints at 100–1000 Hz.",
  },
};
