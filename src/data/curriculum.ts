export type SandboxRuntime =
  | "native-canvas"
  | "marimo"
  | "threejs"
  | "mujoco-wasm";

export interface SandboxSpec {
  id: string;
  title: string;
  shortTitle: string;
  courseSlug: string;
  courseNumber: number;
  moduleNumber: number;
  description: string;
  runtime: SandboxRuntime;
  implemented?: boolean;
  notebookPath?: string;
  controls: string[];
  outputs: string[];
}

export interface CompanionNotebookSpec {
  pyPath: string;
  ipynbPath: string;
  title: string;
  summary: string;
  exercises: string[];
}

export interface ModuleSpec {
  id: string;
  number: number;
  slug: string;
  title: string;
  summary: string;
  keyConcepts: string[];
  linkedSandboxId?: string;
  companionNotebook?: CompanionNotebookSpec;
}

export interface CourseSpec {
  id: string;
  number: number;
  slug: string;
  title: string;
  shortTitle: string;
  coreFocus: string;
  whyItMatters: string;
  accentHex: string;
  accentLabel: string;
  estimatedHours: string;
  modules: ModuleSpec[];
  sandboxes: SandboxSpec[];
}

export const RUNTIME_META: Record<
  SandboxRuntime,
  {
    label: string;
    shortLabel: string;
    description: string;
    techStack: string;
    embedStrategy: string;
  }
> = {
  "native-canvas": {
    label: "Native Canvas / SVG",
    shortLabel: "Canvas / SVG",
    description:
      "Smooth 60fps 2D geometry, coordinate frame, and graph visualizers built in React and SVG/Canvas so sliders respond instantly.",
    techStack: "React + SVG / HTML5 Canvas",
    embedStrategy: "Direct client component island inside Next.js lesson pages",
  },
  marimo: {
    label: "marimo Notebook (WASM)",
    shortLabel: "marimo",
    description:
      "Interactive Python notebooks running right in your browser via WebAssembly for tuning controllers, filters, and reward functions.",
    techStack: "marimo + NumPy / SciPy (HTML-WASM)",
    embedStrategy:
      "Sandboxed iframe / static WASM export mounted via SandboxHost",
  },
  threejs: {
    label: "3D Scene Inspector",
    shortLabel: "Three.js",
    description:
      "Interactive 3D robot skeleton viewers, simple pill/box hitboxes, and coordinate frame inspectors you can orbit in the browser.",
    techStack: "Three.js / React Three Fiber",
    embedStrategy: "Lazy-loaded WebGL island with shared frame state",
  },
  "mujoco-wasm": {
    label: "Physics Sim (MuJoCo WASM)",
    shortLabel: "MuJoCo WASM",
    description:
      "Real-time 3D physics simulations with gravity, motor forces, and surface contact running locally in WebAssembly.",
    techStack: "MuJoCo WASM + WebGL",
    embedStrategy: "Worker-backed WASM physics loop mounted in SandboxHost",
  },
};

