import type { LessonContent } from "./lessonTypes";

export const COURSE_2_LESSONS: Record<string, LessonContent> = {
  "c2-m1": {
    moduleId: "c2-m1",
    readTime: "8 min read",
    intro:
      "In Course 1, every robot we drew was a single chain of links bolted end to end. That mental picture held up great until the first time I opened a real **quadruped** (four-legged robot) model in a simulator: a torso doesn't lead to one tip — it branches out into four legs, each with three joints of its own, plus depth cameras bolted onto the nose and tail.",
    sectionsBeforeSandbox: [
      {
        heading: "From single chains to an HTML DOM for hardware",
        paragraphs: [
          "If you have ever inspected an HTML page in your browser, you already understand **kinematic trees**. An HTML document starts at one root `<body>` tag and branches into header, main, and footer `<div>` containers. Child `<div>` elements move with their parent container, and no `<div>` is ever allowed to wrap back around and become its own grandparent.",
          "Robot descriptions use the exact same strict parent-to-child hierarchy. A quadruped's trunk acts as the root node and branches into four hip links, which branch into thighs, calves, and feet; a humanoid branches from its pelvis into two legs, a spine, two arms, and a head. Keeping the graph strictly **acyclic** (no closed loops) guarantees every part of the robot has one unambiguous path back to the root, so computing 3D poses stays fast and predictable.",
        ],
      },
      {
        heading: "Reading URDF and MJCF without drowning in XML",
        paragraphs: [
          "When you load a robot into ROS, MuJoCo, Isaac Sim, or Drake, it almost always arrives as an XML file — either **URDF** (Unified Robot Description Format) or MuJoCo's **MJCF**. Think of `<link>` tags as HTML `<div>` blocks for physical parts, and `<joint><origin>` tags as CSS `transform` offsets positioning each child relative to its parent:",
        ],
        bullets: [
          "**Links** (`<link>` in URDF, `<body>` in MJCF): the rigid physical pieces — a forearm, a shin, a sensor bracket — storing mass, **inertia** (resistance to spinning or accelerating), visual meshes, and collision shapes.",
          "**Joints** (`<joint>`): the moving hinges or sliders connecting one parent link to one child link. Common types are `revolute` (a hinge with min/max angle stops), `continuous` (unlimited 360° wheel spin, unlike `revolute`), `prismatic` (a straight-line slider), and `fixed` (bolted tight).",
          "**Mounting offsets & axes**: `<origin xyz=\"...\" rpy=\"...\"/>` shifts the child joint in meters (`xyz`) and tilts it using `rpy` (`roll pitch yaw` angles in radians) relative to the parent frame, while `<axis>` picks the 3D unit vector it spins or slides along.",
        ],
        codeSnippet: {
          language: "xml",
          caption: "Minimal URDF parent link and revolute child joint with annotated attributes",
          code: `<link name="upper_arm"/>

<joint name="elbow_joint" type="revolute">
  <parent link="upper_arm"/>
  <child link="forearm"/>
  <!-- CSS-like offset from parent: +0.30m along X, zero roll/pitch/yaw tilt (radians) -->
  <origin xyz="0.30 0 0" rpy="0 0 0"/>
  <!-- Spin around local Z axis; limit angle (rad), effort (max torque N·m), speed (rad/s) -->
  <axis xyz="0 0 1"/>
  <limit lower="-2.4" upper="2.4" effort="40.0" velocity="6.0"/>
</joint>`,
        },
      },
    ],
    sandboxPrompt:
      "Switch between the Articulated Arm and Branched Quadruped presets below. Drag the link length and capsule radius sliders, and watch how the live URDF XML updates each `<origin>` offset and `<geometry>` tag in real time.",
    sectionsAfterSandbox: [
      {
        heading: "Why origin offsets and effort limits save real hardware",
        paragraphs: [
          "Look closely at how `<origin xyz=\"...\" rpy=\"...\"/>` places the elbow right at the far tip of the upper arm. Flip one minus sign or mix up millimeters with meters in that tag — a bug I have shipped more times than I'd like to admit — and a robot dog's knees will spawn floating three meters behind its hips.",
          "The `<limit>` tag is your hardware safety contract. Real **servos** (motors with built-in angle sensors) hit mechanical hard stops, gearboxes strip under excessive load, and internal ribbon cables snap if twisted too far. Setting `lower` and `upper` angle stops, `velocity` ceilings, and `effort` (URDF's word for max motor force or torque) lets simulators, motion planners, and reinforcement learning policies respect physical bounds before your code ever touches metal.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Parent-to-child transform along a tree edge",
      formula: "T_parent←child(q) = T_origin(xyz, rpy) · T_joint(axis, q)",
      explanation:
        "Stepping across one joint in a kinematic tree multiplies two 4×4 transforms: a fixed mounting offset placing the joint bracket on the parent link, followed by variable motion driven by the joint value `q`.",
      symbolTable: [
        {
          symbol: "T_parent←child(q)",
          meaning: "4×4 pose of the child link measured in its parent link's coordinate frame",
        },
        {
          symbol: "T_origin(xyz, rpy)",
          meaning: "Fixed 4×4 mounting offset from `<origin xyz=\"...\" rpy=\"...\"/>` (meters and roll-pitch-yaw radians)",
        },
        {
          symbol: "T_joint(axis, q)",
          meaning: "Variable 4×4 rotation or slide around `<axis>` by the current joint position `q`",
        },
        {
          symbol: "q",
          meaning: "Single joint's current angle (radians) for a hinge or travel distance (meters) for a slider",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "In a standard URDF kinematic tree for a quadruped (four-legged robot), which parent-child relationship is valid?",
      options: [
        "Torso (parent) → Front-Left Hip (child), and Front-Left Hip (parent) → Front-Left Thigh (child)",
        "Front-Left Foot (parent) → Torso (child) AND Torso (parent) → Front-Left Hip (child) forming a closed loop",
        "All four feet listed as simultaneous parents of the torso",
      ],
      correctIndex: 0,
      explanation:
        "A kinematic tree is strictly **acyclic** (no loops): every link except the root has exactly one parent, branching outward from the trunk toward each limb.",
    },
    modernRoboticsNote:
      "MuJoCo's MJCF format is especially popular in GPU-accelerated robot learning because it natively models contact friction, nested `<body>` tags, and **closed-loop tendons** (cables or four-bar linkages routed across multiple joints that pure tree URDFs cannot express cleanly), while URDF remains the universal exchange format across ROS and CAD exporters.",
  },

  "c2-m2": {
    moduleId: "c2-m2",
    readTime: "8 min read",
    intro:
      "The first time I exported a robot arm straight from **CAD** (3D hardware design software like SolidWorks or Fusion) into a physics simulator, my frame rate tanked from 60 FPS to a slideshow. The bottleneck wasn't gravity or motor math — I was accidentally asking the collision engine to check every tiny screw head, vent slot, and **chamfer** (beveled edge) on a 40,000-triangle mesh every millisecond.",
    sectionsBeforeSandbox: [
      {
        heading: "Two shapes per link: one for cameras, one for physics",
        paragraphs: [
          "Video games solved this problem decades ago. On screen, a character might wear flowing robes, boots, and shoulder armor, while under the hood the physics engine treats them as one smooth vertical pill so they glide past doorways without snagging a belt buckle on the wall.",
          "Every `<link>` in URDF or MJCF splits geometry the exact same way into `<visual>` and `<collision>`. Your `<visual>` tag points to the detailed `.obj` or `.stl` mesh so humans and simulated RGB cameras see realistic hardware. Your `<collision>` tag swaps that heavy mesh for simple **convex** shapes — smooth solids with zero dents, holes, or inward caves (think of a pill or a brick, rather than a hollow coffee mug).",
        ],
      },
      {
        heading: "O(1) pure math vs. O(N²) triangle soup on GPUs",
        paragraphs: [
          "Why does that swap speed things up by orders of magnitude? Comparing two 40,000-triangle meshes means wading through thousands of triangle pairs (`O(N²)` in the worst case), full of irregular `if/else` branches that stall parallel GPU threads. Worse, when two sharp mesh edges clip each other, the **contact normal** — the perpendicular surface arrow telling the physics engine which direction to push touching parts apart — can flip wildly from frame to frame and make a robot jitter.",
          "By contrast, testing a point or sphere against a **capsule** (a line segment padded by a radius `r`) is `O(1)` — roughly a dozen lines of branch-free vector math with a clean, smooth contact normal everywhere:",
        ],
        bullets: [
          "**Spheres**: fastest check of all — measure center-to-center distance and subtract `r₁ + r₂`.",
          "**Capsules** (swept spheres): a segment `[a, b]` thickened by radius `r`. Great for shins, forearms, and fingers because rounded end-caps slide smoothly over steps without catching corners.",
          "**Boxes**: clean and exact for flat parallel-jaw grippers, table tops, and rectangular battery packs.",
        ],
        codeSnippet: {
          language: "python",
          caption: "O(1) signed distance from point p to a capsule segment [a, b] with radius r",
          code: `import numpy as np

def point_to_capsule_distance(p: np.ndarray, a: np.ndarray, b: np.ndarray, r: float) -> float:
    ab = b - a
    # Project p onto line ab and clamp t to [0, 1] so we stay on the segment
    t = np.clip(np.dot(p - a, ab) / np.dot(ab, ab), 0.0, 1.0)
    closest_on_bone = a + t * ab
    return float(np.linalg.norm(p - closest_on_bone) - r)  # <= 0 means touching!`,
        },
      },
    ],
    sandboxPrompt:
      "Use the Visual vs. Collision opacity slider in the inspector below to fade out the detailed arm and quadruped silhouettes and reveal the underlying collision capsules and spheres. Notice the primitive count badge as you switch presets.",
    sectionsAfterSandbox: [
      {
        heading: "Snug envelopes and self-collision checks",
        paragraphs: [
          "Good collision primitives fit like a tailored wetsuit: snug enough that a gripper can still reach inside a narrow tote bin, yet inflated by two or three millimeters so protruding cable bundles never scrape metal.",
          "Those fast capsule checks don't just guard against tables and walls. Motion planners and simulators also run **self-collision** checks between non-adjacent links on the same robot — making sure a quadruped's front calf never swings through its own opposite knee — thousands of times per second.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Point-to-capsule signed distance",
      formula: "d = ‖p − clamp_segment(p, a, b)‖ − r",
      explanation:
        "Clamping a single dot product finds the nearest point on the capsule's centerline bone `[a, b]`. Subtracting radius `r` gives signed clearance `d` (`d <= 0` means contact), and the vector from that bone point through `p` gives a smooth contact normal automatically.",
      symbolTable: [
        {
          symbol: "p",
          meaning: "3D query point `[x, y, z]` being tested against the capsule",
        },
        {
          symbol: "a, b",
          meaning: "3D start and end points of the capsule's internal centerline segment",
        },
        {
          symbol: "clamp_segment(p, a, b)",
          meaning: "Point on segment `[a, b]` closest to `p`, found by clamping projection `t` to `[0, 1]`",
        },
        {
          symbol: "r",
          meaning: "Radius inflating the line segment into a rounded 3D pill",
        },
        {
          symbol: "d",
          meaning: "Signed surface clearance in meters (`d > 0` separated, `d = 0` touching, `d < 0` overlapping)",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "You are simulating 4,096 parallel quadruped robots on a GPU to train a walking policy. What happens if you point `<collision>` directly at 40,000-triangle CAD meshes instead of capsules?",
      options: [
        "Nothing changes — GPUs ignore `<collision>` tags during walking",
        "Collision checks slow down drastically from branching triangle tests, and sharp mesh edges produce noisy contact normals",
        "The robot walks faster because extra triangles create better floor traction",
      ],
      correctIndex: 1,
      explanation:
        "High-triangle meshes blow up GPU memory and thread divergence while sharp non-convex edges snag and chatter; capsules run in constant `O(1)` math and yield smooth contact normals.",
    },
    modernRoboticsNote:
      "GPU physics engines like MuJoCo MJX, Isaac Lab, and Genesis lean heavily on primitive geoms — especially spheres, capsules, and convex decompositions — so thousands of environments can step contact physics in lockstep inside single GPU kernels.",
  },

  "c2-m3": {
    moduleId: "c2-m3",
    readTime: "9 min read",
    intro:
      "If two engineers measure the exact same 6-joint robot arm from scratch, they can easily pick completely different places to glue intermediate coordinate frames — and end up with forward kinematics code that disagrees on every sign. Because this module focuses on 3D frame conventions through our companion Python notebook rather than a browser canvas, let's build rock-solid visual intuition right here first.",
    sectionsBeforeSandbox: [
      {
        heading: "Denavit-Hartenberg (DH): deeply nested relative CSS",
        paragraphs: [
          "Back in 1955, Jacques Denavit and Richard Hartenberg asked how few numbers could describe the step from one joint hinge to the next. A general 3D offset takes 6 numbers (`x, y, z, roll, pitch, yaw`). By forcing strict alignment rules — every frame's Z-axis must lie along its joint hinge, and its X-axis must lie along the common perpendicular line to the **next** hinge — **Denavit-Hartenberg (DH)** compresses each link into a 4-column datasheet row: link length `a`, link twist `α`, link offset `d`, and joint angle `θ`.",
          "Working with DH feels a lot like positioning UI elements with deeply nested relative CSS offsets that obey weird layout constraints. It works fine on serial industrial arms (Universal Robots and FANUC still print DH tables in their manuals), yet the moment two hinges are nearly parallel, that 'common perpendicular' shoots meters off into empty air! Worse, robotics split into two competing dialects — **Standard DH** and **Modified DH** — that swap matrix order and silently break code if you guess wrong.",
        ],
      },
      {
        heading: "Product of Exponentials (PoE): one clean snapshot at home",
        paragraphs: [
          "Modern libraries like Pinocchio, Drake, and Lynch & Park's **Modern Robotics** textbook prefer a much calmer mental model called **Product of Exponentials (PoE)**. Instead of inventing finicky intermediate frames at every elbow and wrist, you park the robot in one relaxed **home pose** (all joint angles `θᵢ = 0`), take a single global snapshot `M` of where the gripper sits in the base frame, and measure every joint's 3D hinge line right there.",
          "Why does PoE call each joint a **screw axis** `Sᵢ = (ωᵢ, vᵢ)`? Think about turning a wood screw with a screwdriver: spinning and sliding along an axis are part of one unified 3D motion (called a screw). Even for a pure hinge with spin direction `ωᵢ`, if that hinge sits off to the side at point `pᵢ` rather than passing through `[0, 0, 0]`, rotating around it swings the origin through an arc with linear velocity `vᵢ = −ωᵢ × pᵢ`. Packing `(ωᵢ, vᵢ)` together captures both pure hinges (`ωᵢ ≠ 0`) and straight prismatic sliders (`ωᵢ = 0`, `vᵢ` = slide direction) in one 6-number vector!",
        ],
      },
      {
        heading: "Decoding exp([Sᵢ] θᵢ) for programmers — zero scary calculus",
        paragraphs: [
          "When you first see `exp([Sᵢ] θᵢ)` in a paper, the notation looks needlessly cryptic. If you write JavaScript or Python, `[Sᵢ]` is **not** an array literal — square brackets here are math shorthand for rearranging the 6 numbers of `Sᵢ` into a `4×4` rate matrix. And `exp(...)` doesn't mean you are solving differential equations by hand; it is simply the 3D generalization of Euler's circle formula `e^(iθ) = cos θ + i sin θ`.",
          "In real code, `exp([Sᵢ] θᵢ)` is just a 10-line helper function `screw_to_matrix(S_i, theta_i)` (built on Rodrigues' rotation formula) that turns `(hinge_axis, angle)` into a standard `4×4` transform matrix! Forward kinematics for an `n`-joint arm becomes a five-line loop:",
        ],
        codeSnippet: {
          language: "python",
          caption: "Space-frame Product of Exponentials (PoE) forward kinematics as a simple loop",
          code: `import numpy as np

def forward_kinematics_poe(screw_axes: list[np.ndarray], thetas: list[float], home_M: np.ndarray) -> np.ndarray:
    T = np.eye(4)
    for S_i, theta_i in zip(screw_axes, thetas):
        # screw_to_matrix computes exp([S_i] * theta_i) -> standard 4x4 transform matrix
        T = T @ screw_to_matrix(S_i, theta_i)
    return T @ home_M  # Apply joint motions onto the relaxed home snapshot M`,
        },
      },
    ],
    sandboxPrompt:
      "Open the companion marimo notebook for Module 2.3 (`03_standardized_arm_conventions.py`) to inspect a 3D arm's DH table side-by-side with its PoE home matrix `M` and screw axes `Sᵢ`, and verify in Python that both land on the exact same `4×4` gripper pose.",
    sectionsAfterSandbox: [
      {
        heading: "When to read DH vs. when to write PoE",
        paragraphs: [
          "My rule of thumb is simple: know how to **read** DH tables so vendor datasheets never intimidate you, and reach for **PoE** (or URDF trees) whenever you write kinematics from scratch.",
          "Because PoE measures everything once in the global base frame while the robot stands still at home, parallel hinges never divide by zero, you never argue about where intermediate X-axes point, and branching into two arms or four legs works without changing a single rule.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Product of Exponentials (Space Frame)",
      formula: "T(q) = exp([S₁] θ₁) · exp([S₂] θ₂) · … · exp([Sₙ] θₙ) · M",
      explanation:
        "Start from the end-effector's `4×4` home pose `M` when all joints are zero, and multiply one `4×4` screw transform `exp([Sᵢ] θᵢ)` per joint from base (`1`) to tip (`n`).",
      symbolTable: [
        {
          symbol: "T(q)",
          meaning: "Final 4×4 pose of the gripper in the base frame at joint vector `q = [θ₁, …, θₙ]`",
        },
        {
          symbol: "M",
          meaning: "4×4 'home' snapshot of the gripper when every joint angle `θᵢ = 0`",
        },
        {
          symbol: "Sᵢ = (ωᵢ, vᵢ)",
          meaning: "6-number screw axis of joint `i` at home: 3D spin axis `ωᵢ` plus origin-swing velocity `vᵢ = −ωᵢ × pᵢ`",
        },
        {
          symbol: "[Sᵢ]",
          meaning: "Math bracket notation packing the 6 numbers of `Sᵢ` into a 4×4 twist matrix (not a list literal!)",
        },
        {
          symbol: "exp([Sᵢ] θᵢ)",
          meaning: "4×4 transform matrix (`screw_to_matrix(S_i, theta_i)`) rotating/sliding space around `Sᵢ` by `θᵢ`",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "Why do modern robotics libraries prefer Product of Exponentials (or URDF trees) over classical Denavit-Hartenberg (DH) tables for general robots?",
      options: [
        "DH parameters can only represent prismatic sliders, not revolute hinges",
        "PoE only needs one global base frame plus the home snapshot `M`, avoiding brittle per-link alignment rules and parallel-hinge edge cases",
        "PoE computes 3D rotations without sines or cosines",
      ],
      correctIndex: 1,
      explanation:
        "PoE measures every joint's screw axis in a single shared frame at `q = 0`, dodging DH's tricky common-normal rules, dialect mix-ups, and parallel-axis singularities.",
    },
    modernRoboticsNote:
      "Here is a great payoff waiting in Module 2.4: those exact screw axes `Sᵢ` from PoE aren't just for static poses — once updated to the robot's current angles and stacked side-by-side as columns, they immediately form the **Jacobian** matrix that controls 3D robot speed!",
  },

  "c2-m4": {
    moduleId: "c2-m4",
    readTime: "9 min read",
    intro:
      "Forward kinematics answers 'If my joints sit at angles `q`, where is my hand?' That's great for static snapshots, yet real robots move continuously. The moment you want a gripper to glide smoothly across a tabletop in a straight line, you have to connect **joint speeds** to **hand velocity**.",
    sectionsBeforeSandbox: [
      {
        heading: "Overdots and the Jacobian as a finite-difference check",
        paragraphs: [
          "First, let's clear up a piece of physics shorthand you will see everywhere: a dot sitting on top of a variable — like `q̇` (read 'q-dot') or `θ̇₁` ('theta-one-dot') — simply means **velocity** (rate of change per second). In code, `q` is `joint_angles` in radians, and `q̇` is `joint_speeds` in radians per second.",
          "How do you find how fast the hand moves when each joint spins? Imagine nudging **only** the shoulder by a tiny `eps = 1e-5` radians while freezing every other joint, measuring how far `(x, y)` moved, and dividing by `eps`. That sensitivity vector is Column 1 of the **Jacobian matrix** `J(q)`. Repeat that nudge for each joint and stack the columns side-by-side — zero mystery, just a multi-joint speed lookup table:",
        ],
        codeSnippet: {
          language: "python",
          caption: "Computing the Jacobian matrix J(q) numerically via tiny joint nudges",
          code: `import numpy as np

def numerical_jacobian(fk_xy, q: np.ndarray, eps: float = 1e-5) -> np.ndarray:
    J = np.zeros((2, len(q)))
    for i in range(len(q)):
        nudge = np.zeros_like(q); nudge[i] = eps
        J[:, i] = (fk_xy(q + nudge) - fk_xy(q)) / eps  # Column i = hand tip sensitivity to joint i
    return J`,
        },
      },
      {
        heading: "Speed ovals, singular values, and why straight arms lock up",
        paragraphs: [
          "Once you have `J(q)`, multiplying `v = J(q) · q̇` converts any `joint_speeds` vector into hand velocity `v = [vₓ, vᵧ]`. Notice `(q)` in `J(q)`: as your elbow bends, the sensitivity arrows rotate, so controllers recompute `J(q)` every control tick.",
          "Now ask: 'If my motors share a unit speed budget (`‖q̇‖ ≤ 1`), what hand velocities can I achieve right now?' Plotting all reachable `v` vectors traces the green **manipulability ellipse** around the gripper! Calling `np.linalg.svd(J)` gives you its **singular values** `σ_max` and `σ_min` — literally just the **longest and shortest radii** of that green speed oval.",
          "When your elbow is bent near `90°`, both radii are healthy and the hand moves easily in any 2D direction. Stretch the arm dead straight (`θ₂ = 0°`), however, and both the shoulder and the elbow push the hand **purely sideways** along the exact same line! Neither joint can push the hand outward along the bones. Geometrically, 2D freedom collapses into a 1D line — called **rank loss** — flattening the oval (`σ_min = 0`, a **singularity**).",
        ],
      },
    ],
    sandboxPrompt:
      "Move the `θ₁` and `θ₂` sliders below and watch the green velocity manipulability ellipse morph around the gripper tip. Drag `θ₂` toward `0°` or `±180°` until the Near Singularity badge lights up and see `σ_min / σ_max` collapse.",
    sectionsAfterSandbox: [
      {
        heading: "Safe division near singularities: Damped Least Squares",
        paragraphs: [
          "Why do naive velocity controllers go haywire near `θ₂ = 0°`? Because running kinematics backward (`q̇ = J⁻¹ v_des`) is matrix division: in 1D, dividing a desired outward speed by radius `s` computes `1 / s`. As `s → 0`, `1 / s` explodes toward `Infinity` (a hardware `ZeroDivisionError`), commanding violent motor speeds!",
          "Real controllers replace unsafe `1 / s` with a smooth safe-division trick: `s / (s² + λ²)`, where `λ` (lambda) is a tiny damping constant like `0.05`. When `s` is healthy, `λ²` barely matters; as `s → 0`, the fraction calmly glides to `0` instead of exploding! In matrix form, this lifesaver is **Damped Least Squares (DLS)**: `q̇_damped = Jᵀ (J Jᵀ + λ² I)⁻¹ v_des`.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Differential kinematics & Damped Least Squares",
      formula: "v = J(q) · q̇   |   q̇_damped = Jᵀ (J Jᵀ + λ² I)⁻¹ v_des",
      explanation:
        "Forward velocity kinematics multiplies `J(q)` by joint speeds `q̇`. Going backward from a desired hand velocity `v_des`, adding `λ² I` cushions tiny singular values (`σ_min → 0`) so motor commands stay calm near singularities.",
      symbolTable: [
        {
          symbol: "J(q)",
          meaning: "Jacobian matrix at posture `q`; column `i` tells how fast the hand moves per 1 rad/s of joint `i`",
        },
        {
          symbol: "q̇",
          meaning: "Joint velocity vector (`q-dot`, `joint_speeds` in rad/s)",
        },
        {
          symbol: "v, v_des",
          meaning: "Actual and desired end-effector velocity vectors (e.g. `[vₓ, vᵧ]` in m/s)",
        },
        {
          symbol: "I",
          meaning: "Identity matrix (`np.eye`), with `1`s on the diagonal and `0`s elsewhere",
        },
        {
          symbol: "λ",
          meaning: "Small scalar damping factor (e.g. `0.05`) preventing `Infinity` speed spikes near singularities",
        },
        {
          symbol: "σ_max / σ_min",
          meaning: "Longest and shortest radii of the manipulability speed oval (singular values from `svd(J)`)",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "A 2-link arm reaches out completely straight (`θ₂ = 0°`). You command a tiny outward radial velocity along the arm using an undamped inverse `J⁻¹ v_des`. What happens?",
      options: [
        "The green speed oval becomes a perfect circle and joint speeds stay tiny",
        "Both joints only push sideways (`σ_min = 0`, rank loss), flattening the oval and making `J⁻¹` demand infinite joint speeds",
        "Only the elbow spins gently while the shoulder stays still",
      ],
      correctIndex: 1,
      explanation:
        "At `θ₂ = 0°`, shoulder and elbow velocities point along the exact same perpendicular line (`σ_min = 0`), so asking an undamped `J⁻¹` for outward motion divides by zero.",
    },
    modernRoboticsNote:
      "VR teleoperation stacks, operational-space controllers, and learned policies outputting gripper velocities (`Δx, Δy, Δz`) run Damped Least Squares inside a 100–1000 Hz loop while monitoring `σ_min` so human operators can't accidentally whip joints near full arm extension.",
  },

  "c2-m5": {
    moduleId: "c2-m5",
    readTime: "8 min read",
    intro:
      "One of my favorite moments learning robotics was realizing you don't need a brand-new set of equations to calculate motor forces. The exact same Jacobian matrix `J(q)` that maps joint speeds to hand velocity flips sideways (`J(q)ᵀ`) to map forces pushing on the hand into holding torques at the motors.",
    sectionsBeforeSandbox: [
      {
        heading: "Power balance and locked knees: why τ = J(q)ᵀ · F works",
        paragraphs: [
          "Let's define `τ` (tau) first: it is simply the array of **motor torques** (rotational pushing effort at each joint, measured in Newton-meters `N·m`). Suppose your robot arm presses steadily against a heavy box pushing back on the gripper with force `F`. By conservation of mechanical power, mechanical power supplied by the motors (`dot(torques, joint_speeds) = τᵀ q̇`) must equal power delivered at the hand (`dot(hand_force, hand_velocity) = Fᵀ v`) for any tiny imagined motion `q̇`.",
          "Substitute `v = J(q) q̇` into `τᵀ q̇ = Fᵀ J(q) q̇`, peel off `q̇`, and transpose both sides: out pops `τ = J(q)ᵀ · F`! Think about standing up with your knees bent at `90°` vs. standing with **locked knees**. With bent knees, your thigh muscles burn energy (`τ` is huge) holding up your body weight. Lock your knees straight (a kinematic singularity!) and you can stand effortlessly all afternoon: you lost the ability to jump straight upward fast, yet your leg bones carry the vertical force `F` structurally with almost zero muscle torque `τ`!",
        ],
      },
      {
        heading: "Holonomic cursors vs. nonholonomic wheels and the ICC",
        paragraphs: [
          "Now unbolt the robot from the table and put wheels underneath it. A mouse cursor or a top-down 2D game character (`x += dx; y += dy`) is **holonomic**: it can move instantaneously in any direction on the floor without turning first. A car — or a warehouse robot on rubber tires — is **nonholonomic**: its tires roll cleanly forward and backward, yet friction stops them from sliding sideways like parallel-parking without wiggling.",
          "Because neither wheel can slip sideways, any curving motion of a wheeled robot at a given instant orbits around a single momentary pivot point on the floor called the **Instantaneous Center of Curvature (ICC)**. When a two-wheeled robot spins in place, the ICC sits dead-center between its two wheels; on a gentle curve, the ICC shifts out to the left or right along the wheel axle line; and when driving dead straight, the ICC moves infinitely far away:",
        ],
        bullets: [
          "**Differential drive** (two independent wheels + caster, like a Roomba): blends left and right wheel speeds `(v_left, v_right)` to spin in place or arc smoothly around an ICC, with zero sideways slip.",
          "**Ackermann steering** (car-like chassis): front wheels steer by angle `δ`, preventing spin-in-place turns and enforcing a minimum turning circle.",
          "**Omniwheel / mecanum** (**holonomic** base): angled barrel rollers along each wheel rim allow sideways slip on purpose, unlocking full `(vₓ, vᵧ, ω)` strafing in any direction.",
        ],
        codeSnippet: {
          language: "python",
          caption: "Converting differential-drive wheel speeds (m/s) into forward speed v and turn rate omega",
          code: `def diff_drive_kinematics(v_left: float, v_right: float, track_width: float) -> tuple[float, float]:
    linear_v = 0.5 * (v_left + v_right)              # Average wheel speed -> forward m/s
    turn_rate_omega = (v_right - v_left) / track_width  # Speed difference -> spin rad/s
    return linear_v, turn_rate_omega`,
        },
      },
    ],
    sandboxPrompt:
      "Explore the Wheeled Mobile Base Arena below! Switch between Diff-Drive, Ackermann, and Omniwheel modes, drag the wheel-speed or steering sliders, and watch how the green ICC pivot marker, velocity arrows, and 3-second rollout path respond.",
    sectionsAfterSandbox: [
      {
        heading: "Why wheel geometry shapes path planning",
        paragraphs: [
          "Compare the velocity arrows in the arena as you toggle chassis types. Omniwheel gives you a full 360° starburst of legal velocities — the robot can glide sideways through a tight doorway without rotating its body.",
          "Switch back to Diff-Drive or Ackermann, and sideways arrows disappear completely. Even though a car can eventually park in any `(x, y, θ)` spot in a lot, its nonholonomic rolling constraint forces planners (which we'll build in Course 3!) to stitch together smooth forward and reverse arcs instead of naive diagonal lines.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Static force duality & nonholonomic no-slip rule",
      formula: "τ = J(q)ᵀ · F   |   −ẋ sin(θ) + ẏ cos(θ) = 0",
      explanation:
        "Left: `J(q)ᵀ` turns a 2D/3D force `F` at the hand into motor torques `τ`. Right: projecting world velocity `[ẋ, ẏ]` onto the robot's local sideways Y-axis `[−sin θ, cos θ]` (from Module 1.2!) must equal zero when wheels cannot slip sideways.",
      symbolTable: [
        {
          symbol: "τ",
          meaning: "Vector of joint motor torques (`tau`, in Newton-meters `N·m`) required to hold or push",
        },
        {
          symbol: "J(q)ᵀ",
          meaning: "Transpose (rows and columns swapped) of the arm's Jacobian matrix at angles `q`",
        },
        {
          symbol: "F",
          meaning: "Force vector (Newtons) applied at the end-effector tip",
        },
        {
          symbol: "ẋ, ẏ, θ",
          meaning: "Chassis world velocity `[x-dot, y-dot]` (m/s) and heading angle `θ` (radians)",
        },
        {
          symbol: "[−sin θ, cos θ]",
          meaning: "Robot's local sideways (+Y) unit vector from Module 1.2; dotting `[ẋ, ẏ]` with it measures lateral slip",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "You command a differential-drive warehouse robot with `v_left = +0.6 m/s` forward and `v_right = −0.6 m/s` backward. Where is its Instantaneous Center of Curvature (ICC)?",
      options: [
        "Infinitely far off to the side because the robot drives straight",
        "Right halfway between the two drive wheels — the robot spins in place",
        "Ten meters ahead of the front bumper",
      ],
      correctIndex: 1,
      explanation:
        "Equal and opposite wheel speeds cancel out forward travel (`linear_v = 0` m/s) while spinning the chassis around the midpoint between the two wheels, placing the ICC pivot right at the center of the axle.",
    },
    modernRoboticsNote:
      "Modern mobile manipulators marry both halves of this module every millisecond: their arms use virtual spring-damper control (`τ = J(q)ᵀ F_spring`) to stay compliant and safe around people, while base controllers respect diff-drive or swerve-drive wheel constraints underneath.",
  },
};

export function getCourse2Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_2_LESSONS[moduleId];
}
