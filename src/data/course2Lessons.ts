import type { LessonContent } from "./course1Lessons";

export const COURSE_2_LESSONS: Record<string, LessonContent> = {
  "c2-m1": {
    moduleId: "c2-m1",
    readTime: "7 min read",
    intro:
      "In Course 1, every robot we drew was a single line of links connected end to end. The moment I opened my first real quadruped model, that mental picture broke: a torso doesn't lead to one tip — it branches out into four legs, each with three joints of its own, plus sensors bolted onto the nose and back.",
    sectionsBeforeSandbox: [
      {
        heading: "From single chains to branching trees",
        paragraphs: [
          "Think of a family tree or a folder directory on your laptop. You start at one root folder — usually the robot's torso or base chassis — and branch outward. Every branch splits cleanly into child folders, and no folder ever loops back to become its own parent.",
          "In robotics software, that branching hierarchy is called a kinematic tree. A humanoid torso branches into two arms, two legs, and a head; a mobile manipulator branches from a wheeled base into an arm, a gripper, and an overhead camera mast. Why no loops? Because a tree guarantees that every piece of the robot has one unique path back to the root, so forward kinematics stays fast and unambiguous.",
        ],
      },
      {
        heading: "Reading URDF and MJCF without getting lost in XML",
        paragraphs: [
          "When you load a robot into ROS, MuJoCo, Isaac, or Drake, it almost always arrives as an XML description file — either URDF (Unified Robot Description Format) or MuJoCo's MJCF. Both files look verbose at first, yet they only really say two things over and over:",
        ],
        bullets: [
          "Links (`<link>` in URDF, `<body>` in MJCF): the rigid physical parts — a shin, a forearm, a camera housing — carrying mass, inertia, visual shape, and collision shape.",
          "Joints (`<joint>`): the moving connections tying one parent link to one child link, specifying the joint type (`revolute`, `continuous`, `prismatic`, or `fixed`), the 3D `<origin>` offset where the hinge sits, the spin `<axis>`, and safe `<limit>` bounds.",
        ],
      },
    ],
    sandboxPrompt:
      "Switch between the Articulated Arm and Branched Quadruped presets below. Drag the link length and capsule radius sliders, and watch how the live URDF XML updates each `<origin>` offset and `<geometry>` tag in real time.",
    sectionsAfterSandbox: [
      {
        heading: "Why origin offsets and joint limits save hardware",
        paragraphs: [
          "Notice in the XML snippet how `<origin xyz=\"...\" rpy=\"...\"/>` places the child joint at the far tip of its parent link. Get one sign or meter-vs-millimeter scale wrong in that origin tag and a robot dog's knees will spawn floating three meters behind its hips.",
          "Joint `<limit lower=\"...\" upper=\"...\" effort=\"...\" velocity=\"...\"/>` attributes matter just as much. Real servos hit mechanical hard stops and cables twist until they snap. Encoding those physical bounds right in the robot description lets planners and reinforcement learning policies respect hardware limits from day one.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Parent-to-child transform along a tree edge",
      formula: "T_parent←child(q) = T_origin(xyz, rpy) · T_joint(axis, q)",
      explanation:
        "Each joint in a URDF or MJCF file combines one fixed mounting offset (where the bracket sits on the parent) with one variable motion along the joint axis.",
    },
    checkYourIntuition: {
      question:
        "In a standard URDF kinematic tree for a quadruped robot, which parent-child relationship is valid?",
      options: [
        "Torso (parent) → Front-Left Hip (child), and Front-Left Hip (parent) → Front-Left Thigh (child)",
        "Front-Left Foot (parent) → Torso (child) AND Torso (parent) → Front-Left Hip (child) forming a closed loop",
        "All four feet listed as parents of the torso simultaneously",
      ],
      correctIndex: 0,
      explanation:
        "A kinematic tree is strictly acyclic: each link except the root has exactly one parent, branching outward from the torso toward the limbs.",
    },
    modernRoboticsNote:
      "MJCF is increasingly popular in GPU-accelerated RL because it natively supports closed-loop tendons, contact friction parameters, and nested `<body>` tags, whereas URDF remains the universal exchange format across ROS and CAD exporters.",
  },

  "c2-m2": {
    moduleId: "c2-m2",
    readTime: "6 min read",
    intro:
      "The first time I imported a detailed CAD assembly of a robot arm into a physics simulator, my frame rate dropped from real-time to a slideshow. The culprit wasn't the physics math — it was asking the collision engine to test every bolt hole and chamfer on a 50,000-triangle mesh every millisecond.",
    sectionsBeforeSandbox: [
      {
        heading: "Two faces for every link: one for your eyes, one for physics",
        paragraphs: [
          "Think about how a video game character works. What you see on screen might have jacket folds, shoelaces, and detailed armor plates, while the physics engine quietly treats that character as a smooth vertical pill so it slides cleanly past doorways without snagging on a belt buckle.",
          "Robots in simulation do the exact same thing. Inside every `<link>` block in a URDF or MJCF file, there are separate `<visual>` and `<collision>` blocks. The `<visual>` block points to a high-poly `.obj` or `.stl` mesh so engineers and camera sensors see realistic hardware. The `<collision>` block replaces that intricate shape with a handful of simple convex primitives.",
        ],
      },
      {
        heading: "Why capsules, spheres, and boxes win on speed",
        paragraphs: [
          "Checking whether two arbitrary triangle meshes overlap requires inspecting thousands of triangle pairs. Checking whether two capsules overlap comes down to a single line-segment-to-line-segment distance formula:",
        ],
        bullets: [
          "Spheres: fastest possible check — just compare center distance against the sum of radii `r₁ + r₂`.",
          "Capsules (swept spheres): a line segment with a radius around it. Ideal for forearms, shins, and robot legs because they have zero sharp corners to catch on edges.",
          "Boxes: clean for flat grippers, table tops, and rectangular battery torsos.",
        ],
      },
    ],
    sandboxPrompt:
      "Use the Visual vs. Collision opacity slider in the inspector below to fade out the detailed arm and quadruped silhouettes and reveal the underlying collision capsules and spheres. Notice the primitive count badge as you switch presets.",
    sectionsAfterSandbox: [
      {
        heading: "Tight envelopes, safe margins, and self-collision",
        paragraphs: [
          "When fitting collision primitives around a visual link, you want them slightly conservative — hugging the real hardware closely enough that the arm can reach into bins, yet padded by a few millimeters so cables and screw heads don't graze obstacles.",
          "Once those capsules are in place, collision checking isn't only for tables and walls. Simulators and motion planners also run self-collision checks between non-adjacent links on the same robot (for example, making sure a quadruped's front shin never clips through its own belly) thousands of times per second.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Capsule-to-capsule clearance test",
      formula: "clearance = min_dist(segment_A, segment_B) − (r_A + r_B)",
      explanation:
        "If `clearance <= 0`, the two capsules are touching or penetrating. Computing segment-to-segment distance takes a few dozen floating-point operations instead of thousands of triangle tests.",
    },
    checkYourIntuition: {
      question:
        "You are simulating 4,096 parallel quadruped robots on a GPU to train a walking policy. What happens if you point `<collision>` directly at the 40,000-triangle CAD meshes instead of capsules?",
      options: [
        "Nothing changes — GPUs ignore `<collision>` tags during walking",
        "Contact checks become orders of magnitude slower and sharp mesh edges cause jittery contact forces",
        "The robot walks faster because more triangles give better traction",
      ],
      correctIndex: 1,
      explanation:
        "High-poly triangle meshes create huge memory and compute overhead in contact solvers and introduce non-convex edge snags, whereas capsules give analytic, smooth, fast contact normals.",
    },
    modernRoboticsNote:
      "Modern GPU simulators like MuJoCo MJX and Isaac Lab rely heavily on primitive collision geoms (especially spheres and capsules) so thousands of environments can step physics in parallel without blowing up contact buffers.",
  },

  "c2-m3": {
    moduleId: "c2-m3",
    readTime: "7 min read",
    intro:
      "If two engineers measure the same 6-DOF robot arm from scratch, they can easily pick completely different places to put their intermediate coordinate frames — and end up with equations that look incompatible even though they describe the same hardware. That frustration is why standardized arm conventions exist.",
    sectionsBeforeSandbox: [
      {
        heading: "Denavit-Hartenberg (DH): four numbers per link",
        paragraphs: [
          "Back in 1955, Jacques Denavit and Richard Hartenberg asked a clever question: what is the bare minimum number of parameters needed to step from one joint axis to the next in 3D? Normally a 3D transform needs 6 numbers (x, y, z, roll, pitch, yaw). By forcing every frame's Z-axis along the joint axis and its X-axis along the common perpendicular to the next joint, they squeezed each link down to just 4 parameters: link length `a`, link twist `α`, link offset `d`, and joint angle `θ`.",
          "DH parameters are still stamped onto spec sheets for classic industrial arms like Universal Robots and KUKA manipulators. Their downside shows up the moment you try to model parallel axes or branched trees: placing frames along common normals can send coordinate origins flying meters away into empty space, and one tiny sign ambiguity between 'standard' and 'modified' DH trips people up constantly.",
        ],
      },
      {
        heading: "Product of Exponentials (PoE): describe everything at home",
        paragraphs: [
          "A cleaner, modern alternative used throughout libraries like Pinocchio, Drake, and Modern Robotics is the Product of Exponentials (PoE) formula. Instead of inventing tricky intermediate frames along every link, you park the robot in one comfortable 'home' posture (`q = 0`), record the end-effector's home pose `M`, and describe each joint simply by where its spin axis sits in space.",
          "Each joint's motion is captured by a 6D screw axis `S_i = (ω_i, v_i)`: a unit direction vector `ω_i` telling you which way the hinge spins, paired with `v_i = -ω_i × p_i` telling you how that hinge moves the origin because of its offset `p_i` in the home posture. Twist every joint by `θ_i` via the matrix exponential `exp([S_i] θ_i)` and multiply them together onto `M`.",
        ],
      },
    ],
    sandboxPrompt:
      "Open the companion notebook for Module 2.3 (`03_standardized_arm_conventions.py`) to compare DH parameter tables side-by-side with Product of Exponentials screw axes on a 3D arm and verify that both formulas land on the exact same end-effector pose.",
    sectionsAfterSandbox: [
      {
        heading: "Which convention should you reach for today?",
        paragraphs: [
          "Think of DH like an old imperial blueprint you still need to read because factories print it on datasheets, and PoE like a clean geometric tool you use when writing fresh kinematics code.",
          "With PoE, there are no awkward frame-alignment rules to memorize, no division-by-zero surprises when two hinges are parallel, and zero ambiguity between branches — every joint's screw axis is measured directly in one shared base frame while the robot stands still at home.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Product of Exponentials (Space Frame)",
      formula: "T(θ) = exp([S₁]θ₁) · exp([S₂]θ₂) · … · exp([Sₙ]θₙ) · M",
      explanation:
        "`M` is the 4×4 end-effector pose when all joint angles are zero, and each `exp([Sᵢ]θᵢ)` rotates/translates space around joint `i`'s home screw axis `Sᵢ`.",
    },
    checkYourIntuition: {
      question:
        "Why do many modern robotics libraries prefer Product of Exponentials (or URDF trees) over classical DH parameters for multi-limbed robots?",
      options: [
        "DH parameters can only represent prismatic joints, not revolute hinges",
        "PoE only needs one base frame plus the home pose `M`, avoiding finicky intermediate frame rules and handling parallel or branched axes naturally",
        "PoE runs without using sines or cosines",
      ],
      correctIndex: 1,
      explanation:
        "PoE eliminates ambiguous intermediate frame placement rules and works seamlessly even when joint axes are parallel or part of branching kinematic trees.",
    },
    modernRoboticsNote:
      "Every screw axis in PoE isn't just useful for forward kinematics — stack those exact transformed screw axes side-by-side as columns and you immediately get the robot's geometric Jacobian matrix for velocity control.",
  },

  "c2-m4": {
    moduleId: "c2-m4",
    readTime: "8 min read",
    intro:
      "Forward kinematics answers 'If my joints are at these angles, where is my hand?' That's great for taking a snapshot, yet real robots don't teleport between snapshots — they move continuously. As soon as you want your gripper to glide smoothly in a straight line across a table, you need to relate joint speeds to hand velocity.",
    sectionsBeforeSandbox: [
      {
        heading: "The Jacobian: a local speed translator",
        paragraphs: [
          "Suppose you nudge your shoulder joint by a tiny bit per second (`θ̇₁`) while holding your elbow still (`θ̇₂ = 0`). Your hand swings along an arc perpendicular to the arm. Now hold your shoulder still and nudge only your elbow (`θ̇₂`): your hand swings along a different direction perpendicular to the forearm.",
          "The Jacobian matrix `J(q)` simply packs those individual tip-velocity arrows side by side as columns. Multiply `J(q)` by any vector of joint speeds `q̇`, and out pops the exact linear (and angular) velocity `v = J(q) q̇` of the end-effector at that instant. Notice the `(q)` in parentheses: because the arm's geometry changes as it bends, the Jacobian has to be recomputed continuously as the robot moves.",
        ],
      },
      {
        heading: "Manipulability ellipses and why singularities feel stuck",
        paragraphs: [
          "Imagine standing at a fixed joint configuration `q` and asking: 'If my motors have a total speed budget of 1 unit (`‖q̇‖ ≤ 1`), what shapes of hand velocity can I reach?' The answer is always an ellipse (or ellipsoid in 3D) called the velocity manipulability ellipsoid, whose axes come from the singular values `σ_max` and `σ_min` of `J(q)`.",
          "When your elbow is comfortably bent near 90°, the ellipse looks round and healthy — the hand moves easily in every direction. Stretch the arm almost straight (`θ₂ → 0°`) or fold it completely onto itself (`θ₂ → ±180°`), and the ellipse flattens into a thin pancake. In the radial direction along the outstretched arm, `σ_min → 0`: the Jacobian loses rank, meaning no combination of joint speeds can move the hand straight outward, and asking the inverse Jacobian `J⁻¹ v` for even a tiny outward nudge commands infinite joint speed.",
        ],
      },
    ],
    sandboxPrompt:
      "Move the `θ₁` and `θ₂` sliders below and watch the green velocity manipulability ellipse morph around the gripper tip. Drag `θ₂` toward `0°` or `±180°` until the Near Singularity badge lights up and see `σ_min / σ_max` collapse.",
    sectionsAfterSandbox: [
      {
        heading: "Taming singularities with damped least squares",
        paragraphs: [
          "In real velocity controllers, you never blindly invert `J(q)` with `J⁻¹`, because near a singularity that matrix inversion explodes. Instead, controllers add a small damping term `λ` (Damped Least Squares, `Jᵀ (J Jᵀ + λ² I)⁻¹`) that smoothly trades a millimeter of tracking accuracy for calm, bounded motor speeds whenever `σ_min` drops low.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Differential kinematics & manipulability",
      formula: "v = J(q) q̇   |   ellipsoid axes = eigenvectors of J(q)J(q)ᵀ & singular values σᵢ = √λᵢ of J(q)",
      explanation:
        "The ratio `σ_min / σ_max` (or its inverse, the condition number) measures how close the arm is to a singularity where one Cartesian direction becomes impossible.",
    },
    checkYourIntuition: {
      question:
        "A 2-link arm reaches out completely straight (`θ₂ = 0°`). You command a tiny outward radial velocity along the line of the arm. What happens to the manipulability ellipse and the required joint velocities?",
      options: [
        "The ellipse becomes a perfect circle and joint speeds stay small",
        "The ellipse collapses flat perpendicular to the arm (`σ_min = 0`), and inverting `J` demands infinite joint speeds",
        "Only the elbow joint needs to spin slowly while the shoulder stops",
      ],
      correctIndex: 1,
      explanation:
        "At full extension, instantaneous rotations of either joint can only move the tip sideways, never radially outward — `J` loses rank and the ellipse collapses along the radial axis.",
    },
    modernRoboticsNote:
      "Operational-space controllers, teleoperation rigs, and diffusion policies outputting end-effector velocity commands all rely on Jacobian velocity mappings — and safety filters routinely monitor `σ_min` so teleoperators don't slam joints near workspace edges.",
  },

  "c2-m5": {
    moduleId: "c2-m5",
    readTime: "7 min read",
    intro:
      "Here is one of my favorite surprises in all of mechanics: the exact same Jacobian matrix `J(q)` that translates joint speeds into hand velocity also works in reverse to translate forces pushing on the hand into holding torques at the motors — with zero extra geometry needed.",
    sectionsBeforeSandbox: [
      {
        heading: "Virtual work and static force duality (τ = Jᵀ F)",
        paragraphs: [
          "Suppose your robot arm is holding steady against a wall pushing back on its tip with force `F`. By conservation of energy (the principle of virtual work), power flowing in at the motors (`τᵀ q̇`) must balance power flowing out at the tip (`Fᵀ v`) for any tiny imagined motion `q̇`.",
          "Substitute `v = J q̇` into `τᵀ q̇ = Fᵀ (J q̇)` and cancel `q̇`: you immediately get `τ = J(q)ᵀ F`. Notice the geometry flip! Near a fully stretched-out singularity, moving the arm radially is impossible — yet pushing inward straight down the outstretched bones requires almost zero motor torque because the mechanical structure carries the load directly, just like locking your knees when standing.",
        ],
      },
      {
        heading: "Wheels, sideways friction, and nonholonomic constraints",
        paragraphs: [
          "Now swap the bolted-down arm for a robot rolling across the lab floor. Why can't a normal car slide straight sideways into a parallel parking spot without backing up and wiggling back and forth?",
          "Because rubber tires roll forward cleanly while resisting sideways slip (`v_lateral = 0`). That restriction is a velocity constraint — a nonholonomic constraint — rather than a wall blocking the parking space itself. You can still reach every `(x, y, heading)` pose in the lot, you just can't travel directly along every velocity vector instantaneously:",
        ],
        bullets: [
          "Differential drive (two independent drive wheels + caster): spins in place (`ω ≠ 0`) or drives forward/backward, pivoting around an Instantaneous Center of Curvature (ICC) along its axle line, yet zero sideways slip.",
          "Ackermann steering (car-like): front wheels steer by angle `δ`, bounding the turning radius and tying forward speed `v` to turning rate `ω = (v / L) tan(δ)` — it can't even spin in place.",
          "Omniwheel / mecanum (holonomic): rollers oriented at angles let the chassis command independent `(v_x, v_y, ω)` simultaneously, gliding diagonally or sideways without turning its nose.",
        ],
      },
    ],
    sandboxPrompt:
      "Try the torque bars in Module 2.4 (`τ = Jᵀ F`), then explore the Wheeled Mobile Base Arena below. Switch between Diff-Drive, Ackermann, and Omniwheel, turn the wheel/steering sliders, and watch the green ICC pivot point and 3-second rollout trajectory respond.",
    sectionsAfterSandbox: [
      {
        heading: "Planning around wheel constraints",
        paragraphs: [
          "Notice what happens to the allowed velocity arrows when you switch to Omniwheel: you get a full 360° arrow rosette and can strafe sideways cleanly. Switch back to Diff-Drive or Ackermann and those arrows collapse onto a constrained cone or curve, forcing path planners to generate smooth arcs and three-point turns instead of straight-line hops.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Force duality & nonholonomic rolling constraint",
      formula: "τ = J(q)ᵀ F   |   -ẋ sin(θ) + ẏ cos(θ) = 0  (zero sideways slip)",
      explanation:
        "The Jacobian transpose maps tip forces to joint torques, while the rolling constraint forbids instantaneous lateral velocity perpendicular to the wheel axle.",
    },
    checkYourIntuition: {
      question:
        "You have a differential-drive warehouse robot with `v_left = +0.6 m/s` and `v_right = -0.6 m/s`. Where is its Instantaneous Center of Curvature (ICC)?",
      options: [
        "Infinitely far to the left because the robot drives straight",
        "Halfway between the two drive wheels — the robot spins in place",
        "Ten meters ahead of the nose",
      ],
      correctIndex: 1,
      explanation:
        "When left and right wheel speeds are equal and opposite, `v = (v_L + v_R)/2 = 0`, so the signed radius `R = (W/2)(v_L + v_R)/(v_R - v_L) = 0` places the ICC right at the axle midpoint.",
    },
    modernRoboticsNote:
      "Mobile manipulators combine both halves of this lesson: they use impedance control (`τ = Jᵀ F_desired`) so the arm feels springy and safe around humans, paired with base velocity planners that respect differential-drive or Ackermann constraints underneath.",
  },
};

export function getCourse2Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_2_LESSONS[moduleId];
}