export const COURSES: CourseSpec[] = [
  {
    id: "course-1",
    number: 1,
    slug: "frames-transform-networks-kinematics",
    title: "Frames, Transform Networks & Intro to Kinematics",
    shortTitle: "Frames & Kinematics",
    coreFocus:
      "Build a clear visual intuition for robot geometry from scratch: how hinges and sliders create motion without worrying about motor forces yet, why every camera and gripper gets its own local coordinate axes, how a transform tree keeps dozens of moving parts in sync, and how code translates between joint angles and 2D/3D space.",
    whyItMatters:
      "Picking and debugging coordinate frames comes up constantly in real robotics work — whether you are mounting a camera onto a robot's wrist, mapping a human operator's VR controller movements onto a robot arm, or choosing which coordinate frame an AI model should use to predict motions.",
    accentHex: "#2563eb",
    accentLabel: "Geometry & Frames",
    estimatedHours: "3–4 hrs",
    modules: [
      {
        id: "c1-m1",
        number: 1,
        slug: "what-is-a-robot-and-kinematics",
        title: "What is a Robot, and What is Kinematics?",
        summary:
          "See how kinematics studies pure motion geometry before forces enter the picture, meet the two joint types behind almost every robot — hinges (revolute) and sliders (prismatic) — and count degrees of freedom like independent function parameters.",
        keyConcepts: [
          "Motion geometry vs. motor forces",
          "Rigid links, hinges & sliders",
          "Degrees of freedom (DOF)",
        ],
        linkedSandboxId: "dof-explorer",
        companionNotebook: {
          pyPath: "notebooks/course-1/01_what_is_kinematics_dof.py",
          ipynbPath: "notebooks/colab/course-1/01_what_is_kinematics_dof.ipynb",
          title: "01 · Joints, Linkages & Degrees of Freedom Lab",
          summary:
            "Write a short Python/NumPy function to chain hinges and sliders together, then sample thousands of random joint settings to plot what the arm can reach.",
          exercises: [
            "Add a 3rd rotating hinge link and see how the reachable dot cloud fills in",
            "Swap Joint 1 to a straight-line slider and measure its horizontal span",
          ],
        },
      },
      {
        id: "c1-m2",
        number: 2,
        slug: "coordinate-frames",
        title: "Coordinate Frames",
        summary:
          "Learn why cameras, wheels, and grippers each carry their own local coordinate axes (much like nested CSS divs), and read 2×2 rotation matrices visually as direction arrows instead of memorized trig tables.",
        keyConcepts: [
          "Room vs. robot-local coordinates",
          "2D position & compass heading",
          "2×2 rotation matrices as axis arrows",
        ],
        linkedSandboxId: "coordinate-frames-lab",
        companionNotebook: {
          pyPath: "notebooks/course-1/02_coordinate_frames_rotations.py",
          ipynbPath: "notebooks/colab/course-1/02_coordinate_frames_rotations.ipynb",
          title: "02 · Coordinate Frames & 2×2 Rotation Matrix Lab",
          summary:
            "Write clean world_to_robot() and robot_to_world() helper functions in NumPy and plot the exact same scene from the room's view and the robot's view.",
          exercises: [
            "Check in code that multiplying a rotation matrix by its transpose gives the 2×2 identity matrix",
            "Convert 5 obstacle points from a robot's onboard laser scanner into room coordinates",
          ],
        },
      },
      {
        id: "c1-m3",
        number: 3,
        slug: "transform-networks-tf-trees",
        title: "Transform Networks (TF Trees)",
        summary:
          "Bundle rotation and translation into a single 3×3 matrix, connect every part of a robot into a loop-free parent-child tree (like relative file paths), walk arrows forward and backward to convert camera detections into gripper coordinates, and see why 3D engines use quaternions to avoid gimbal lock.",
        keyConcepts: [
          "All-in-one 3×3 transform matrices",
          "Parent-child TF trees & undo transforms",
          "3D rotations, gimbal lock & quaternions",
        ],
        linkedSandboxId: "tf-tree-inspector",
        companionNotebook: {
          pyPath: "notebooks/course-1/03_transform_networks_tf_trees.py",
          ipynbPath: "notebooks/colab/course-1/03_transform_networks_tf_trees.ipynb",
          title: "03 · Homogeneous Matrices & TF Tree Lookup Lab",
          summary:
            "Build 3×3 transform helpers and a small TFTree Python class that finds the path between any two coordinate frames and multiplies the matrices along it.",
          exercises: [
            "Attach a new gripper_tip child frame to the wrist and look up where the coffee mug sits relative to it",
            "Verify that looking up A-to-B multiplied by B-to-A gives the identity matrix",
          ],
        },
      },
      {
        id: "c1-m4",
        number: 4,
        slug: "forward-kinematics",
        title: "Forward Kinematics",
        summary:
          "Start from known joint angles and calculate exactly where the robot's hand (end-effector) lands in space — first with everyday right triangles, then by chaining frame matrices down 2-link and 3-link arms to map out the reachable workspace.",
        keyConcepts: [
          "Chaining joint matrices base-to-gripper",
          "2-link & 3-link flat (planar) arms",
          "Reachable workspace & dead zones",
        ],
        linkedSandboxId: "pov-frame-switcher",
        companionNotebook: {
          pyPath: "notebooks/course-1/04_forward_kinematics.py",
          ipynbPath: "notebooks/colab/course-1/04_forward_kinematics.ipynb",
          title: "04 · Forward Kinematics: Triangles vs. Chained SE(2)",
          summary:
            "Compare basic right-triangle trig against chained 3×3 matrices on 2-link and 3-link arms, and plot how mechanical joint limits clip the workspace.",
          exercises: [
            "Restrict each joint to [-90°, 90°] and plot the clipped reachable region",
            "Extend the matrix-chaining function to handle a 4-link arm with one extra loop turn",
          ],
        },
      },
      {
        id: "c1-m5",
        number: 5,
        slug: "inverse-kinematics",
        title: "Inverse Kinematics",
        summary:
          "Flip the problem around: given a target (x, y) spot for the gripper, solve for the joint angles that reach it — exploring elbow-up vs. elbow-down choices, out-of-reach targets, stretched-straight lockups (singularities), and one-shot formulas vs. step-by-step loops.",
        keyConcepts: [
          "Elbow-up vs. elbow-down solutions",
          "Out-of-reach targets & straight-arm lockups",
          "One-shot trig vs. step-by-step solvers (CCD)",
        ],
        linkedSandboxId: "iterative-ik-playground",
        companionNotebook: {
          pyPath: "notebooks/course-1/05_inverse_kinematics.py",
          ipynbPath: "notebooks/colab/course-1/05_inverse_kinematics.ipynb",
          title: "05 · Inverse Kinematics: Geometric vs. Iterative CCD",
          summary:
            "Write both an exact triangle-formula IK solver and a step-by-step Cyclic Coordinate Descent (CCD) loop in Python, then watch the tip error shrink each turn.",
          exercises: [
            "Test a target right on the fully stretched outer circle r = L₁ + L₂",
            "Extend your step-by-step CCD loop so a 3-link arm can reach targets cleanly",
          ],
        },
      },
      {
        id: "c1-m6",
        number: 6,
        slug: "end-to-end-pick-and-place-loop",
        title: "End-to-End Pick and Place Loop",
        summary:
          "Wire everything from Course 1 into one working pipeline — camera detection, TF tree coordinate conversion, inverse kinematics, and forward kinematics verification — and see why modern AI control functions care deeply about coordinate frames.",
        keyConcepts: [
          "5-stage camera-to-gripper pipeline",
          "Solving IK & double-checking with FK",
          "Relative nudges (deltas) in AI policies",
        ],
        linkedSandboxId: "pick-and-place-loop",
        companionNotebook: {
          pyPath: "notebooks/course-1/06_end_to_end_pick_and_place.py",
          ipynbPath: "notebooks/colab/course-1/06_end_to_end_pick_and_place.ipynb",
          title: "06 · End-to-End Tabletop Pick-and-Place Loop",
          summary:
            "Connect camera coordinates, TF tree lookups, IK, and FK checks in a single Python script, then simulate what breaks when the workbench gets bumped.",
          exercises: [
            "Add a safe hover waypoint 10 cm above the block before lowering to grasp",
            "Simulate a 2 cm camera mounting error and measure how far the gripper misses",
          ],
        },
      },
    ],
    sandboxes: [
      {
        id: "dof-explorer",
        title: "DOF Explorer",
        shortTitle: "DOF Explorer",
        courseSlug: "frames-transform-networks-kinematics",
        courseNumber: 1,
        moduleNumber: 1,
        description:
          "Lock and unlock individual joints or swap hinges for straight sliders to see how each active joint changes the blue cloud of reachable points.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Lock/unlock individual joints",
          "Switch joint type (revolute vs. prismatic)",
          "2-Link, Prismatic+Wrist, and 3-Link presets",
        ],
        outputs: [
          "Live DOF counter",
          "Sweepable reachable manifold",
        ],
      },
      {
        id: "coordinate-frames-lab",
        title: "Coordinate Frames & Visual 2×2 Rotation Lab",
        shortTitle: "Coordinate Frames Lab",
        courseSlug: "frames-transform-networks-kinematics",
        courseNumber: 1,
        moduleNumber: 2,
        description:
          "Drive a small robot and target cone around a room, flip between the room's view and the robot's view, and watch the 2×2 rotation matrix columns mirror the robot's axes.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Robot X, Y, and heading θ sliders",
          "Draggable target cone in the room",
          "Room Frame vs. Robot Frame POV switcher",
        ],
        outputs: [
          "Color-coded 2×2 rotation matrix columns",
          "Live World vs. Robot local coordinates",
        ],
      },
      {
        id: "tf-tree-inspector",
        title: "Transform Network Graph & Tabletop Inspector",
        shortTitle: "TF Tree Inspector",
        courseSlug: "frames-transform-networks-kinematics",
        courseNumber: 1,
        moduleNumber: 3,
        description:
          "Pick any two coordinate frames in a tabletop robot tree to highlight forward steps, backward undo steps, and the combined 3×3 transform matrix.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Select source and target frames",
          "Shoulder, wrist, and mug position sliders",
          "Clickable TF tree nodes",
        ],
        outputs: [
          "Highlighted forward (T) and inverted (T⁻¹) path",
          "Chained transform expression & SE(2) matrix",
        ],
      },
      {
        id: "pov-frame-switcher",
        title: "Forward Kinematics & Point-of-View Frame Switcher",
        shortTitle: "FK & Frame Switcher",
        courseSlug: "frames-transform-networks-kinematics",
        courseNumber: 1,
        moduleNumber: 4,
        description:
          "Scrub joint angles on a 2-link or 3-link arm, overlay right-triangle math, reveal the reachable ring, and re-center the grid on the world, base, or gripper.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "2-Link / 3-Link mode toggle & joint angle sliders",
          "Link length controls & triangle projection overlay",
          "Point-of-view frame switcher (World / Base / Tool)",
        ],
        outputs: [
          "Live planar arm & coordinate axes",
          "End-effector pose (x, y, φ)",
          "Homogeneous transform matrix T",
        ],
      },
      {
        id: "iterative-ik-playground",
        title: "Iterative vs. Geometric Inverse Kinematics Playground",
        shortTitle: "Iterative IK Playground",
        courseSlug: "frames-transform-networks-kinematics",
        courseNumber: 1,
        moduleNumber: 5,
        description:
          "Drag a target crosshair around the workspace to compare instant triangle-formula IK (elbow-up vs. elbow-down) against a step-by-step CCD loop.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Draggable target point & X/Y sliders",
          "Solver mode (Geometric vs. Iterative CCD)",
          "Elbow branch toggle & CCD step scrubber",
        ],
        outputs: [
          "Ghost alternate solution & convergence bar plot",
          "Unreachable target & singularity warnings",
        ],
      },
      {
        id: "pick-and-place-loop",
        title: "End-to-End Pick-and-Place Loop & Policy Frames",
        shortTitle: "Pick & Place Loop",
        courseSlug: "frames-transform-networks-kinematics",
        courseNumber: 1,
        moduleNumber: 6,
        description:
          "Step through a 5-stage tabletop pick-and-place task from camera detection to placement, then test how different coordinate frame choices help AI policies adapt.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "5-stage pipeline stepper",
          "Slide target block along the table",
          "Policy frame selector (Joint / Base EEF / Camera-Relative)",
        ],
        outputs: [
          "Stage-by-stage frame coordinates & FK error",
          "Policy generalization trade-off readout",
        ],
      },
    ],
  },
  {
    id: "course-2",
    number: 2,
    slug: "robot-modeling-velocities-physical-structure",
    title: "Robot Modeling, Velocities & Physical Structure",
    shortTitle: "Modeling & Velocities",
    coreFocus:
      "Grow from simple flat linkages to full multi-limbed robots defined in XML files, and move from static poses to smooth velocities, straight-arm speed bottlenecks, and wheeled mobile bases.",
    whyItMatters:
      "Whenever you load a robot into a physics simulator like MuJoCo, Isaac, or Drake, you rely on URDF/MJCF XML robot skeleton files, convex collision primitives (simple pill/box hitboxes for fast physics), and the Jacobian — the lookup matrix connecting motor speeds to hand speed.",
    accentHex: "#059669",
    accentLabel: "Structure & Jacobians",
    estimatedHours: "3–4 hrs",
    modules: [
      {
        id: "c2-m1",
        number: 1,
        slug: "kinematic-trees-and-robot-descriptions",
        title: "Kinematic Trees and Robot Description Formats",
        summary:
          "Scale up from a single arm chain to branched four-legged robots and humanoids by reading and writing URDF and MJCF — the standard XML robot skeleton files that define links, joints, offsets, and angle limits.",
        keyConcepts: [
          "Branched robot trees (arms & legs)",
          "URDF & MJCF XML skeleton files",
          "Joint origins, spin axes & limits",
        ],
        linkedSandboxId: "urdf-capsule-editor",
        companionNotebook: {
          pyPath: "notebooks/course-2/01_kinematic_trees_urdf.py",
          ipynbPath: "notebooks/colab/course-2/01_kinematic_trees_urdf.ipynb",
          title: "01 · Kinematic Trees & URDF Parsing Lab",
          summary:
            "Parse a URDF XML robot skeleton file in Python, inspect parent-child joint limits, and calculate every link's 3D pose across a branched robot.",
          exercises: [
            "Add a second leg branch to the XML skeleton tree and compute its foot position",
            "Clamp out-of-range joint angles to their XML limits during forward kinematics",
          ],
        },
      },
      {
        id: "c2-m2",
        number: 2,
        slug: "visual-meshes-vs-collision-primitives",
        title: "Visual Meshes vs. Collision Primitives",
        summary:
          "See why physics engines draw pretty 3D meshes on screen while secretly wrapping links in convex collision primitives — simple pill, sphere, and box hitboxes (just like game engines) — to check thousands of contacts per second.",
        keyConcepts: [
          "Display meshes vs. physics hitboxes",
          "Simple pill, sphere & box hitboxes",
          "Fast contact-check performance",
        ],
        linkedSandboxId: "urdf-capsule-editor",
        companionNotebook: {
          pyPath: "notebooks/course-2/02_visual_vs_collision_primitives.py",
          ipynbPath: "notebooks/colab/course-2/02_visual_vs_collision_primitives.ipynb",
          title: "02 · Visual Meshes vs. Collision Capsules Lab",
          summary:
            "Write a fast point-to-pill (capsule) distance function in Python and benchmark how much quicker simple hitboxes run than checking thousands of mesh triangles.",
          exercises: [
            "Calculate the shortest gap between two moving pill hitboxes in 2D",
            "Fit a tight pill hitbox radius around a cloud of 3D mesh vertices",
          ],
        },
      },
      {
        id: "c2-m3",
        number: 3,
        slug: "standardized-arm-conventions",
        title: "Standardized Arm Conventions",
        summary:
          "Demystify Denavit-Hartenberg (DH) tables and Product of Exponentials (PoE) — the two standard ways to write 3D joint geometry in code — so you can read datasheets and modern robotics libraries without getting lost.",
        keyConcepts: [
          "Denavit-Hartenberg (DH) compact tables",
          "Product of Exponentials (PoE) spin axes",
          "Defining joints in a zero-angle home pose",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-2/03_standardized_arm_conventions.py",
          ipynbPath: "notebooks/colab/course-2/03_standardized_arm_conventions.ipynb",
          title: "03 · DH Parameters vs. Product of Exponentials",
          summary:
            "Implement both a classic DH-table solver and a home-pose spin-axis (Product of Exponentials) solver in NumPy and verify they land on the exact same 3D pose.",
          exercises: [
            "Translate a 3-joint datasheet DH table into intuitive home-pose spin axes",
            "Test 3D rotation around an angled joint axis and verify the resulting tip coordinates",
          ],
        },
      },
      {
        id: "c2-m4",
        number: 4,
        slug: "differential-kinematics-and-jacobians",
        title: "Differential Kinematics and Jacobians",
        summary:
          "Meet the Jacobian — the lookup matrix connecting motor speeds to hand speed — and draw speed bubbles (manipulability ellipsoids) to see why a nearly straight arm forces motors to spin wildly.",
        keyConcepts: [
          "Jacobian: motor-to-hand speed matrix",
          "Directional speed bubbles (ellipsoids)",
          "Straight-arm speed spikes & damping",
        ],
        linkedSandboxId: "manipulability-ellipsoid",
        companionNotebook: {
          pyPath: "notebooks/course-2/04_differential_kinematics_jacobians.py",
          ipynbPath: "notebooks/colab/course-2/04_differential_kinematics_jacobians.ipynb",
          title: "04 · Jacobians, Singularities & Manipulability Ellipsoids",
          summary:
            "Build the Jacobian matrix in NumPy, draw the arm's directional speed bubble, and add a small safety damping term so motor speeds stay calm near full extension.",
          exercises: [
            "Straighten the elbow toward 0° and plot how naive motor speed commands spike",
            "Tune the damping knob λ to keep joint speeds smooth right through full extension",
          ],
        },
      },
      {
        id: "c2-m5",
        number: 5,
        slug: "static-force-duality-and-mobile-bases",
        title: "Static Force Duality and Mobile Bases",
        summary:
          "Flip the Jacobian (transpose) to figure out how much motor twist holds up a heavy weight at the hand, then compare holonomic vs. nonholonomic wheeled robots — omni-directional rollers that slide sideways vs. car-like wheels that have to parallel park.",
        keyConcepts: [
          "Holding heavy loads with Jacobian transpose",
          "Omni-directional vs. car-like wheel rules",
          "Two-wheel, car-steered & omniwheel bases",
        ],
        linkedSandboxId: "mobile-base-arena",
        companionNotebook: {
          pyPath: "notebooks/course-2/05_static_force_duality_mobile_bases.py",
          ipynbPath: "notebooks/colab/course-2/05_static_force_duality_mobile_bases.ipynb",
          title: "05 · Static Force Duality & Wheeled Base Kinematics",
          summary:
            "Use the transposed Jacobian to calculate joint holding forces, then simulate two-wheel, car-steered, and omni-directional bases navigating tight turns.",
          exercises: [
            "Find the push direction on the hand that lines up with the forearm and needs zero elbow effort",
            "Script wheel speeds to parallel-park a two-wheel differential-drive robot into a tight bay",
          ],
        },
      },
    ],
    sandboxes: [
      {
        id: "urdf-capsule-editor",
        title: "URDF & Collision Capsule Inspector",
        shortTitle: "URDF & Capsule Editor",
        courseSlug: "robot-modeling-velocities-physical-structure",
        courseNumber: 2,
        moduleNumber: 1,
        description:
          "Edit an XML robot skeleton snippet live and fade between detailed 3D display meshes and simple pill/box physics hitboxes.",
        runtime: "threejs",
        implemented: true,
        controls: [
          "Live XML/URDF snippet editor",
          "Visual mesh vs. collision capsule opacity slider",
          "Branched quadruped / arm preset switcher",
        ],
        outputs: [
          "3D articulated robot preview",
          "Collision primitive count & bounding stats",
        ],
      },
      {
        id: "manipulability-ellipsoid",
        title: "Manipulability Ellipsoid & Force Vector Visualizer",
        shortTitle: "Manipulability Ellipsoid",
        courseSlug: "robot-modeling-velocities-physical-structure",
        courseNumber: 2,
        moduleNumber: 4,
        description:
          "Stretch a 2-link arm toward full extension to watch its directional speed bubble flatten out while required motor speeds shoot up.",
        runtime: "marimo",
        implemented: true,
        notebookPath: "notebooks/course-2/04_differential_kinematics_jacobians.py",
        controls: [
          "Joint angles q₁, q₂",
          "Desired tip velocity / external force vector",
          "Damping factor λ",
        ],
        outputs: [
          "Live Jacobian matrix & singular values",
          "Velocity & force manipulability ellipses",
          "Joint torque bar chart (τ = JᵀF)",
        ],
      },
      {
        id: "mobile-base-arena",
        title: "Wheeled Mobile Base Arena",
        shortTitle: "Mobile Base Arena",
        courseSlug: "robot-modeling-velocities-physical-structure",
        courseNumber: 2,
        moduleNumber: 5,
        description:
          "Drive two-wheel, car-steering, and omni-directional robots into a tight parking spot to feel the difference between car-like and sideways-sliding wheel rules.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Base type (Diff-Drive / Ackermann / Omniwheel)",
          "Wheel velocity & steering inputs",
          "Instantaneous Center of Curvature (ICC) overlay",
        ],
        outputs: [
          "Wheel trace & chassis path",
          "Allowed instantaneous velocity cone",
        ],
      },
    ],
  },
  {
    id: "course-3",
    number: 3,
    slug: "motion-planning-navigation",
    title: "Motion Planning & Navigation",
    shortTitle: "Motion Planning",
    coreFocus:
      "Learn how software routes a robot safely around obstacles — using the same graph-search mindset you already know from coding — and smooths sharp waypoints into gentle, timed motions.",
    whyItMatters:
      "Search and sampling planners power warehouse mobile robots and factory arms every day, and modern AI teams use them to automatically generate millions of collision-free training demonstrations in simulation.",
    accentHex: "#d97706",
    accentLabel: "Search & Trajectories",
    estimatedHours: "3–4 hrs",
    modules: [
      {
        id: "c3-m1",
        number: 1,
        slug: "configuration-space-intuition",
        title: "Configuration Space (C-Space) Intuition",
        summary:
          "Turn a bulky multi-joint arm into a single dot moving on a 2D map of joint angles — called Configuration Space (C-Space) — so dodging obstacles becomes simple pathfinding on a grid.",
        keyConcepts: [
          "Physical space vs. joint-angle map (C-Space)",
          "Padding obstacles by robot radius",
          "Pathfinding directly in joint angles",
        ],
        linkedSandboxId: "workspace-cspace-mapper",
        companionNotebook: {
          pyPath: "notebooks/course-3/01_configuration_space_intuition.py",
          ipynbPath: "notebooks/colab/course-3/01_configuration_space_intuition.ipynb",
          title: "01 · Workspace to C-Space Obstacle Mapping Lab",
          summary:
            "Sweep a 2-link arm across a grid of (θ₁, θ₂) angles in Python, mark which angle pairs hit obstacles, and run Breadth-First Search (BFS) to route around them.",
          exercises: [
            "Drop a second circular pillar into the room and watch how the forbidden C-Space blobs change",
            "Find the shortest collision-free sequence of joint angles from start to goal",
          ],
        },
      },
      {
        id: "c3-m2",
        number: 2,
        slug: "grid-search-and-graph-planning",
        title: "Grid Search and Graph Planning",
        summary:
          "Apply classic graph algorithms — Breadth-First Search (BFS), Dijkstra, and A* — to 2D floorplan grids with extra safety-cost buffers near walls.",
        keyConcepts: [
          "Floorplan grids & wall safety buffers",
          "BFS, Dijkstra & A* distance hints",
          "Keeping A* shortcuts honest (admissibility)",
        ],
        linkedSandboxId: "astar-vs-rrt",
        companionNotebook: {
          pyPath: "notebooks/course-3/02_grid_search_astar.py",
          ipynbPath: "notebooks/colab/course-3/02_grid_search_astar.ipynb",
          title: "02 · Grid Search, Dijkstra & A* Heuristics Lab",
          summary:
            "Write BFS, Dijkstra, and A* on a 2D floorplan grid in Python and count how many fewer cells A* visits thanks to its straight-line distance hint.",
          exercises: [
            "Exaggerate the A* distance weight and see how it trades path shortness for search speed",
            "Add a gentle penalty buffer around walls so the planned path stays centered in hallways",
          ],
        },
      },
      {
        id: "c3-m3",
        number: 3,
        slug: "sampling-based-planners",
        title: "Sampling-Based Planners for High Dimensions",
        summary:
          "See why a 6-joint arm has too many angle combinations for a grid (100⁶ = 1 trillion cells!), and solve high-DOF planning by growing random search trees (PRM, RRT, and path-tidying RRT*).",
        keyConcepts: [
          "Why grids blow up in 6+ dimensions",
          "Random roadmap graphs (PRM)",
          "Growing & tidying random trees (RRT & RRT*)",
        ],
        linkedSandboxId: "astar-vs-rrt",
        companionNotebook: {
          pyPath: "notebooks/course-3/03_sampling_based_planners_rrt.py",
          ipynbPath: "notebooks/colab/course-3/03_sampling_based_planners_rrt.ipynb",
          title: "03 · Sampling-Based Planners: PRM, RRT & RRT*",
          summary:
            "Code an RRT random tree and an RRT* rewiring tree in Python to thread paths through narrow gaps, then add a shortcut pass to clean up zigzags.",
          exercises: [
            "Tune how often random samples aim straight at the goal when threading a narrow doorway",
            "Write a post-processing loop that replaces jagged RRT corners with straight shortcuts",
          ],
        },
      },
      {
        id: "c3-m4",
        number: 4,
        slug: "local-reactive-obstacle-avoidance",
        title: "Local Reactive Obstacle Avoidance",
        summary:
          "Dodge moving people and unexpected clutter on the fly using virtual magnet-like attraction/repulsion (potential fields) and short forward speed previews (Dynamic Window Approach).",
        keyConcepts: [
          "Goal pull vs. obstacle push forces",
          "Getting stuck in U-shaped cul-de-sacs",
          "Short-horizon speed previews (DWA)",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-3/04_local_reactive_obstacle_avoidance.py",
          ipynbPath: "notebooks/colab/course-3/04_local_reactive_obstacle_avoidance.ipynb",
          title: "04 · Potential Fields & Dynamic Window Approach",
          summary:
            "Watch a simple push-pull controller get trapped inside a U-shaped barrier, then escape cleanly by scoring short 1-second speed rollouts.",
          exercises: [
            "Build a U-shaped obstacle that balances goal pull and wall push so the robot stalls",
            "Adjust heading vs. wall-clearance weights in DWA to steer smoothly around the trap",
          ],
        },
      },
      {
        id: "c3-m5",
        number: 5,
        slug: "trajectory-smoothing-time-parameterization",
        title: "Trajectory Smoothing and Time Parameterization",
        summary:
          "Turn sharp connect-the-dots waypoints into smooth polynomial curves with gentle speed ramp-ups and ramp-downs so real motors don't shudder or slam.",
        keyConcepts: [
          "Smooth polynomial curves (splines)",
          "Gentle speed ramp-up & ramp-down profiles",
          "Speed, acceleration & jerk (jolt) limits",
        ],
        linkedSandboxId: "velocity-profile-tuner",
        companionNotebook: {
          pyPath: "notebooks/course-3/05_trajectory_smoothing_time_parameterization.py",
          ipynbPath: "notebooks/colab/course-3/05_trajectory_smoothing_time_parameterization.ipynb",
          title: "05 · Trajectory Smoothing & Time Parameterization",
          summary:
            "Fit smooth curves through waypoints in Python and plot position, speed, acceleration, and jerk (rate of change of acceleration) side by side.",
          exercises: [
            "Handle short moves where the robot must start braking before it ever hits top cruise speed",
            "Join two curve segments through a middle waypoint without pausing speed to zero",
          ],
        },
      },
    ],
    sandboxes: [
      {
        id: "workspace-cspace-mapper",
        title: "Synchronized Workspace & C-Space Obstacle Mapper",
        shortTitle: "Workspace → C-Space",
        courseSlug: "motion-planning-navigation",
        courseNumber: 3,
        moduleNumber: 1,
        description:
          "Drag circular obstacles around a 2-link arm on the left and watch the forbidden joint-angle blobs reshape live on the (θ₁, θ₂) map on the right.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Add & drag workspace obstacles",
          "Click directly in C-space to move the arm",
          "Toggle C-space shortest path",
        ],
        outputs: [
          "Split-screen Workspace & C-Space torus",
          "Real-time collision highlight",
        ],
      },
      {
        id: "astar-vs-rrt",
        title: "BFS, Dijkstra, A*, and RRT Pathfinding Visualizer",
        shortTitle: "A* vs. RRT Visualizer",
        courseSlug: "motion-planning-navigation",
        courseNumber: 3,
        moduleNumber: 2,
        description:
          "Paint walls and hallways on a grid, then race BFS, Dijkstra, A*, and random-tree RRT side by side to see how each explores space.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Paint/erase obstacle grid",
          "Algorithm selector (BFS / Dijkstra / A* / RRT)",
          "Step-size & heuristic weight sliders",
        ],
        outputs: [
          "Animated exploration tree / frontier",
          "Nodes expanded & path length metrics",
        ],
      },
      {
        id: "velocity-profile-tuner",
        title: "Trajectory Spline & Velocity Profile Tuner",
        shortTitle: "Velocity Profile Tuner",
        courseSlug: "motion-planning-navigation",
        courseNumber: 3,
        moduleNumber: 5,
        description:
          "Adjust speed, acceleration, and jolt (jerk) limits on raw waypoints and watch smooth timing curves update live in an interactive Python notebook.",
        runtime: "marimo",
        implemented: true,
        notebookPath: "notebooks/course-3/05_trajectory_smoothing_time_parameterization.py",
        controls: [
          "Waypoint coordinates",
          "Max velocity, acceleration & jerk limits",
          "Trapezoidal vs. minimum-jerk spline toggle",
        ],
        outputs: [
          "Synchronized pos / vel / acc / jerk plots",
          "Total execution time & limit-violation flags",
        ],
      },
    ],
  },
  {
    id: "course-4",
    number: 4,
    slug: "feedback-control-robot-dynamics",
    title: "Feedback Control & Robot Dynamics",
    shortTitle: "Control & Dynamics",
    coreFocus:
      "Connect clean geometric targets to real physical mass, gravity, and motor forces — building fast feedback loops that keep an arm steady and gentle even when bumped or carrying heavy objects.",
    whyItMatters:
      "Even the smartest AI robot models rarely send raw electrical currents straight to motors; instead, they pass target poses at 20–50 Hz down into a fast 1,000 Hz spring-and-damper feedback loop that handles gravity, bumps, and safe physical contact.",
    accentHex: "#dc2626",
    accentLabel: "Forces & Control",
    estimatedHours: "4–5 hrs",
    modules: [
      {
        id: "c4-m1",
        number: 1,
        slug: "open-loop-vs-closed-loop-feedback",
        title: "Open-Loop vs. Closed-Loop Feedback",
        summary:
          "See why sending a fixed, blind motor push (open-loop) droops as soon as gravity or payload weight changes, and how measuring error in a live feedback loop (closed-loop) keeps the arm on target.",
        keyConcepts: [
          "Blind commands vs. live sensor feedback",
          "Tracking error (target minus actual)",
          "Shrugging off unexpected bumps & weights",
        ],
        linkedSandboxId: "gravity-pid-tuner",
        companionNotebook: {
          pyPath: "notebooks/course-4/01_open_loop_vs_closed_loop.py",
          ipynbPath: "notebooks/colab/course-4/01_open_loop_vs_closed_loop.ipynb",
          title: "01 · Open-Loop vs. Closed-Loop Feedback Lab",
          summary:
            "Simulate a single-joint arm fighting gravity in Python and compare a blind motor command against a live error-correcting feedback loop.",
          exercises: [
            "Double the weight in the gripper and compare how far blind control sags vs. feedback control",
            "Give the arm an unexpected downward shove at t = 1.5 s and plot how feedback recovers",
          ],
        },
      },
      {
        id: "c4-m2",
        number: 2,
        slug: "pid-control-intuition-and-tuning",
        title: "PID Control Intuition and Practical Tuning",
        summary:
          "Build physical intuition for the workhorse PID controller: a virtual spring pulling toward the target (P), a virtual shock absorber stopping bounce (D), and a memory term fixing stubborn droop (I) — plus what goes wrong when motors max out.",
        keyConcepts: [
          "Virtual spring (P) & shock absorber (D)",
          "Fixing stubborn gravity droop (I) & windup",
          "Balancing snap, bounce & noisy sensors",
        ],
        linkedSandboxId: "gravity-pid-tuner",
        companionNotebook: {
          pyPath: "notebooks/course-4/02_pid_control_tuning.py",
          ipynbPath: "notebooks/colab/course-4/02_pid_control_tuning.ipynb",
          title: "02 · Gravity-Loaded PID Tuning & Windup Lab",
          summary:
            "Tune spring (Kp), memory (Ki), and damping (Kd) gains on a gravity-loaded arm in Python, trigger motor-limit windup, and fix it with a one-line clamp.",
          exercises: [
            "Cap maximum motor force to trigger integral overshoot, then add an anti-windup clamp",
            "Inject realistic angle-sensor jitter and see why cranking Kd too high makes motors buzz",
          ],
        },
      },
      {
        id: "c4-m3",
        number: 3,
        slug: "mass-center-of-mass-inertia-tensors",
        title: "Mass, Center of Mass, and Inertia Tensors",
        summary:
          "Understand why *where* weight sits along an arm matters dramatically (rotational inertia grows with distance squared!), and why real robot designers mount heavy motors back at the shoulder with belts or cables instead of out at the wrist.",
        keyConcepts: [
          "Balance point (center of mass) & leverage",
          "Why distance-squared makes wrists feel heavy",
          "Keeping heavy motors near the shoulder",
        ],
        linkedSandboxId: "inertia-arm-swing-lab",
        companionNotebook: {
          pyPath: "notebooks/course-4/03_mass_com_inertia_tensors.py",
          ipynbPath: "notebooks/colab/course-4/03_mass_com_inertia_tensors.ipynb",
          title: "03 · Mass Distribution, CoM & Rotational Inertia",
          summary:
            "Calculate an arm's balance point and rotational inertia in Python as you slide motor weight from the wrist back toward the shoulder.",
          exercises: [
            "Compare peak shoulder motor effort for wrist-mounted motors vs. belt-driven shoulder motors",
            "Compute the 3D rotational inertia matrix for a rectangular arm link holding a tool",
          ],
        },
      },
      {
        id: "c4-m4",
        number: 4,
        slug: "rigid-body-equations-of-motion",
        title: "Rigid-Body Equations of Motion",
        summary:
          "Read the famous robot dynamics equation without fear by breaking it into a plain three-part motor torque budget: effort to accelerate limb inertia, effort to counter fast-spin side forces, and effort to hold up against gravity.",
        keyConcepts: [
          "Torque budget: inertia + spin + gravity",
          "Pose-dependent inertia (tucked vs. stretched)",
          "Fast-spin coupling forces (centrifugal & Coriolis)",
        ],
        linkedSandboxId: "inertia-arm-swing-lab",
        companionNotebook: {
          pyPath: "notebooks/course-4/04_rigid_body_equations_of_motion.py",
          ipynbPath: "notebooks/colab/course-4/04_rigid_body_equations_of_motion.ipynb",
          title: "04 · Manipulator Dynamics: M(q), C(q,q̇) & g(q)",
          summary:
            "Evaluate the inertia, spin, and gravity pieces of a 2-link arm in Python — just like a figure skater spinning faster when pulling their arms in.",
          exercises: [
            "Plot how much lighter the arm feels to spin at the shoulder when the elbow tucks in",
            "Simulate an unpowered frictionless swing and check that kinetic + potential energy stays constant",
          ],
        },
      },
      {
        id: "c4-m5",
        number: 5,
        slug: "feedforward-and-compliant-control",
        title: "Feedforward and Compliant Control",
        summary:
          "Pre-compute gravity support so feedback doesn't have to fight sag alone, and make a robot hand behave like a gentle 3D spring-and-cushion (impedance control) so it can wipe a table or bump into a person safely.",
        keyConcepts: [
          "Pre-computing gravity support (feedforward)",
          "Canceling known arm physics in code",
          "Gentle spring-cushion touch (impedance control)",
        ],
        linkedSandboxId: "impedance-control-tester",
        companionNotebook: {
          pyPath: "notebooks/course-4/05_feedforward_impedance_control.py",
          ipynbPath: "notebooks/colab/course-4/05_feedforward_impedance_control.ipynb",
          title: "05 · Gravity Compensation & Impedance Control",
          summary:
            "Combine pre-computed gravity support with a virtual 2D spring-and-damper at the gripper so the arm presses gently against a wall without slamming.",
          exercises: [
            "Measure steady wall-pushing force as you dial virtual spring stiffness K up and down",
            "Tune virtual damping B so the hand settles smoothly onto a tabletop without bouncing",
          ],
        },
      },
    ],
    sandboxes: [
      {
        id: "gravity-pid-tuner",
        title: "Gravity-Loaded Single-Joint Arm PID Tuner",
        shortTitle: "Gravity-Loaded PID Tuner",
        courseSlug: "feedback-control-robot-dynamics",
        courseNumber: 4,
        moduleNumber: 2,
        description:
          "Dial spring (Kp), memory (Ki), and shock-absorber (Kd) sliders on an arm fighting gravity, and poke it mid-flight to see how fast it recovers.",
        runtime: "marimo",
        implemented: true,
        notebookPath: "notebooks/course-4/02_pid_control_tuning.py",
        controls: [
          "Kp, Ki, Kd gain sliders",
          "Gravity compensation toggle",
          "Inject disturbance poke button",
          "Encoder noise & torque saturation",
        ],
        outputs: [
          "Live arm response & step-response plot",
          "Torque breakdown (P / I / D / Gravity)",
        ],
      },
      {
        id: "inertia-arm-swing-lab",
        title: "Mass & Rotational Inertia Slider Lab",
        shortTitle: "Inertia Arm Swing Lab",
        courseSlug: "feedback-control-robot-dynamics",
        courseNumber: 4,
        moduleNumber: 3,
        description:
          "Slide a heavy motor weight from the wrist back toward the shoulder in 3D physics to feel how dramatically rotational inertia and required motor force drop.",
        runtime: "mujoco-wasm",
        implemented: true,
        controls: [
          "Motor mass position along link",
          "Payload mass at gripper",
          "Target swing acceleration",
        ],
        outputs: [
          "Moment of inertia readout",
          "Peak & RMS shoulder torque curves",
        ],
      },
      {
        id: "impedance-control-tester",
        title: "Interactive Impedance Control Sandbox",
        shortTitle: "Impedance Control Tester",
        courseSlug: "feedback-control-robot-dynamics",
        courseNumber: 4,
        moduleNumber: 5,
        description:
          "Press a robot arm into virtual walls in MuJoCo physics and compare rigid position tracking against a soft, cushiony virtual spring-damper.",
        runtime: "mujoco-wasm",
        implemented: true,
        controls: [
          "Cartesian stiffness K & damping B",
          "Drag virtual wall / apply hand push",
          "Position vs. Impedance mode switch",
        ],
        outputs: [
          "Contact force vector & stability meter",
          "Compliant equilibrium deflection",
        ],
      },
    ],
  },
  {
    id: "course-5",
    number: 5,
    slug: "sensors-state-estimation-slam",
    title: "Sensors, State Estimation & Localization (SLAM)",
    shortTitle: "Estimation & SLAM",
    coreFocus:
      "Learn how software blends noisy, drifting sensor readings into a trustworthy live estimate of where the robot is — even inside an unfamiliar building.",
    whyItMatters:
      "In the real world, wheels slip on carpet, motion sensors drift within seconds, and cameras miss frames; probabilistic filtering and SLAM (mapping an unknown room while tracking where you are inside it) turn messy hardware numbers into reliable state.",
    accentHex: "#7c3aed",
    accentLabel: "Probability & SLAM",
    estimatedHours: "4 hrs",
    modules: [
      {
        id: "c5-m1",
        number: 1,
        slug: "robot-sensors-and-noise-reality",
        title: "Robot Sensors and Noise Reality",
        summary:
          "Compare proprioceptive vs. exteroceptive sensors (internal body sensors like wheel counters and motion chips vs. outward world sensors like laser scanners and depth cameras) and see why adding up wheel clicks alone quickly drifts off course.",
        keyConcepts: [
          "Internal body vs. outward world sensors",
          "Random jitter, steady bias & runaway drift",
          "Why blind step-counting (dead reckoning) drifts",
        ],
        linkedSandboxId: "dead-reckoning-drift",
        companionNotebook: {
          pyPath: "notebooks/course-5/01_robot_sensors_noise_drift.py",
          ipynbPath: "notebooks/colab/course-5/01_robot_sensors_noise_drift.ipynb",
          title: "01 · Wheel Odometry & IMU Dead-Reckoning Drift",
          summary:
            "Simulate tiny wheel-size mismatches and motion-sensor biases in Python to watch blind step-counting wander meters away from the robot's true path.",
          exercises: [
            "See how integrating a tiny 0.05 m/s² accelerometer offset twice makes position error snowball",
            "Simulate a single 10-degree wheel slip on a turn and watch the rest of the path tilt",
          ],
        },
      },
      {
        id: "c5-m2",
        number: 2,
        slug: "probabilistic-belief-and-bayes-filtering",
        title: "Probabilistic Belief and Bayes Filtering",
        summary:
          "Track a robot's location as a probability bar chart instead of one overconfident guess — alternating a Predict step (moving blurs your certainty) with an Update step (spotting a landmark sharpens it).",
        keyConcepts: [
          "Tracking location as a probability spread",
          "Predict step: moving blurs certainty",
          "Update step: landmarks sharpen certainty",
        ],
        linkedSandboxId: "ekf-sensor-fusion",
        companionNotebook: {
          pyPath: "notebooks/course-5/02_probabilistic_belief_bayes_filter.py",
          ipynbPath: "notebooks/colab/course-5/02_probabilistic_belief_bayes_filter.ipynb",
          title: "02 · Discrete 1D & 2D Bayes Filter Belief Lab",
          summary:
            "Code a 20-line hallway probability filter in NumPy where driving forward blurs your location bars and passing doorways sharpens them back into focus.",
          exercises: [
            "Drive 10 steps with your eyes closed (Predict only) and watch the probability bars flatten out",
            "Count how many doorway sightings break the tie between two look-alike hallway sections",
          ],
        },
      },
      {
        id: "c5-m3",
        number: 3,
        slug: "kalman-and-extended-kalman-filters",
        title: "Kalman and Extended Kalman Filters (EKF)",
        summary:
          "Blend drifting wheel estimates with noisy landmark sightings using bell-curve math, watching the robot's 2σ covariance ellipse (its 95% uncertainty bubble) puff out while driving blind and snap tight whenever a beacon comes into view.",
        keyConcepts: [
          "95% uncertainty bubbles (2σ ellipses)",
          "Weighing sensor trust with Kalman gain",
          "Handling curved turns with the Extended KF",
        ],
        linkedSandboxId: "ekf-sensor-fusion",
        companionNotebook: {
          pyPath: "notebooks/course-5/03_kalman_and_ekf_fusion.py",
          ipynbPath: "notebooks/colab/course-5/03_kalman_and_ekf_fusion.ipynb",
          title: "03 · Extended Kalman Filter (EKF) Sensor Fusion Lab",
          summary:
            "Implement the Extended Kalman Filter Predict/Update loop in Python and draw the 95% uncertainty bubble (2σ covariance ellipse) along a curved robot path.",
          exercises: [
            "Turn off landmark beacons for 10 steps to watch the 95% uncertainty bubble swell, then snap tight",
            "Check your derivative matrices against simple finite-difference nudges in NumPy",
          ],
        },
      },
      {
        id: "c5-m4",
        number: 4,
        slug: "particle-filters-and-global-localization",
        title: "Particle Filters and Global Localization",
        summary:
          "Scatter hundreds of simulated 'guess dots' (particles) across a floorplan so a robot woken up in an unknown room can keep multiple hypotheses alive until turns and doorways reveal which hallway is real.",
        keyConcepts: [
          "Cloud of weighted guess dots (particles)",
          "Survival-of-the-fittest particle resampling",
          "Waking up anywhere (kidnapped robot problem)",
        ],
        linkedSandboxId: "particle-filter-maze",
        companionNotebook: {
          pyPath: "notebooks/course-5/04_particle_filters_localization.py",
          ipynbPath: "notebooks/colab/course-5/04_particle_filters_localization.ipynb",
          title: "04 · Particle Filter & Kidnapped Robot Lab",
          summary:
            "Build a particle filter in Python that scores hundreds of candidate poses against laser range scans and recovers even if you teleport the robot mid-run.",
          exercises: [
            "Teleport the robot without adding fresh random scout particles and see how an overconfident cloud gets stuck",
            "Compare how reliably 30 vs. 200 particles lock onto the true room",
          ],
        },
      },
      {
        id: "c5-m5",
        number: 5,
        slug: "simultaneous-localization-and-mapping",
        title: "Simultaneous Localization and Mapping (SLAM)",
        summary:
          "Unpack SLAM — mapping an unknown room while tracking where you are inside it — and see how recognizing a corner you visited five minutes ago ('loop closure') pulls a whole drifted map back into alignment like a network of springs.",
        keyConcepts: [
          "Mapping & tracking yourself at the same time",
          "Recognizing familiar places (loop closure)",
          "Spring-network map cleanup (pose graphs)",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-5/05_slam_pose_graph_loop_closure.py",
          ipynbPath: "notebooks/colab/course-5/05_slam_pose_graph_loop_closure.ipynb",
          title: "05 · Pose Graph SLAM & Loop Closure Relaxation",
          summary:
            "Record a drifting square hallway tour as a graph of poses in Python, add one loop-closure link back to the start, and watch optimization snap the whole map straight.",
          exercises: [
            "Wire up one mistaken loop-closure match between two look-alike corners and see how it warps the map",
            "Plot how recognizing the start corner shrinks position error all the way back through the middle of the tour",
          ],
        },
      },
    ],
    sandboxes: [
      {
        id: "dead-reckoning-drift",
        title: "Odometry & IMU Dead Reckoning Drift Simulator",
        shortTitle: "Dead Reckoning Drift Demo",
        courseSlug: "sensors-state-estimation-slam",
        courseNumber: 5,
        moduleNumber: 1,
        description:
          "Add tiny wheel-slip and motion-chip biases to see how fast blind step-counting wanders away from the robot's real path.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Wheel slip & radius error sliders",
          "IMU gyro bias & noise floor",
          "Loop path replay speed",
        ],
        outputs: [
          "Ground-truth vs. dead-reckoned path",
          "Cumulative position & heading error graph",
        ],
      },
      {
        id: "ekf-sensor-fusion",
        title: "2D Extended Kalman Filter Uncertainty Ellipse Visualizer",
        shortTitle: "EKF Sensor Fusion Lab",
        courseSlug: "sensors-state-estimation-slam",
        courseNumber: 5,
        moduleNumber: 3,
        description:
          "Watch the robot's 95% uncertainty bubble (2σ covariance ellipse) grow while driving on wheel counts alone and snap tight whenever it spots a landmark beacon.",
        runtime: "marimo",
        implemented: true,
        notebookPath: "notebooks/course-5/03_kalman_and_ekf_fusion.py",
        controls: [
          "Process noise Q & measurement noise R",
          "Landmark range & dropout rate",
          "Step-by-step Predict / Update buttons",
        ],
        outputs: [
          "2D covariance ellipse trace",
          "Live Kalman gain matrix & innovation residual",
        ],
      },
      {
        id: "particle-filter-maze",
        title: "Particle Filter Kidnapped Robot Floorplan Demo",
        shortTitle: "Particle Filter Maze",
        courseSlug: "sensors-state-estimation-slam",
        courseNumber: 5,
        moduleNumber: 4,
        description:
          "Drop a robot into a look-alike floorplan with simulated laser scans and watch hundreds of guess dots converge onto its true hallway.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Particle count N",
          "Kidnap robot to random room button",
          "Simulated LiDAR beam count & noise",
        ],
        outputs: [
          "Weighted particle cloud over floorplan",
          "Effective sample size & convergence time",
        ],
      },
    ],
  },
  {
    id: "course-6",
    number: 6,
    slug: "modern-robot-learning-embodied-ai",
    title: "Modern Robot Learning & Embodied AI",
    shortTitle: "Robot Learning & AI",
    coreFocus:
      "Connect everything from Courses 1–5 to modern AI robotics: learning from human demonstrations, trial-and-error reinforcement learning in fast parallel simulators, and Vision-Language-Action (VLA) models.",
    whyItMatters:
      "Today's best robot systems aren't pure neural networks or pure 1990s math — they pair AI models that understand messy cameras and language with the exact coordinate frames, safety limits, and fast spring-damper controllers you built in Courses 1–5.",
    accentHex: "#0891b2",
    accentLabel: "Policies & VLA",
    estimatedHours: "4–5 hrs",
    modules: [
      {
        id: "c6-m1",
        number: 1,
        slug: "modular-pipelines-vs-end-to-end-learning",
        title: "Modular Pipelines vs. End-to-End Learning",
        summary:
          "Compare classic step-by-step Sense–Plan–Act code against end-to-end neural policies, and see why real-world robots almost always combine a 20–50 Hz AI brain with a fast 500–1,000 Hz classical safety and control loop underneath.",
        keyConcepts: [
          "Classic Sense–Plan–Act vs. neural policies",
          "Two-speed stacks: 30 Hz AI + 1,000 Hz controller",
          "Wrapping learned models in hard safety limits",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-6/01_modular_vs_end_to_end_learning.py",
          ipynbPath: "notebooks/colab/course-6/01_modular_vs_end_to_end_learning.ipynb",
          title: "01 · Modular Pipelines vs. Hybrid Hierarchical Policies",
          summary:
            "Simulate a noisy 10–30 Hz neural policy sending targets into a crisp 500 Hz spring-damper loop with workspace safety clamps.",
          exercises: [
            "Add a workspace boundary clamp that catches wild AI target predictions before they hit the table",
            "Compare arm smoothness when a 10 Hz policy drives motors directly vs. through a 500 Hz inner controller",
          ],
        },
      },
      {
        id: "c6-m2",
        number: 2,
        slug: "physics-simulation-for-robot-learning",
        title: "Physics Simulation for Robot Learning",
        summary:
          "Step thousands of simulated robots in parallel on a GPU/CPU array, pick clean state inputs (observations), and see how choosing joint angles vs. wrist-relative nudges (deltas) makes or breaks AI generalization.",
        keyConcepts: [
          "Stepping 1,000+ simulated robots in parallel",
          "Choosing clean state inputs (observations)",
          "Action spaces: joint angles vs. hand nudges",
        ],
        linkedSandboxId: "action-space-arena",
        companionNotebook: {
          pyPath: "notebooks/course-6/02_physics_sim_action_spaces.py",
          ipynbPath: "notebooks/colab/course-6/02_physics_sim_action_spaces.ipynb",
          title: "02 · Vectorized Rollouts & Action Space Selection",
          summary:
            "Run hundreds of parallel arm environments at once in vectorized NumPy and test how Joint, Base-Delta, and Wrist-Delta action spaces handle a shifted table.",
          exercises: [
            "Time a batched NumPy step across 512 robots vs. a plain Python for-loop",
            "Slide the table 25 cm sideways and compare success rates for base-frame vs. wrist-camera nudges",
          ],
        },
      },
      {
        id: "c6-m3",
        number: 3,
        slug: "imitation-learning-and-behavior-cloning",
        title: "Imitation Learning and Behavior Cloning",
        summary:
          "Train a policy by imitating human teleoperation demos, diagnose covariate shift (drifting into unfamiliar states where tiny errors snowball), and fix shaky or indecisive motions with action chunking and diffusion policies.",
        keyConcepts: [
          "Human demos & drifting into unfamiliar states",
          "Predicting smooth multi-step action chunks",
          "Handling 'go left OR right' with diffusion",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-6/03_imitation_learning_behavior_cloning.py",
          ipynbPath: "notebooks/colab/course-6/03_imitation_learning_behavior_cloning.ipynb",
          title: "03 · Behavior Cloning, Covariate Shift & Action Chunking",
          summary:
            "Watch naive single-step imitation drift off track or drive straight into an obstacle by averaging 'go left' and 'go right' demos, then fix it with multi-step action chunks.",
          exercises: [
            "Show why standard mean-squared-error training averages left and right paths straight into a post",
            "Compare 1-step predictions vs. 8-step action chunks when sensor readings have slight jitter",
          ],
        },
      },
      {
        id: "c6-m4",
        number: 4,
        slug: "reinforcement-learning-locomotion-manipulation",
        title: "Reinforcement Learning for Locomotion and Manipulation",
        summary:
          "Design score functions (rewards) that guide behavior without sneaky shortcuts, penalize jerky motor commands, and train policies via PPO — trial-and-error reinforcement learning across thousands of simulated robots.",
        keyConcepts: [
          "Step-by-step hints vs. goal-only rewards",
          "Penalizing jerky commands & reward loopholes",
          "Trial-and-error RL (PPO) & easy-to-hard stages",
        ],
        linkedSandboxId: "reward-shaping-lab",
        companionNotebook: {
          pyPath: "notebooks/course-6/04_reinforcement_learning_reward_shaping.py",
          ipynbPath: "notebooks/colab/course-6/04_reinforcement_learning_reward_shaping.ipynb",
          title: "04 · Reward Shaping & Smoothness Penalties Lab",
          summary:
            "Explore 2D reward landscapes in Python to see how tweaking distance hints, goal bonuses, and energy penalties either guides smooth reaching or triggers funny reward loopholes.",
          exercises: [
            "Crank the energy-saving penalty until the robot decides doing nothing scores higher than reaching the goal",
            "Add a smoothness penalty on frame-to-frame command jumps to stop motor chatter",
          ],
        },
      },
      {
        id: "c6-m5",
        number: 5,
        slug: "sim-to-real-transfer-and-vla-systems",
        title: "Sim-to-Real Transfer and Vision-Language-Action (VLA) Systems",
        summary:
          "Bridge the gap between clean simulators and messy real hardware by randomizing friction, weight, and delay during training, and see how VLA (Vision-Language-Action models) turn camera images and plain-English prompts into physical robot motions.",
        keyConcepts: [
          "Training across randomized friction, mass & lag",
          "Closing the simulator-to-real-world gap",
          "Vision-Language-Action (VLA) models",
        ],
        linkedSandboxId: "sim-to-real-mismatch",
        companionNotebook: {
          pyPath: "notebooks/course-6/05_sim_to_real_and_vla_systems.py",
          ipynbPath: "notebooks/colab/course-6/05_sim_to_real_and_vla_systems.ipynb",
          title: "05 · Domain Randomization & Sim-to-Real Robustness",
          summary:
            "Test a single-setting policy against a randomized policy when floor grip, payload weight, and motor delay shift unexpectedly, then wire up a simple VLA task router.",
          exercises: [
            "Add 40 ms of communication lag and watch an unrandomized controller overshoot and wobble",
            "Extend the language-to-skill router to chain a 'pick up the red mug and set it on the coaster' command",
          ],
        },
      },
    ],
    sandboxes: [
      {
        id: "action-space-arena",
        title: "Action Space Comparison Arena",
        shortTitle: "Action Space Arena",
        courseSlug: "modern-robot-learning-embodied-ai",
        courseNumber: 6,
        moduleNumber: 2,
        description:
          "Feed the same small AI nudges into Joint Space, Base Frame, and Wrist-Camera Frame to see how coordinate frame choice shapes smoothness and table-shift resilience.",
        runtime: "native-canvas",
        implemented: true,
        controls: [
          "Action space mode (Joint / Base Δ / Wrist Δ)",
          "Policy frequency (10Hz vs. 50Hz)",
          "Low-level PD tracking stiffness",
        ],
        outputs: [
          "Resulting end-effector path comparison",
          "Workspace generalization score",
        ],
      },
      {
        id: "reward-shaping-lab",
        title: "Locomotion & Reach Reward Shaping Sandbox",
        shortTitle: "Reward Shaping Lab",
        courseSlug: "modern-robot-learning-embodied-ai",
        courseNumber: 6,
        moduleNumber: 4,
        description:
          "Slide distance, smoothness, and energy-penalty weights in an interactive Python notebook to see when an RL agent learns cleanly vs. exploits a reward loophole.",
        runtime: "marimo",
        implemented: true,
        notebookPath: "notebooks/course-6/04_reinforcement_learning_reward_shaping.py",
        controls: [
          "Distance reward vs. sparse bonus weights",
          "Torque & action-jerk penalty sliders",
          "Discount factor γ",
        ],
        outputs: [
          "Reward landscape contour plot",
          "Simulated rollout behavior diagnostics",
        ],
      },
      {
        id: "sim-to-real-mismatch",
        title: "Sim-to-Real Domain Randomization & Friction Mismatch Explorer",
        shortTitle: "Sim-to-Real Mismatch",
        courseSlug: "modern-robot-learning-embodied-ai",
        courseNumber: 6,
        moduleNumber: 5,
        description:
          "Change floor slipperiness, payload weight, and motor lag on the fly in MuJoCo physics to compare a brittle policy against one trained with randomized physics.",
        runtime: "mujoco-wasm",
        implemented: true,
        controls: [
          "Test-time friction & mass multiplier",
          "Control latency (0ms – 60ms)",
          "Nominal vs. Domain-Randomized policy toggle",
        ],
        outputs: [
          "Success rate under perturbation",
          "Tracking error & slip diagnostics",
        ],
      },
    ],
  },
];

export function getCourseBySlug(slug: string): CourseSpec | undefined {
  return COURSES.find((c) => c.slug === slug);
}

export function getModuleBySlugs(courseSlug: string, moduleSlug: string) {
  const course = getCourseBySlug(courseSlug);
  if (!course) return undefined;
  const moduleIndex = course.modules.findIndex((m) => m.slug === moduleSlug);
  if (moduleIndex === -1) return undefined;
  return {
    course,
    module: course.modules[moduleIndex],
    prevModule: moduleIndex > 0 ? course.modules[moduleIndex - 1] : undefined,
    nextModule:
      moduleIndex < course.modules.length - 1
        ? course.modules[moduleIndex + 1]
        : undefined,
  };
}

export function getAllSandboxes(): SandboxSpec[] {
  return COURSES.flatMap((c) => c.sandboxes);
}

export function getSandboxById(id: string): SandboxSpec | undefined {
  return getAllSandboxes().find((s) => s.id === id);
}

export const TOTAL_MODULES = COURSES.reduce(
  (sum, c) => sum + c.modules.length,
  0
);
export const TOTAL_SANDBOXES = getAllSandboxes().length;
