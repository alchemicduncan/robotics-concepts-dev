export interface LessonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface MathTakeaway {
  title: string;
  formula: string;
  explanation: string;
}

export interface QuickCheckQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonContent {
  moduleId: string;
  readTime: string;
  intro: string;
  sectionsBeforeSandbox: LessonSection[];
  sandboxPrompt: string;
  sectionsAfterSandbox: LessonSection[];
  mathTakeaway?: MathTakeaway;
  checkYourIntuition: QuickCheckQuestion;
  modernRoboticsNote: string;
}

export const COURSE_1_LESSONS: Record<string, LessonContent> = {
  "c1-m1": {
    moduleId: "c1-m1",
    readTime: "6 min read",
    intro:
      "When I first started working on robot arms, I assumed everything useful began with motor torques and differential equations. In practice, half the headaches you run into day-to-day are pure geometry — figuring out how parts are allowed to move before you ever turn a motor on.",
    sectionsBeforeSandbox: [
      {
        heading: "Separating motion geometry from forces",
        paragraphs: [
          "Think about opening a heavy door vs. opening a hollow cardboard door. They take very different pushes to swing (that's dynamics — mass, inertia, and torque), yet both doors trace the exact same circular arc around their hinges. Studying that geometric arc without worrying about mass or force is what kinematics means.",
          "Every robot arm, gantry, or legged machine is built from rigid pieces called links connected by moving joints. In software, we treat each link as completely stiff — it doesn't bend or stretch — so all the interesting motion happens at the joints.",
        ],
      },
      {
        heading: "Hinges, sliders, and counting degrees of freedom",
        paragraphs: [
          "Even fancy humanoid robots are mostly combinations of just two simple joint types:",
        ],
        bullets: [
          "Revolute joints (hinges): one piece rotates around a pin relative to the next — like your elbow, a laptop lid, or a door hinge.",
          "Prismatic joints (sliders): one piece slides straight along a rail — like a kitchen drawer, a 3D-printer bed, or a telescoping forklift.",
        ],
      },
    ],
    sandboxPrompt:
      "Try locking one joint at a time in the DOF Explorer below, or switch Joint 1 to a Prismatic slider. Watch what happens to the blue reachable dot cloud as the active DOF drops from 3 down to 0.",
    sectionsAfterSandbox: [
      {
        heading: "Why degrees of freedom matter in practice",
        paragraphs: [
          "Each unlocked hinge or slider adds one independent number you have to choose — one degree of freedom (DOF). Lock every joint and you have 0 DOF: a welded sculpture that can only sit at a single point. Unlock one joint and the tip can trace a 1D curve or line. Unlock two and it sweeps out a 2D area.",
          "A free object floating in 3D space needs 6 numbers to describe where it is and how it's tilted (X, Y, Z position plus Roll, Pitch, Yaw orientation). That's why most industrial robot arms have 6 joints: they need at least 6 DOF to place a gripper anywhere inside their workspace at any angle. Add a 7th joint — like your own arm from shoulder to wrist — and you get redundancy, meaning you can keep your hand still while swinging your elbow around an obstacle.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Counting planar vs. 3D degrees of freedom",
      formula: "Pose in 2D = (x, y, φ) → 3 DOF   |   Pose in 3D = (x, y, z, roll, pitch, yaw) → 6 DOF",
      explanation:
        "If a robot has fewer joints than the space it operates in, some poses are impossible to reach independently. If it has more, it has extra freedom to dodge obstacles.",
    },
    checkYourIntuition: {
      question:
        "You have a 2-link planar arm with two revolute hinges, and you weld the elbow joint shut so it cannot bend. How many degrees of freedom does the arm have left?",
      options: [
        "0 DOF — the whole arm is stuck",
        "1 DOF — the tip can only trace a circle around the shoulder",
        "2 DOF — it can still reach any point in the plane",
      ],
      correctIndex: 1,
      explanation:
        "With the elbow locked, the two links behave like one rigid stick pivoting at the shoulder — 1 unlocked joint gives 1 DOF, tracing a circular arc.",
    },
    modernRoboticsNote:
      "In modern simulation and RL, your action vector dimension usually equals the robot's active DOF. Before training a policy, knowing which joints are revolute, prismatic, or fixed tells you immediately what the robot can and can't physically express.",
  },

  "c1-m2": {
    moduleId: "c1-m2",
    readTime: "7 min read",
    intro:
      "If you tell a friend sitting across a table to 'move the coffee mug two inches to the left,' you immediately hit a classic robotics bug: your left isn't their left. Robots have the exact same problem across every camera, wheel, and gripper mounted on their body.",
    sectionsBeforeSandbox: [
      {
        heading: "Why one global grid is never enough",
        paragraphs: [
          "A room has a convenient origin — maybe one corner of the lab floor. That's great for placing tables and charging docks, but terrible for a wrist camera trying to line up with a bolt. The camera only knows what's in front of its own lens: 'the bolt is 12 cm straight ahead and 3 cm to my right.'",
          "So instead of forcing every sensor to do mental gymnastics against the corner of the room, we attach a local coordinate frame — an origin point plus a pair of perpendicular axes (Red for X, Green for Y) — directly to each part that cares about its own point of view.",
        ],
      },
      {
        heading: "Reading a 2×2 rotation matrix without memorizing formulas",
        paragraphs: [
          "Rotation matrices look intimidating when they're introduced as tables of sines and cosines. There's a much simpler way to read one: its columns are literally just the coordinates of the robot's local X and Y axes drawn inside the room.",
          "If the robot turns by angle θ, its forward X axis points to (cos θ, sin θ), and its sideways Y axis (90° counterclockwise) points to (-sin θ, cos θ). Stack those two arrows side-by-side and you've built the 2×2 rotation matrix from scratch.",
        ],
      },
    ],
    sandboxPrompt:
      "Drag the orange target cone around the room below, then toggle between Room Frame and Robot Local Frame while turning the robot's heading slider. Keep an eye on the two color-coded columns of the 2×2 matrix.",
    sectionsAfterSandbox: [
      {
        heading: "Two ways to read the same geometry",
        paragraphs: [
          "Notice what happens when you switch to Robot Local Frame: the robot stops moving on your screen, and the entire room rotates around it instead. Nothing changed physically — the distance and angle between the robot and the cone are identical — we just changed whose eyes we're looking through.",
          "To convert a point from the room into the robot's local frame, we first subtract the robot's position (shifting the origin onto the robot) and then project onto the robot's X and Y axis vectors using the transpose of that rotation matrix.",
        ],
      },
    ],
    mathTakeaway: {
      title: "2×2 rotation matrix as axis columns",
      formula: "R(θ) = [ cos θ   -sin θ ;  sin θ   cos θ ]   and   p_robot = R(θ)ᵀ · (p_world - t_robot)",
      explanation:
        "Column 1 is where local X points in the world; Column 2 is where local Y points. Multiplying by Rᵀ projects any world offset onto those two local axes.",
    },
    checkYourIntuition: {
      question:
        "A mobile robot is parked at the world origin (0, 0) facing straight along the world +Y axis (heading θ = 90°). What is the first column of its 2×2 rotation matrix?",
      options: [
        "[ 1, 0 ]ᵀ — local X still points along world X",
        "[ 0, 1 ]ᵀ — local X now points along world +Y",
        "[ -1, 0 ]ᵀ — local X points backward",
      ],
      correctIndex: 1,
      explanation:
        "The first column always tells you where the robot's forward X axis points in world coordinates. Turned 90° toward +Y, that direction is (0, 1).",
    },
    modernRoboticsNote:
      "Wrist-camera policies in robot learning almost always predict motions in the camera or gripper's local frame rather than room coordinates, because 'move 2 cm closer to the mug' means the same thing no matter where the table sits in the room.",
  },

  "c1-m3": {
    moduleId: "c1-m3",
    readTime: "8 min read",
    intro:
      "Once a robot has a base, a shoulder, an elbow, a wrist, a camera, and objects sitting on a table, keeping track of loose (x, y, θ) offsets by hand falls apart fast. You need a clean data structure that connects every frame together without creating contradictions.",
    sectionsBeforeSandbox: [
      {
        heading: "Packing rotation and translation into one matrix",
        paragraphs: [
          "Instead of applying a rotation and then adding a translation vector as two separate steps, we can tuck both into a single 3×3 homogeneous matrix in 2D (or 4×4 in 3D). That trick lets us chain ten coordinate changes together simply by multiplying matrices in order.",
          "Even better: because a rigid motion never squishes or stretches space, every transform matrix has a clean inverse that walks backward from child to parent.",
        ],
      },
      {
        heading: "Why a directed tree (and never a loop)",
        paragraphs: [
          "In systems like ROS (TF2), Drake, and MuJoCo, every frame has exactly one parent frame, forming a directed tree rooted at world. Why forbid loops? Imagine storing both world → camera and wrist → camera independently: the moment a joint angle updates slightly out of sync, the camera would disagree with itself on where it is.",
          "With a tree, there is always one unique path between any two frames — say, from mug up to world and back down through the arm to camera.",
        ],
      },
    ],
    sandboxPrompt:
      "Click frames in the TF Tree on the left (or use the Express / In Frame dropdowns) to ask questions like 'where is the mug in the camera frame?' Notice which edges turn amber (walked backward via T⁻¹) and which stay blue (walked forward via T).",
    sectionsAfterSandbox: [
      {
        heading: "Stepping into 3D: why quaternions avoid gimbal lock",
        paragraphs: [
          "In 2D, orientation is a single angle θ, so things stay friendly. In 3D, engineers often visualize orientation using three sequential Euler angles (roll, pitch, yaw). They're great for humans to read, but they hide a nasty trap called gimbal lock: pitch a camera straight up 90°, and the roll and yaw axes align so you lose a degree of freedom and interpolation wobbles wildly.",
          "That's why modern TF trees store 3D rotations internally as unit quaternions (four numbers representing an axis in 3D space plus a twist around it) or 3×3 rotation matrices. You can still print roll-pitch-yaw for debugging, while letting quaternions keep the math smooth everywhere.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Chaining and inverting across a TF tree",
      formula: "T_camera←mug = (T_wrist→camera)⁻¹ · (T_shoulder→wrist)⁻¹ · (T_base→shoulder)⁻¹ · (T_world→base)⁻¹ · T_world→table · T_table→mug",
      explanation:
        "Climbing up toward the common ancestor uses inverse transforms (T⁻¹); walking down to the target frame uses forward transforms (T).",
    },
    checkYourIntuition: {
      question:
        "In the TF tree world → base → shoulder → wrist → camera, you want to find the position of the shoulder expressed in the camera's frame. How does the lookup walk the tree?",
      options: [
        "All forward edges from shoulder down to camera",
        "Inverted edges walking up from camera → wrist → shoulder",
        "All the way up to world and back down to shoulder",
      ],
      correctIndex: 1,
      explanation:
        "The lowest common ancestor of camera and shoulder is shoulder itself, so you only invert the edges between camera, wrist, and shoulder.",
    },
    modernRoboticsNote:
      "Whenever a real robot arm misses a grasp by 5 cm, the culprit is usually a stale TF static transform or a backwards parent/child order in a calibrated camera extrinsic.",
  },

  "c1-m4": {
    moduleId: "c1-m4",
    readTime: "7 min read",
    intro:
      "Every motor on a robot arm has an encoder telling you its current joint angle. Forward Kinematics (FK) answers the everyday question: given those joint angles, where did the gripper actually end up in space?",
    sectionsBeforeSandbox: [
      {
        heading: "Two equivalent views: triangles vs. chained frames",
        paragraphs: [
          "For a simple 2-link arm in the plane, you don't even need matrices to see what's happening. Link 1 leans at angle θ₁, contributing (L₁ cos θ₁, L₁ sin θ₁). Link 2 attaches at the elbow and turns an extra θ₂, so its world angle is (θ₁ + θ₂) and it contributes (L₂ cos(θ₁ + θ₂), L₂ sin(θ₁ + θ₂)). Add the two triangles together and you have the gripper's position.",
          "The neat part is that walking the TF tree from base to tool by multiplying T₀¹ · T₁² gives the exact same (x, y) numbers — except matrix multiplication scales effortlessly to 3-link arms, 6-DOF arms, and branched humanoids without drawing giant pages of triangles.",
        ],
      },
    ],
    sandboxPrompt:
      "Turn on Triangle projections in the sandbox below, then switch between 2-Link and 3-Link mode. Watch how the dashed red and green legs add up directly to the end-effector's (x, y) coordinate.",
    sectionsAfterSandbox: [
      {
        heading: "Workspace envelopes and full pose",
        paragraphs: [
          "Toggle the Workspace overlay and adjust L₁ and L₂. When L₁ and L₂ are equal, the arm can fold all the way back onto its own shoulder, filling a solid disk of radius L₁ + L₂. When one link is longer than the other, a hollow dead-zone circle appears right around the base where the tip physically cannot reach.",
          "Notice too that FK gives you more than just tip position (x, y) — it also gives you the gripper's orientation φ = θ₁ + θ₂ (+ θ₃). With only 2 links, reaching a specific (x, y) locks your orientation automatically. Add the 3rd link and suddenly you can hold the gripper horizontal while raising or lowering your elbow.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Planar 2-link forward kinematics",
      formula: "x = L₁ cos(θ₁) + L₂ cos(θ₁ + θ₂),   y = L₁ sin(θ₁) + L₂ sin(θ₁ + θ₂),   φ = θ₁ + θ₂",
      explanation:
        "Forward kinematics is always unique and fast to compute: one set of joint angles produces exactly one end-effector pose.",
    },
    checkYourIntuition: {
      question:
        "A 2-link planar arm has link lengths L₁ = 1.2 m and L₂ = 0.5 m. What is the closest distance to its shoulder base that the tip can reach?",
      options: [
        "0.0 m — it can always touch its own base",
        "0.7 m — the difference |L₁ - L₂|",
        "1.7 m — the sum L₁ + L₂",
      ],
      correctIndex: 1,
      explanation:
        "When the arm folds completely back on itself (θ₂ = ±180°), the tip lands at distance |L₁ - L₂| = 0.7 m from the shoulder.",
    },
    modernRoboticsNote:
      "Simulators like MuJoCo and Isaac run forward kinematics on every single physics step to figure out where every link, collision capsule, and wrist camera sits in the world before checking contacts or rendering pixels.",
  },

  "c1-m5": {
    moduleId: "c1-m5",
    readTime: "8 min read",
    intro:
      "Forward kinematics goes from joint angles to hand position, which is easy and has one clean answer. Real tasks work in reverse: you see a cup at (x, y) and need to figure out what joint angles put your hand there. That's Inverse Kinematics (IK) — and unlike FK, it gets weird fast.",
    sectionsBeforeSandbox: [
      {
        heading: "Ambiguity, unreachable targets, and stretched-out singularities",
        paragraphs: [
          "Try touching a spot on your desk in front of you without moving your hand. You can probably drop your elbow down low or hike your elbow up high while keeping your fingertips in the exact same spot. A 2-link arm has that same two-branch choice: elbow-up vs. elbow-down.",
          "Now try reaching a mug across the room without leaning forward: the target is outside your reachable workspace, so no exact solution exists. And right at the edge where your arm stretches completely straight, you hit a singularity — moving the hand radially outward becomes impossible, and tiny changes in target direction force large joint swings.",
        ],
      },
      {
        heading: "Triangle geometry vs. iterative solvers",
        paragraphs: [
          "For a 2-link planar arm, we can solve IK in one shot using the law of cosines on the triangle formed by the shoulder, elbow, and target. For a 7-DOF arm or a humanoid reaching around a shelf, closed-form formulas are messy or nonexistent, so we use iterative solvers like Cyclic Coordinate Descent (CCD) or Jacobian methods: start from the current pose and nudge one joint at a time to reduce tip error step by step.",
        ],
      },
    ],
    sandboxPrompt:
      "Drag the orange target crosshair around the workspace. In Geometric mode, flip between Elbow-Down and Elbow-Up (notice the dashed ghost arm) and drag outside the circle to trigger Unreachable. Then switch to Iterative (CCD) and step through convergence.",
    sectionsAfterSandbox: [
      {
        heading: "Watching CCD converge (and why it slows down)",
        paragraphs: [
          "In Iterative (CCD) mode, click +1 Step a few times. Each iteration aligns the elbow toward the target, then aligns the shoulder toward the target. The first two or three steps slash most of the distance error; later steps polish the final millimeters.",
          "Because iterative solvers start from the arm's current joint angles, they naturally stay on whichever elbow branch is closest instead of violently flipping configurations mid-motion.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Law of cosines for 2-link elbow angle",
      formula: "cos(θ₂) = (x² + y² - L₁² - L₂²) / (2 · L₁ · L₂)   →   θ₂ = ± arccos(...)",
      explanation:
        "If the right-hand side falls outside [-1, 1], the target is unreachable. The ± sign gives the elbow-down and elbow-up solutions.",
    },
    checkYourIntuition: {
      question:
        "Why does a 2-link arm suddenly show two valid IK solutions for most points inside its workspace, and only one right on the outer boundary circle?",
      options: [
        "At the outer boundary the arm is fully stretched straight (θ₂ = 0°), so elbow-up and elbow-down merge into one line",
        "The solver switches from radians to degrees at the boundary",
        "Gravity pulls the elbow down when the arm reaches far",
      ],
      correctIndex: 0,
      explanation:
        "When r = L₁ + L₂, arccos(1) = 0°, so +0° and -0° are the exact same straight-arm configuration — a kinematic singularity.",
    },
    modernRoboticsNote:
      "Many teleoperation rigs and learned policies output target end-effector poses at 20–50 Hz and rely on a damped iterative IK solver underneath to convert those poses into smooth, singularity-safe joint commands.",
  },

  "c1-m6": {
    moduleId: "c1-m6",
    readTime: "6 min read",
    intro:
      "Every piece we've built in Course 1 — degrees of freedom, local frames, TF trees, forward kinematics, and inverse kinematics — comes together in the simplest real manipulation task: spotting an object with a camera, picking it up, and placing it somewhere new.",
    sectionsBeforeSandbox: [
      {
        heading: "Walking the five-stage tabletop loop",
        paragraphs: [
          "Suppose an overhead camera spots an orange block on a lab table. The detector gives pixels or coordinates in the camera's local frame — say, 1.2 m below the lens and 7 cm to the left. Before the robot arm can move, it has to translate that detection through the TF tree into its own shoulder base frame.",
          "From there, IK finds the joint angles needed to reach the block, FK double-checks that those angles actually land within a millimeter of the target without hitting joint limits, the gripper closes, and a second IK call routes the block to the drop zone.",
        ],
      },
    ],
    sandboxPrompt:
      "Slide the block along the table, then click Next Stage step-by-step from Camera Detect all the way to Place at Drop. Afterward, toggle the three Policy Frame options to compare how classical and learned systems use these exact same frames.",
    sectionsAfterSandbox: [
      {
        heading: "Where classical pipelines meet modern robot learning",
        paragraphs: [
          "You might wonder: if you train a neural policy or Vision-Language-Action (VLA) model end-to-end, do coordinate frames stop mattering? Quite the opposite. One of the biggest design choices in modern robot learning is picking the policy's observation and action frame.",
          "Predicting raw joint angles is fast and simple, but tied to one specific robot setup. Predicting end-effector deltas in the base frame lets you reuse an IK/PD controller underneath. Predicting actions relative to a wrist camera frame helps the policy generalize when the table height or robot placement changes.",
        ],
      },
    ],
    mathTakeaway: {
      title: "The complete perception-to-action transform chain",
      formula: "p_base = T_base←world · T_world←camera · p_camera   →   q* = IK(p_base)   →   verify FK(q*) ≈ p_base",
      explanation:
        "Perception lives in sensor frames, kinematics lives in joint space, and TF trees are the bridge that keeps them talking in the same units.",
    },
    checkYourIntuition: {
      question:
        "If you slide the entire workbench 30 cm to the right in the lab without recalibrating the room-to-base transform, which policy representation adapts best using only wrist-camera images?",
      options: [
        "Absolute joint angles memorized from the old table position",
        "World-frame (x, y) target coordinates",
        "Camera-relative end-effector deltas",
      ],
      correctIndex: 2,
      explanation:
        "Because camera-relative deltas express motion relative to what the wrist camera currently sees, shifting the table in the room doesn't break the local geometry.",
    },
    modernRoboticsNote:
      "Next up in Course 2, we scale from single planar arms to full multi-branched robots described in URDF/MJCF and move from static poses to instantaneous velocities and Jacobians.",
  },
};

export function getCourse1Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_1_LESSONS[moduleId];
}
