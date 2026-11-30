import type { LessonContent } from "./lessonTypes";

export type {
  LessonCodeSnippet,
  LessonContent,
  LessonSection,
  MathSymbolEntry,
  MathTakeaway,
  QuickCheckQuestion,
} from "./lessonTypes";

export const COURSE_1_LESSONS: Record<string, LessonContent> = {
  "c1-m1": {
    moduleId: "c1-m1",
    readTime: "8 min read",
    intro:
      "When I first started poking at robotics code, I assumed everything began with heavy physics equations. In reality, half the bugs you solve day-to-day are pure geometry — figuring out how parts are physically allowed to move before you ever turn a motor on.",
    sectionsBeforeSandbox: [
      {
        heading: "Motion geometry before motor forces",
        paragraphs: [
          "Picture swinging open a heavy steel vault door versus a hollow cardboard door. They demand completely different motor **torque** (twisting rotational force from a motor) and have very different **inertia** (resistance to speeding up or slowing down). Studying how mass, inertia, and torque push hardware around is called **dynamics**, which we will tackle in Course 4.",
          "Yet both doors trace the exact same circular arc around their hinges. Studying that pure geometric motion — positions, angles, and reachable shapes without worrying about forces yet — is **kinematics**.",
          "Whether you are looking at a warehouse arm, a 3D-printer overhead slider frame, or a walking robot, software models the body as stiff pieces called **rigid links** connected by moving **joints**. Because the links themselves don't bend or stretch, every bit of motion comes down to two everyday joint types:",
        ],
        bullets: [
          "**Revolute joints (hinges):** one link spins around a pin relative to its neighbor — like your elbow, a laptop lid, or a door hinge.",
          "**Prismatic joints (sliders):** one link slides straight along a rail — like a desk drawer, a 3D-printer axis, or a telescoping tripod leg.",
        ],
      },
      {
        heading: "Degrees of freedom (DOF) as function parameters",
        paragraphs: [
          "If you write Python or TypeScript, you already have great intuition for **degrees of freedom (DOF)**: each unlocked hinge or slider is simply one independent number parameter you pass into your robot's position function. Lock a joint with a bolt, and that parameter turns into a fixed `const`.",
          "We usually start with **planar** robots — mechanisms moving on a flat 2D surface like a tabletop — because you can see every angle right on your screen. On a flat 2D plane, describing a gripper's full **pose** (its position + orientation bundled together) takes 3 numbers: horizontal `x`, vertical `y`, and overall facing angle `φ` (pronounced *phi*).",
        ],
        codeSnippet: {
          language: "typescript",
          caption: "Each unlocked joint is one independent input parameter; locking a joint freezes it into a constant",
          code: `// A full 2D "pose" bundles position (x, y) + facing angle φ (phi)
type Pose2D = { x: number; y: number; anglePhi: number };

// 3 unlocked hinges = 3 Degrees of Freedom (3 independent parameters)
function forwardKinematics(j1: number, j2: number, j3: number): Pose2D {
  const anglePhi = j1 + j2 + j3;
  return {
    x: Math.cos(j1) + Math.cos(j1 + j2) + 0.4 * Math.cos(anglePhi),
    y: Math.sin(j1) + Math.sin(j1 + j2) + 0.4 * Math.sin(anglePhi),
    anglePhi,
  };
}

// Weld joint 2 shut → j2 becomes a const, dropping active DOF from 3 to 2!
const LOCKED_ELBOW = 0;
const lockedArmPose = (j1: number, j3: number) =>
  forwardKinematics(j1, LOCKED_ELBOW, j3);`,
        },
      },
    ],
    sandboxPrompt:
      "Try locking one joint at a time in the **DOF Explorer** below, or switch Joint 1 from a hinge (`Revolute`) to a straight rail (`Prismatic`). Watch how the blue dot cloud of reachable positions shrinks as active DOF drops from `3` down to `0`.",
    sectionsAfterSandbox: [
      {
        heading: "From 2D tabletops to 6-DOF and 7-DOF arms in 3D",
        paragraphs: [
          "Notice what happened in the sandbox as you locked joints: with `0 DOF`, the arm is a frozen statue stuck at one point. Unlock `1 DOF` and the tip traces a thin 1D curve or line. Unlock `2 DOF` and it paints a 2D area, though its facing angle `φ` comes along for the ride. Adding a `3rd DOF` on a flat plane lets you place the tip at `(x, y)` *and* choose the wrist angle `φ` independently.",
          "Step up into real 3D space and a free-floating object's **pose** needs **6 numbers**: three position coordinates (`x, y, z`) plus three tilt angles called **Roll, Pitch, and Yaw** — imagine tilting your head ear-to-shoulder (**roll**), nodding 'yes' (**pitch**), and shaking your head 'no' (**yaw**). That is why classic factory arms have **6 joints (6 DOF)**: six independent inputs give just enough freedom to reach a 3D spot from any angle. Add a **7th joint** — like your own shoulder-to-wrist — and the arm becomes **redundant**, meaning you can hold your coffee mug completely still while swinging your elbow out of someone's way.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Counting planar (2D) vs. spatial (3D) degrees of freedom",
      formula:
        "2D Pose = (x, y, φ) → needs 3 DOF   |   3D Pose = (x, y, z, roll, pitch, yaw) → needs 6 DOF",
      explanation:
        "Each independent joint adds **1 DOF**. If your robot has fewer active joints than the pose numbers you care about, some combinations of position and angle are physically unreachable; if it has *more* joints, you get bonus flexibility to dodge obstacles.",
      symbolTable: [
        {
          symbol: "x, y, z",
          meaning: "Position coordinates (meters) in 2D (`x, y`) or 3D (`x, y, z`)",
        },
        {
          symbol: "φ (phi)",
          meaning: "2D orientation angle — which compass direction the tool faces in the flat plane",
        },
        {
          symbol: "roll, pitch, yaw",
          meaning: "3D orientation angles — side-to-side tilt, nod up/down, and turn left/right",
        },
        {
          symbol: "DOF",
          meaning: "Degrees of Freedom — count of independent joint values you can choose",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "You have a 2-link planar arm (moving on a flat 2D table) with two rotating hinges, and you bolt the elbow joint shut so it cannot bend. How many degrees of freedom does the arm have left?",
      options: [
        "0 DOF — the entire arm is frozen in place",
        "1 DOF — the tip can only sweep a single circle around the shoulder",
        "2 DOF — it can still reach a 2D area on the table",
      ],
      correctIndex: 1,
      explanation:
        "Bolting the elbow turns the two links into one stiff stick pivoting around a single unlocked shoulder hinge — leaving `1` independent angle parameter (`1 DOF`), which traces a circle.",
    },
    modernRoboticsNote:
      "In modern simulation and **RL (Reinforcement Learning — training AI through trial and error)**, the output array length of your **policy (control function)** usually matches the robot's active DOF. Checking which joints are hinges, sliders, or locked tells you right away what motions your code can actually command.",
  },

  "c1-m2": {
    moduleId: "c1-m2",
    readTime: "8 min read",
    intro:
      "If you ask a friend sitting across a desk to 'slide the mug two inches to the left,' you hit one of the oldest bugs in robotics: *your* left is *their* right. Every camera, wheel, and gripper bolted onto a robot sees the world from its own point of view.",
    sectionsBeforeSandbox: [
      {
        heading: "Global vs. local frames (just like browser CSS)",
        paragraphs: [
          "If you have ever built a UI in the browser, you have already wrestled with coordinate frames. A mouse click gives you global viewport coordinates (`event.clientX, event.clientY`), measured from the corner of the window. Inside a card rotated with CSS `transform: translate(200px, 100px) rotate(90deg)`, a button just wants local coordinates relative to that card (`12px` forward, `0px` sideways).",
          "Robots work the exact same way. We pick one fixed **World (Room) Frame** anchored to a corner of the floor, and we attach a **Local Frame** — an origin dot plus two perpendicular arrows (**Red for local `+X` forward**, **Green for local `+Y` left**) — directly onto the robot. The robot's **heading** `θ` (*theta*) is simply the compass direction its red `+X` arrow faces relative to the room's `+X` axis.",
        ],
      },
      {
        heading: "Reading a 2×2 rotation matrix as two direction arrows",
        paragraphs: [
          "Quick one-line unit-circle refresher: when an arrow of length `1` turns counterclockwise by angle `θ`, `cos θ` is how far it reaches along world `X` (forward lean), and `sin θ` is how far it reaches along world `Y` (sideways lean).",
          "That single fact unlocks the **2×2 rotation matrix `R(θ)`** without memorizing formulas. Its two columns are literally just the robot's two local axis arrows written in room coordinates:",
        ],
        bullets: [
          "**Column 1 `(cos θ, sin θ)`:** where the robot's forward **Red `+X` arrow** points in the room.",
          "**Column 2 `(-sin θ, cos θ)`:** where the robot's leftward **Green `+Y` arrow** points in the room (`90°` counterclockwise from `+X`).",
        ],
      },
    ],
    sandboxPrompt:
      "Drag the orange target cone around the floor below, turn the robot's **heading `θ`** slider, and flip between **Room Frame** and **Robot Local Frame**. Watch how Column 1 (red) and Column 2 (green) of the 2×2 matrix always match the robot's two axis arrows!",
    sectionsAfterSandbox: [
      {
        heading: "Mental math & code: converting Room → Robot coordinates",
        paragraphs: [
          "Let's trace one concrete example in our heads before touching code. Suppose your robot is parked at room coordinates `(2, 1)` facing straight up along world `+Y` (heading `θ = 90°`), and an orange traffic cone sits at `(2, 4)`. Where is that cone from the robot's driver seat?",
          "First, **subtract the robot's position** `(2, 4) - (2, 1) = (0, 3)` to get the offset arrow in the room (0 meters east, 3 meters north). Since the robot is already facing straight north (`+Y`), `3` meters north in the room is **3 meters straight ahead** and **0 meters to its left** — so in the robot's local frame, the cone sits at `(3, 0)`!",
          "In code, projecting that room offset onto the robot's local axes uses the matrix **transpose** (`Rᵀ` in math, `R.T` in NumPy) — which simply **swaps rows and columns**. Because pure rotation columns have length `1` and sit at `90°` to each other, swapping rows and columns gives the exact **'undo' rotation** (`R(-θ)`) for free!",
        ],
        codeSnippet: {
          language: "python",
          caption: "Converting a room point into the robot's local point of view with @ and .T",
          code: `import numpy as np

def rotation_2d(theta_rad: float) -> np.ndarray:
    c, s = np.cos(theta_rad), np.sin(theta_rad)
    # Col 1 = local +X arrow (c, s) | Col 2 = local +Y arrow (-s, c)
    return np.array([[c, -s],
                     [s,  c]])

def world_to_robot(p_world: np.ndarray, robot_xy: np.ndarray, theta_rad: float) -> np.ndarray:
    offset_in_world = p_world - robot_xy          # 1. Shift origin onto the robot
    R = rotation_2d(theta_rad)
    # .T swaps rows & columns (the exact 'undo' rotation!)
    # @ is Python's matrix-multiply operator (projects onto local X and Y)
    return R.T @ offset_in_world

# Mental-math check: robot at (2, 1) facing +90° (π/2 rad), cone at (2, 4)
print(np.round(world_to_robot(np.array([2.0, 4.0]), np.array([2.0, 1.0]), np.pi / 2), 3))
# -> [3. 0.]  (3 meters straight ahead, 0 meters left!)`,
        },
      },
    ],
    mathTakeaway: {
      title: "2×2 rotation matrix & switching between World and Robot frames",
      formula:
        "R(θ) = [[cos θ, -sin θ], [sin θ, cos θ]]   |   p_robot = R(θ)ᵀ · (p_world - t_robot)",
      explanation:
        "To go from **Robot → World**, rotate local coordinates with `R(θ)` and add `t_robot`. To go backward from **World → Robot**, subtract `t_robot` first and multiply by the transpose `R(θ)ᵀ` to undo the heading rotation.",
      symbolTable: [
        {
          symbol: "θ (theta)",
          meaning: "Robot heading angle — compass turn from world `+X` to local `+X`",
        },
        {
          symbol: "R(θ)",
          meaning: "2×2 rotation matrix whose columns are the local `+X` and `+Y` arrows",
        },
        {
          symbol: "R(θ)ᵀ",
          meaning: "Transpose of `R(θ)` (rows and columns swapped; `R.T` in NumPy) — undoes the rotation",
        },
        {
          symbol: "t_robot",
          meaning: "Robot's `(x, y)` position inside the room frame",
        },
        {
          symbol: "p_world, p_robot",
          meaning: "The exact same physical target point written in Room vs. Robot coordinates",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "A mobile robot is parked at `(0, 0)` facing straight along the room's `+Y` axis (heading `θ = 90°`). What is Column 1 of its 2×2 rotation matrix `R(90°)`?",
      options: [
        "Column 1 is (1, 0) — local X still points along world +X",
        "Column 1 is (0, 1) — local X points straight along world +Y",
        "Column 1 is (-1, 0) — local X points backward along world -X",
      ],
      correctIndex: 1,
      explanation:
        "Column 1 is always `(cos θ, sin θ)` — the direction of the robot's forward `+X` arrow in the room. At `θ = 90°`, `cos 90° = 0` and `sin 90° = 1`, giving `(0, 1)`.",
    },
    modernRoboticsNote:
      "Learned wrist-camera controllers almost always express motions in the camera or gripper's **local frame** rather than room coordinates — because 'move `3 cm` straight ahead toward the handle' works the same way even if someone rolls the workbench across the lab.",
  },

  "c1-m3": {
    moduleId: "c1-m3",
    readTime: "9 min read",
    intro:
      "Once a robot has a base, shoulder, wrist, wrist-mounted camera, and a coffee mug sitting on a table, juggling separate `R` matrices and `t` offset vectors by hand turns into spaghetti fast. We need a way to bundle rotation and shift into one clean object — and organize every part into a tree.",
    sectionsBeforeSandbox: [
      {
        heading: "Why 2D transforms use a 3×3 matrix (the '+1' padding trick)",
        paragraphs: [
          "Here is a classic surprise when you first read robotics code: why are 2D coordinate transforms stored as **3×3 matrices** instead of 2×2? Because plain 2×2 matrix multiplication `R @ [x, y]` always maps `(0, 0)` to `(0, 0)` — it can rotate or stretch around the origin, **but it can never add a translation `[tx, ty]`**!",
          "Computer graphics and robotics use a clever one-line workaround called **homogeneous coordinates**: pad every 2D point `[x, y]` with a trailing `1` to make `[x, y, 1]`, and tuck the shift `[tx, ty]` into the 3rd column of a **3×3 matrix**. Now a single `@` multiply rotates *and* shifts at the same time — which means chaining five joints in a row is just `T1 @ T2 @ T3 @ T4 @ T5`!",
        ],
        codeSnippet: {
          language: "python",
          caption: "Padding [x, y] with a 1 lets a single 3×3 matrix multiply handle rotation + translation together",
          code: `import numpy as np

def make_transform_2d(tx: float, ty: float, theta_rad: float) -> np.ndarray:
    c, s = np.cos(theta_rad), np.sin(theta_rad)
    # Top-left 2×2 rotates | Right column [tx, ty] shifts | Bottom [0, 0, 1] preserves the trailing 1
    return np.array([
        [c, -s, tx],
        [s,  c, ty],
        [0,  0,  1],
    ])

T_world_from_table = make_transform_2d(tx=1.5, ty=0.5, theta_rad=0.0)
T_table_from_mug   = make_transform_2d(tx=0.2, ty=0.3, theta_rad=0.0)

# Chain transforms with @ and map the mug's local origin [0, 0, 1] into the room:
mug_in_world = (T_world_from_table @ T_table_from_mug) @ np.array([0.0, 0.0, 1.0])
print(mug_in_world[:2])  # -> [1.7, 0.8] meters in the room!`,
        },
      },
      {
        heading: "TF trees: relative file paths & single source of truth",
        paragraphs: [
          "Every rigid 3×3 transform `T` also has an exact **matrix inverse (`T⁻¹`, or `np.linalg.inv(T)`)** — the **'undo' transform** that walks a parent-to-child arrow backward from child to parent.",
          "Frameworks like **ROS** (Robot Operating System, an open-source robotics middleware), **MuJoCo** (a fast physics simulator), and **Drake** (a model-based robotics toolkit) connect every coordinate frame into a **TF (Transform) Tree** where each frame has **at most one parent** — just like folders on your computer. Asking 'where is the `mug` from the `camera`'s point of view?' (`T_camera←mug`) works just like resolving a relative path `../../../../table/mug`: climb **up** from `camera` to `world` using undo transforms (`T⁻¹`), then walk **down** to `mug` using forward transforms (`T`).",
          "Why forbid loops in the graph? For the exact same **single-source-of-truth** reason you normalize a database! If you stored both `world → camera` and `wrist → camera` separately, the millisecond a wrist joint moved, those two paths would disagree about where the camera is in space.",
        ],
      },
    ],
    sandboxPrompt:
      "Click nodes in the **TF Tree** below (or pick frames in the dropdowns) to query `mug` expressed in the `camera` frame. Watch how climbing *up* toward `world` highlights **amber `T⁻¹` undo edges**, while walking *down* to the target highlights **blue `T` forward edges**.",
    sectionsAfterSandbox: [
      {
        heading: "Stepping into 3D: gimbal lock & why quaternions save the day",
        paragraphs: [
          "In 3D, Homogeneous Matrices grow to **4×4**, and rotations get one subtle wrinkle. Humans love reading 3D orientation as three sequential spin angles (**Roll, Pitch, Yaw**), but chaining three spin axes causes **gimbal lock**: if a camera pitches straight up `90°`, its first spin axis and third spin axis swing into alignment along the exact same vertical pole. You suddenly lose one steering direction, and trying to blend smoothly between two 3D poses makes the arm whip wildly sideways.",
          "To prevent that, robotics libraries store 3D rotations internally as **unit quaternions** — a 4-number tuple `[x, y, z, w]` normalized to length `1`. You never have to do 4D math in your head: libraries convert Roll/Pitch/Yaw into quaternions for you, smoothly **interpolate** (blend) between orientations without lockups, and pack them cleanly into 4×4 TF matrices.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Reading transform notation & chaining across a TF tree",
      formula:
        "p_camera = T_camera←mug · p_mug   where   T_camera←mug = (T_world→camera)⁻¹ · T_world→mug",
      explanation:
        "Read the arrow `T_camera←mug` right-to-left: it takes a point measured in `mug` and outputs it in `camera`. When multiplying chains, adjacent frame names cancel nicely (`camera←world · world←table · table←mug = camera←mug`).",
      symbolTable: [
        {
          symbol: "T_B←A (or T_A→B)",
          meaning: "3×3 (in 2D) or 4×4 (in 3D) homogeneous matrix mapping coordinates between frames",
        },
        {
          symbol: "T⁻¹",
          meaning: "Matrix inverse (`np.linalg.inv(T)`) — the 'undo' transform that reverses an arrow",
        },
        {
          symbol: "[x, y, 1]",
          meaning: "2D point padded with `1` so matrix multiplication includes translation `[tx, ty]`",
        },
        {
          symbol: "[x, y, z, w]",
          meaning: "Unit quaternion (length `1`) — glitch-free 3D rotation format free from gimbal lock",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "In the parent-child chain `world → base → shoulder → wrist → camera`, how does the TF tree compute the transform from `shoulder` to `camera` when expressing the shoulder's position in the camera's frame?",
      options: [
        "Walk forward edges down without inverting anything",
        "Walk backward using undo transforms (`T⁻¹`) from `camera` up to `wrist` and `shoulder`",
        "Climb all the way up to `world` first, even though `shoulder` is already an ancestor",
      ],
      correctIndex: 1,
      explanation:
        "Just like relative path `../..`, `shoulder` is already a direct ancestor of `camera`, so the lookup stops at their lowest common ancestor (`shoulder`) using only the two `T⁻¹` steps between `camera`, `wrist`, and `shoulder`.",
    },
    modernRoboticsNote:
      "When a real robot misses a pickup by `4 cm`, the #1 suspect is almost always a slightly off **camera extrinsic** (the static TF transform describing where the camera is bolted onto the wrist or table) or a swapped parent/child transform direction.",
  },

  "c1-m4": {
    moduleId: "c1-m4",
    readTime: "8 min read",
    intro:
      "Inside every robot joint sits an **encoder** — a tiny rotary angle sensor reporting that motor's current angle in real time. **Forward Kinematics (FK)** answers the most fundamental question in robotics: *given all my current joint angles, where is the robot's hand right now?*",
    sectionsBeforeSandbox: [
      {
        heading: "Right triangles vs. chained frame matrices",
        paragraphs: [
          "Robotics engineers call the gripper, suction cup, or welding tip at the end of an arm the **end-effector** (literally the part at the end that affects the world). Let's find where the end-effector lands on a flat 2-link arm with upper-arm length `L₁` and forearm length `L₂`.",
          "First, define what zero means: `θ₁ = 0°` points Link 1 straight along base `+X`, and **`θ₂ = 0°` means the forearm is stretched straight out along Link 1's direction** (zero bend at the elbow). When the elbow bends by `θ₂`, the forearm's total compass angle in the base frame becomes `θ₁ + θ₂`. Using basic right triangles, the elbow sits at `(L₁ cos θ₁, L₁ sin θ₁)` and the forearm adds `(L₂ cos(θ₁ + θ₂), L₂ sin(θ₁ + θ₂))`.",
          "Now here is the magic connection to Module 1.3: if you instead build one 3×3 matrix per link and multiply them down the chain (`T_base→elbow · T_elbow→gripper`, often written compactly in textbooks as `T₀¹ · T₁²`), you get the **exact same `(x, y, φ)` answer**! Better yet, in code, Forward Kinematics for *any* number of links becomes a clean `Array.reduce` pipeline.",
        ],
        codeSnippet: {
          language: "typescript",
          caption: "Forward Kinematics for an N-link planar arm written as a pure Array.reduce transform pipeline",
          code: `type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

// Rotate by thetaRad around the joint, then walk length L along the link's +X axis
function linkTransform(thetaRad: number, lengthL: number): Mat3 {
  const c = Math.cos(thetaRad), s = Math.sin(thetaRad);
  return [
    [c, -s, lengthL * c],
    [s,  c, lengthL * s],
    [0,  0, 1],
  ];
}

// Multiply T_base->link1 * T_link1->link2 * ... for any number of links!
function forwardKinematicsChain(links: { thetaRad: number; length: number }[]) {
  const identity: Mat3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const T = links.reduce((acc, link) => matMul3(acc, linkTransform(link.thetaRad, link.length)), identity);
  return { x: T[0][2], y: T[1][2], anglePhi: Math.atan2(T[1][0], T[0][0]) };
}`,
        },
      },
    ],
    sandboxPrompt:
      "Turn on **Triangle projections** and **Workspace** in the sandbox below, then scrub `θ₁` and `θ₂` (try setting `θ₂ = 0°` to see the forearm stretch straight along Link 1). Switch to **3-Link** mode or flip the **Point-of-View Frame** to sit right inside the gripper!",
    sectionsAfterSandbox: [
      {
        heading: "Reachable workspaces, inner dead zones, and wrist angle",
        paragraphs: [
          "When you turned on the **Workspace** overlay and tweaked `L₁` and `L₂`, you probably spotted a hollow donut shape! At full stretch (`θ₂ = 0°`), the tip reaches outer radius `L₁ + L₂`. When folded all the way back on itself (`θ₂ = 180°`), the tip lands at distance `|L₁ - L₂|` from the shoulder. Whenever one link is longer than the other (`L₁ ≠ L₂`), that inner circle of radius `|L₁ - L₂|` becomes a **dead zone** the gripper can never touch.",
          "Notice one last trade-off: Forward Kinematics is **fast, deterministic, and always has one unique answer**. On a 2-link arm, picking `(x, y)` uses up both joints, leaving you stuck with whatever tool angle `φ = θ₁ + θ₂` happens to come out. Adding a 3rd link (`θ₃`) lets `φ = θ₁ + θ₂ + θ₃` tilt the gripper level — say, keeping a glass of water upright — while `θ₁` and `θ₂` move it across space.",
        ],
      },
    ],
    mathTakeaway: {
      title: "2-link Forward Kinematics: triangles & chained matrices agree",
      formula:
        "T_base→gripper = T₀¹(θ₁, L₁) · T₁²(θ₂, L₂)   ⇒   x = L₁ cos θ₁ + L₂ cos(θ₁ + θ₂),  y = L₁ sin θ₁ + L₂ sin(θ₁ + θ₂),  φ = θ₁ + θ₂",
      explanation:
        "Whether you add up right-triangle legs or multiply 3×3 link matrices from base to tip, one array of joint angles `[θ₁, θ₂]` always maps to **one exact end-effector pose `(x, y, φ)`**.",
      symbolTable: [
        {
          symbol: "L₁, L₂",
          meaning: "Physical link lengths (meters) of the upper arm (`L₁`) and forearm (`L₂`)",
        },
        {
          symbol: "θ₁, θ₂",
          meaning: "Shoulder angle (`θ₁`) and relative elbow bend (`θ₂ = 0°` means stretched straight)",
        },
        {
          symbol: "T₀¹ · T₁²",
          meaning: "Compact shorthand for `T_base→elbow · T_elbow→gripper` (Frame 0 = base, 1 = elbow, 2 = gripper)",
        },
        {
          symbol: "|L₁ - L₂|, L₁ + L₂",
          meaning: "Inner dead-zone radius (folded back) and outer max-reach radius (stretched flat)",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "A 2-link planar arm has upper arm `L₁ = 1.2 m` and forearm `L₂ = 0.5 m`. What is the closest distance to its own shoulder base that the end-effector tip can physically reach?",
      options: [
        "0.0 m — any 2-link arm can fold back to touch its own shoulder",
        "0.7 m — the length difference |L₁ - L₂| leaves a hollow inner dead zone",
        "1.7 m — the sum L₁ + L₂",
      ],
      correctIndex: 1,
      explanation:
        "Even if you fold the elbow completely back (`θ₂ = 180°`), the `0.5 m` forearm only comes partway back along the `1.2 m` upper arm, leaving an unreachable inner circle of radius `|1.2 - 0.5| = 0.7 m`.",
    },
    modernRoboticsNote:
      "Physics engines like MuJoCo and NVIDIA Isaac Sim run Forward Kinematics on **every single simulation tick** — walking the joint tree from encoders to update every link's hitbox and wrist camera pose before checking collisions or rendering camera frames.",
  },

  "c1-m5": {
    moduleId: "c1-m5",
    readTime: "9 min read",
    intro:
      "Forward Kinematics is a cozy one-way street: pass in joint angles, get back one clean gripper pose. Real life asks the reverse question: *I see an apple at `(x, y)` — what joint angles put my gripper there?* That reverse puzzle is **Inverse Kinematics (IK)**, and three interesting edge cases pop up right away.",
    sectionsBeforeSandbox: [
      {
        heading: "Multiple answers, out-of-reach targets, and singularities",
        paragraphs: [
          "Place your fingertips on a spot on your desk right now. Without lifting your fingertips, swing your elbow left and right — more than one joint combination lands your hand on the exact same spot! On a 2-link arm, almost every reachable `(x, y)` target has **two valid solutions**: **elbow-down** and **elbow-up**.",
          "What if the target is across the room? Let `r = √(x² + y²)` be the straight-line distance from the shoulder to the target. If `r > L₁ + L₂` (too far) or `r < |L₁ - L₂|` (inside the inner dead zone), **zero exact solutions exist**. In code, the triangle formula passes a number outside `[-1, 1]` into **`arccos`** (`Math.acos` in JS / `np.arccos` in Python — the inverse cosine function that converts a ratio back into an angle), which would return `NaN` unless we clamp or reject it!",
          "Right on the boundary `r = L₁ + L₂` where the arm stretches **completely straight (`θ₂ = 0°`)**, elbow-up and elbow-down merge into a single line called a **kinematic singularity** — a stretched-flat or folded-back pose where the arm loses the ability to move radially outward, and tiny sideways target shifts demand huge joint swings.",
        ],
      },
      {
        heading: "Closed-form formulas vs. iterative while-loop solvers",
        paragraphs: [
          "Engineers solve IK in two ways. A **closed-form solver** is an exact one-shot plug-in formula (`O(1)`, no loop) — for a 2-link arm, high-school Law of Cosines nails `[θ₁, θ₂]` in five lines of trig. But on a 7-joint arm dodging a shelf, neat plug-in formulas vanish.",
          "So general robots use an **iterative solver**: a `while (error > tolerance)` loop that nudges joints closer to the target step by step, such as **Cyclic Coordinate Descent (CCD)** below or **Jacobian methods** (which we'll build visually in Course 2):",
        ],
        codeSnippet: {
          language: "python",
          caption: "Core intuition of Cyclic Coordinate Descent (CCD): loop from tip joint back to base, aiming each hinge at the target",
          code: `import numpy as np

def solve_ik_ccd(angles: np.ndarray, lengths: list[float], target_xy: np.ndarray, tol=1e-3):
    for _step in range(50):                       # Cap max iterations so unreachable targets don't loop forever
        tip_xy = fk_tip(angles, lengths)
        if np.linalg.norm(target_xy - tip_xy) < tol:
            break                                 # Close enough!
        # Adjust one joint at a time, starting near the wrist and working back to the shoulder:
        for i in reversed(range(len(angles))):
            joint_xy = fk_joint_origin(angles, lengths, i)
            angle_to_tip    = np.arctan2(tip_xy[1] - joint_xy[1], tip_xy[0] - joint_xy[0])
            angle_to_target = np.arctan2(target_xy[1] - joint_xy[1], target_xy[0] - joint_xy[0])
            angles[i] += angle_to_target - angle_to_tip  # Rotate joint i to line tip up with target
            tip_xy = fk_tip(angles, lengths)
    return angles`,
        },
      },
    ],
    sandboxPrompt:
      "Drag the orange crosshair around the workspace below. In **Geometric** mode, flip **Elbow-Down / Elbow-Up** (watch the dashed ghost twin!) and drag outside the outer ring to trigger **Unreachable**. Then switch to **Iterative (CCD)** and click **`+1 Step`** to watch the loop walk the tip onto the target.",
    sectionsAfterSandbox: [
      {
        heading: "Why iterative solvers feel smooth on real robots",
        paragraphs: [
          "When you clicked `+1 Step` in **Iterative (CCD)** mode, notice how the first two steps erased 80% of the distance gap while later steps gently polished the last millimeters. Even better: because an iterative loop starts from the robot's *current* angles on the previous frame, it naturally stays on whichever elbow side it is already using — avoiding sudden, scary arm flips from elbow-down to elbow-up mid-task.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Closed-form 2-link Law of Cosines for elbow angle θ₂",
      formula:
        "r = √(x² + y²),   cos(θ₂) = (r² - L₁² - L₂²) / (2 · L₁ · L₂)   ⇒   θ₂ = ± arccos(cos(θ₂))",
      explanation:
        "When `cos(θ₂)` stays strictly inside `(-1, 1)`, `+arccos(...)` and `-arccos(...)` give the **two distinct elbow branches**. Right at full stretch (`r = L₁ + L₂`), `cos(θ₂) = 1` and `±arccos(1) = ±0°` collapse into one straight-line singularity; outside `[-1, 1]`, the target is out of reach.",
      symbolTable: [
        {
          symbol: "r = √(x² + y²)",
          meaning: "Straight-line distance from the shoulder origin `(0, 0)` to the target `(x, y)`",
        },
        {
          symbol: "arccos",
          meaning: "Inverse cosine (`Math.acos` / `np.arccos`) — valid only for inputs inside `[-1, 1]`",
        },
        {
          symbol: "± (plus/minus)",
          meaning: "Selects between the two valid mirror postures: **elbow-up** vs. **elbow-down**",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "Why does a 2-link arm have two valid IK solutions for interior targets, yet only a single solution right on the outer boundary circle `r = L₁ + L₂`?",
      options: [
        "At r = L₁ + L₂ the arm is stretched completely straight (θ₂ = 0°), so +0° and -0° merge into one straight-arm singularity",
        "The solver switches from radians to degrees at the outer circle",
        "Gravity pulls the elbow downward near maximum reach",
      ],
      correctIndex: 0,
      explanation:
        "On the outer boundary `r = L₁ + L₂`, the ratio inside `arccos` equals `1`. Since `arccos(1) = 0°`, `+0°` (elbow-down) and `-0°` (elbow-up) become the exact same fully extended line — a kinematic singularity.",
    },
    modernRoboticsNote:
      "During **teleoperation** (a human steering a robot live with a VR controller or leader arm), your software receives 3D hand poses 50 times per second and runs a fast iterative IK loop underneath to turn those poses into smooth, flip-free motor angles.",
  },

  "c1-m6": {
    moduleId: "c1-m6",
    readTime: "8 min read",
    intro:
      "Time to connect every dot from Course 1! Degrees of freedom, local coordinate frames, TF trees, Forward Kinematics, and Inverse Kinematics aren't isolated math puzzles — together, they form the exact five-step loop behind spotting an object with a camera and picking it up.",
    sectionsBeforeSandbox: [
      {
        heading: "The 5-stage tabletop pick-and-place pipeline",
        paragraphs: [
          "Imagine an overhead camera looking down at an orange block on a workbench. The camera has no idea where the robot's shoulder is — it only measures `p_camera` relative to its own lens. Watch how all five Course 1 tools hand the baton down the pipeline to produce our target joint-angle array **`q*`** (`[θ₁*, θ₂*]`):",
        ],
        bullets: [
          "**1. Detect in Camera Frame:** A vision detector spots the block relative to the lens, outputting `p_camera`.",
          "**2. Transform via TF Tree:** We multiply `T_base←world · T_world←camera · p_camera` to express that exact same block as `p_base` in the robot shoulder's coordinate frame.",
          "**3. Solve Inverse Kinematics:** Our IK solver computes a candidate target joint-angle array `q* = [θ₁*, θ₂*]` that reaches `p_base`.",
          "**4. Verify with Forward Kinematics & Grasp:** Before moving real metal, we run `FK(q*)` to verify `FK(q*) ≈ p_base` within `< 1 mm` and check joint limits, then close the gripper.",
          "**5. Place at Goal:** A second IK + FK-check pass carries the grasped block cleanly over to the drop zone.",
        ],
        codeSnippet: {
          language: "typescript",
          caption: "TypeScript tip: tag coordinate types by frame so the compiler stops you from passing raw camera points into IK!",
          code: `// Branded types cost zero bytes at runtime, but catch frame mix-ups at compile time:
type CameraPoint = { x: number; y: number; readonly __frame: "camera" };
type BasePoint   = { x: number; y: number; readonly __frame: "base" };

function transformCameraToBase(pt: CameraPoint, tfTree: TFTree): BasePoint {
  const [x, y] = tfTree.lookup("base", "camera").apply(pt.x, pt.y);
  return { x, y, __frame: "base" };
}

function solveIK(targetInBase: BasePoint): [number, number] { /* ... */ return [0.6, -0.9]; }

// solveIK(rawCameraDetection);  // ❌ TypeScript compile error! Wrong coordinate frame!
const targetInBase = transformCameraToBase(rawCameraDetection, tfTree);
const qStar = solveIK(targetInBase); // ✅ Compiles cleanly and safely`,
        },
      },
    ],
    sandboxPrompt:
      "Slide the orange block along the table below, then click **Next Stage** through all **5 stages** from camera detection to placement. Next, switch between the three **Policy Frame** buttons to see what happens when an AI controller uses joint angles vs. wrist-camera nudges.",
    sectionsAfterSandbox: [
      {
        heading: "Why AI robot policies still care deeply about frames & deltas",
        paragraphs: [
          "When people hear about modern AI robotics, it is tempting to think neural networks replace coordinate frames completely. In practice, one of the highest-leverage choices you make when training a **policy** — an AI model or control function `policy(observation) -> action` — is **which coordinate frame its actions use**!",
          "Instead of predicting absolute room coordinates, most modern manipulation policies output small **deltas (`Δx, Δy`)** — tiny relative nudges like browser `window.scrollBy(dx, dy)` meaning *'move 2 cm forward and 1 cm left from where the hand is right now'* at 20–50 Hz:",
        ],
        bullets: [
          "**Joint-angle actions:** Simple and direct, but tied to one exact robot arm geometry.",
          "**Base-frame end-effector deltas (`Δx, Δy` in base):** Easy to feed into IK, though tied to where the base sits relative to the table.",
          "**Camera-relative deltas (`Δx, Δy` in wrist camera):** If a camera is mounted on the wrist, 'nudge `2 cm` toward the handle in my camera view' still works even if someone bumps the workbench `30 cm` sideways!",
        ],
      },
    ],
    mathTakeaway: {
      title: "From camera pixels to verified joint angles",
      formula:
        "p_base = T_base←world · T_world←camera · p_camera   ⇒   q* = IK(p_base)   ⇒   check ‖FK(q*) - p_base‖ < ε",
      explanation:
        "Cameras measure in sensor frames, motors move in joint angles, and the TF tree + IK/FK pair translate cleanly between them — whether driven by classical code or a learned neural policy.",
      symbolTable: [
        {
          symbol: "p_camera, p_base",
          meaning: "Target block coordinates measured in the `camera` frame vs. the arm's `base` frame",
        },
        {
          symbol: "q* = [θ₁*, θ₂*]",
          meaning: "Solved target array of joint angles returned by Inverse Kinematics",
        },
        {
          symbol: "Δx, Δy (deltas)",
          meaning: "Small relative position nudges from the current pose (like `scrollBy(dx, dy)`)",
        },
        {
          symbol: "ε (epsilon)",
          meaning: "Tiny position error tolerance (e.g., `0.001 m` = `1 mm`) verified via Forward Kinematics",
        },
      ],
    },
    checkYourIntuition: {
      question:
        "Suppose someone bumps the entire workbench `30 cm` to the right without recalibrating the room-to-table transform. Which policy output format adapts most naturally using live wrist-camera images?",
      options: [
        "Pre-recorded absolute joint angles memorized from the old table spot",
        "Hardcoded room-frame `(x, y)` coordinates",
        "Camera-relative end-effector deltas (`Δx, Δy` nudges in the wrist camera's frame)",
      ],
      correctIndex: 2,
      explanation:
        "Because wrist-camera deltas command small relative nudges (`Δx, Δy`) directly toward what the wrist lens sees right now, shifting the table in the room doesn't break the local relationship between gripper and block.",
    },
    modernRoboticsNote:
      "You've got the core geometric toolkit of robotics under your belt! In **Course 2**, we scale up from flat 2-link arms to full 3D robot skeletons in XML (`URDF`/`MJCF`) and meet the **Jacobian** — the lookup matrix connecting motor speeds to smooth hand velocities.",
  },
};

export function getCourse1Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_1_LESSONS[moduleId];
}
