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
      "Lightweight 60fps 2D geometry, frame transforms, and graph visualizers built directly in React + SVG/Canvas for zero-latency scrubbing.",
    techStack: "React + SVG / HTML5 Canvas",
    embedStrategy: "Direct client component island inside Next.js lesson pages",
  },
  marimo: {
    label: "marimo Notebook (WASM)",
    shortLabel: "marimo",
    description:
      "Reactive Python notebooks running client-side via Pyodide/WASM for numerical tuning, filtering, optimization, and reward shaping labs.",
    techStack: "marimo + NumPy / SciPy (HTML-WASM)",
    embedStrategy:
      "Sandboxed iframe / static WASM export mounted via SandboxHost",
  },
  threejs: {
    label: "3D Scene Inspector",
    shortLabel: "Three.js",
    description:
      "Interactive 3D coordinate frames, URDF/MJCF kinematic trees, collision capsules, and transform network inspectors.",
    techStack: "Three.js / React Three Fiber",
    embedStrategy: "Lazy-loaded WebGL island with shared frame state",
  },
  "mujoco-wasm": {
    label: "Physics Sim (MuJoCo WASM)",
    shortLabel: "MuJoCo WASM",
    description:
      "Real-time rigid-body contact dynamics, gravity-loaded arms, and sim-to-real mismatch experiments running in WebAssembly.",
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
      "Give newcomers a clear visual foundation for what kinematics actually is (the geometry of motion without forces), why a single global coordinate grid is never enough, how robots organize dozens of moving parts into a transform network, and how forward and inverse kinematics map between joint angles and 3D space.",
    whyItMatters:
      "Choosing and debugging coordinate frames is daily work in modern robotics, from calibrating wrist camera extrinsics and retargeting human teleoperation data to deciding whether a learned policy predicts joint angles or end-effector deltas.",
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
          "Separating motion geometry from forces and torques; rigid links, hinges (revolute joints), and sliders (prismatic joints); counting degrees of freedom on everyday objects and arms.",
        keyConcepts: [
          "Kinematics vs. dynamics",
          "Rigid links & joints (revolute, prismatic)",
          "Degrees of freedom (DOF)",
        ],
        linkedSandboxId: "dof-explorer",
        companionNotebook: {
          pyPath: "notebooks/course-1/01_what_is_kinematics_dof.py",
          ipynbPath: "notebooks/colab/course-1/01_what_is_kinematics_dof.ipynb",
          title: "01 · Joints, Linkages & Degrees of Freedom Lab",
          summary:
            "Build forward_chain() and sample_reachable_cloud() in Python/NumPy to experiment with revolute hinges, prismatic sliders, and joint locks.",
          exercises: [
            "Add a 3rd revolute link and compare the sampled reachable area",
            "Swap Joint 1 to a prismatic slider and measure its straight-line span",
          ],
        },
      },
      {
        id: "c1-m2",
        number: 2,
        slug: "coordinate-frames",
        title: "Coordinate Frames",
        summary:
          "Why cameras, grippers, and wheels each need their own local point of view; 2D offsets and heading angles; understanding 2×2 rotation matrices visually as geometric recipes rather than abstract number tables.",
        keyConcepts: [
          "Local vs. global coordinate frames",
          "2D translation & heading",
          "Visual 2×2 rotation matrices",
        ],
        linkedSandboxId: "coordinate-frames-lab",
        companionNotebook: {
          pyPath: "notebooks/course-1/02_coordinate_frames_rotations.py",
          ipynbPath: "notebooks/colab/course-1/02_coordinate_frames_rotations.ipynb",
          title: "02 · Coordinate Frames & 2×2 Rotation Matrix Lab",
          summary:
            "Write world_to_robot() and robot_to_world() transforms in NumPy and plot side-by-side Room Frame vs. Robot Local Frame views.",
          exercises: [
            "Verify R(θ).T @ R(θ) equals the 2×2 identity matrix",
            "Transform 5 local LiDAR obstacle points into room coordinates",
          ],
        },
      },
      {
        id: "c1-m3",
        number: 3,
        slug: "transform-networks-tf-trees",
        title: "Transform Networks (TF Trees)",
        summary:
          "Packing translation and rotation into homogeneous matrices; organizing parent and child frames into a directed tree; inverting and chaining transforms to map sensor detections into gripper coordinates; stepping into 3D orientations and why quaternions avoid gimbal lock.",
        keyConcepts: [
          "Homogeneous transform matrices",
          "Directed TF trees & inversions",
          "3D orientations & quaternions",
        ],
        linkedSandboxId: "tf-tree-inspector",
        companionNotebook: {
          pyPath: "notebooks/course-1/03_transform_networks_tf_trees.py",
          ipynbPath: "notebooks/colab/course-1/03_transform_networks_tf_trees.ipynb",
          title: "03 · Homogeneous Matrices & TF Tree Lookup Lab",
          summary:
            "Implement make_se2(), invert_se2(), and a working TFTree class that chains forward and inverted edges between any two frames.",
          exercises: [
            "Attach a new gripper_tip child frame to wrist and query mug in gripper_tip",
            "Verify lookup(A, B) @ lookup(B, A) equals identity",
          ],
        },
      },
      {
        id: "c1-m4",
        number: 4,
        slug: "forward-kinematics",
        title: "Forward Kinematics",
        summary:
          "Walking the transform tree from base to hand; comparing right-triangle geometry with chained transforms on 2-link and 3-link planar arms; sweeping joint limits to visualize the reachable workspace and full end-effector pose.",
        keyConcepts: [
          "Chaining joint transforms",
          "2-link & 3-link planar arms",
          "Reachable workspace & end-effector pose",
        ],
        linkedSandboxId: "pov-frame-switcher",
        companionNotebook: {
          pyPath: "notebooks/course-1/04_forward_kinematics.py",
          ipynbPath: "notebooks/colab/course-1/04_forward_kinematics.ipynb",
          title: "04 · Forward Kinematics: Triangles vs. Chained SE(2)",
          summary:
            "Compare closed-form right-triangle trig against chained 3×3 homogeneous transforms for 2-link and 3-link arms, and plot joint-limited workspaces.",
          exercises: [
            "Sweep joint limits [-90°, 90°] to plot the clipped reachable workspace",
            "Extend fk_chain_se2() to a 4-link planar arm",
          ],
        },
      },
      {
        id: "c1-m5",
        number: 5,
        slug: "inverse-kinematics",
        title: "Inverse Kinematics",
        summary:
          "Working backward from a desired hand pose to joint angles; why targets can be unreachable, ambiguous (elbow-up vs. elbow-down), or stuck at stretched-out singularities; triangle geometry vs. iterative solvers like Cyclic Coordinate Descent.",
        keyConcepts: [
          "Elbow-up vs. elbow-down ambiguity",
          "Workspace boundaries & singularities",
          "Geometric vs. iterative IK (CCD)",
        ],
        linkedSandboxId: "iterative-ik-playground",
        companionNotebook: {
          pyPath: "notebooks/course-1/05_inverse_kinematics.py",
          ipynbPath: "notebooks/colab/course-1/05_inverse_kinematics.ipynb",
          title: "05 · Inverse Kinematics: Geometric vs. Iterative CCD",
          summary:
            "Implement closed-form law-of-cosines IK alongside iterative Cyclic Coordinate Descent (CCD) and plot convergence error across iterations.",
          exercises: [
            "Test a target right on the singularity boundary r = L₁ + L₂",
            "Adapt solve_ik_ccd() to handle a 3-link planar arm",
          ],
        },
      },
      {
        id: "c1-m6",
        number: 6,
        slug: "end-to-end-pick-and-place-loop",
        title: "End-to-End Pick and Place Loop",
        summary:
          "Combining camera frame detection, transform tree lookup, inverse kinematics, and forward kinematics verification in a tabletop task, plus how modern neural policies rely on these exact frame choices.",
        keyConcepts: [
          "Camera-to-gripper transform chain",
          "IK planning & FK verification",
          "Frame choices in learned policies",
        ],
        linkedSandboxId: "pick-and-place-loop",
        companionNotebook: {
          pyPath: "notebooks/course-1/06_end_to_end_pick_and_place.py",
          ipynbPath: "notebooks/colab/course-1/06_end_to_end_pick_and_place.ipynb",
          title: "06 · End-to-End Tabletop Pick-and-Place Loop",
          summary:
            "Chain camera detection, TF tree lookup, IK solving, and FK verification in Python, and test what happens when the workbench shifts.",
          exercises: [
            "Add a pre-grasp lift waypoint above the block before placing",
            "Inject a 2 cm camera calibration offset and measure the grasp miss",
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
          "Toggle joint locks and switch between revolute hinges and prismatic sliders to see how each joint adds or constrains degrees of freedom.",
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
          "Move a mobile robot and target cone around a room, switch between Room and Robot POV, and watch the 2×2 rotation matrix columns track the robot's axes.",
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
          "Click any source and target frame in a directed transform tree to see forward edges, inverted parent links, and the chained SE(2) matrix update live.",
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
          "Scrub 2-link or 3-link joint angles, overlay right-triangle projections, sweep the reachable workspace, and recenter the grid around the world, base, or tool.",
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
          "Drag a target crosshair in the plane and compare closed-form triangle IK (elbow-up vs. elbow-down) against step-by-step Cyclic Coordinate Descent iterations.",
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
          "Step through a complete tabletop pick-and-place cycle from camera detection and TF lookup to IK solving and FK verification, and compare learned policy frame choices.",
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
      "Scale up from simple linkages to complete, multi-branched robots described in software, and move from static positions to instantaneous velocities, singularities, and static force mappings.",
    whyItMatters:
      "Every modern simulation workflow in MuJoCo, Isaac, or Drake depends on well-structured URDF or MJCF files, fast convex collision primitives, and Jacobian-based velocity controllers or safety wrappers.",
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
          "Moving from single serial arms to branched quadrupeds and humanoids; reading and authoring links, joints, origin offsets, and limits in URDF and MJCF.",
        keyConcepts: [
          "Branched kinematic trees",
          "URDF & MJCF XML structure",
          "Joint origins, axes, and limits",
        ],
        linkedSandboxId: "urdf-capsule-editor",
        companionNotebook: {
          pyPath: "notebooks/course-2/01_kinematic_trees_urdf.py",
          ipynbPath: "notebooks/colab/course-2/01_kinematic_trees_urdf.ipynb",
          title: "01 · Kinematic Trees & URDF Parsing Lab",
          summary:
            "Parse branched URDF XML descriptions in Python, inspect parent-child joint limits, and compute link poses across an articulated arm or quadruped leg.",
          exercises: [
            "Add a second quadruped leg branch to the URDF tree and verify its foot pose",
            "Enforce joint angle limits during forward kinematics traversal",
          ],
        },
      },
      {
        id: "c2-m2",
        number: 2,
        slug: "visual-meshes-vs-collision-primitives",
        title: "Visual Meshes vs. Collision Primitives",
        summary:
          "Why simulators separate detailed display geometry from simplified spheres, capsules, and boxes to run thousands of fast contact checks per second.",
        keyConcepts: [
          "Visual vs. collision geometry",
          "Convex primitives (capsules, spheres, boxes)",
          "Contact-check performance trade-offs",
        ],
        linkedSandboxId: "urdf-capsule-editor",
        companionNotebook: {
          pyPath: "notebooks/course-2/02_visual_vs_collision_primitives.py",
          ipynbPath: "notebooks/colab/course-2/02_visual_vs_collision_primitives.ipynb",
          title: "02 · Visual Meshes vs. Collision Capsules Lab",
          summary:
            "Implement exact point-to-capsule distance checks and benchmark primitive contact checks against dense polygon vertices.",
          exercises: [
            "Compute minimum clearance between two moving capsules in 2D",
            "Fit an enclosing capsule radius around a sampled link mesh",
          ],
        },
      },
      {
        id: "c2-m3",
        number: 3,
        slug: "standardized-arm-conventions",
        title: "Standardized Arm Conventions",
        summary:
          "Classic Denavit-Hartenberg parameters alongside modern Product of Exponentials and screw axes defined in the robot's home posture.",
        keyConcepts: [
          "Denavit-Hartenberg (DH) parameters",
          "Product of Exponentials (PoE)",
          "Screw axes in home configuration",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-2/03_standardized_arm_conventions.py",
          ipynbPath: "notebooks/colab/course-2/03_standardized_arm_conventions.ipynb",
          title: "03 · DH Parameters vs. Product of Exponentials",
          summary:
            "Build both a Denavit-Hartenberg FK solver and a 2D/3D screw-axis Product of Exponentials solver and assert they agree on tip pose.",
          exercises: [
            "Convert a 3-link arm from DH table entries into home-frame screw axes",
            "Verify Rodrigues' rotation formula on a tilted 3D joint axis",
          ],
        },
      },
      {
        id: "c2-m4",
        number: 4,
        slug: "differential-kinematics-and-jacobians",
        title: "Differential Kinematics and Jacobians",
        summary:
          "Relating joint speeds to end-effector linear and angular velocity; drawing manipulability ellipsoids; seeing physically and mathematically why rank loss at singularities causes joint speeds to spike.",
        keyConcepts: [
          "Velocity Jacobian J(q)",
          "Manipulability ellipsoids",
          "Singularities & rank loss",
        ],
        linkedSandboxId: "manipulability-ellipsoid",
        companionNotebook: {
          pyPath: "notebooks/course-2/04_differential_kinematics_jacobians.py",
          ipynbPath: "notebooks/colab/course-2/04_differential_kinematics_jacobians.ipynb",
          title: "04 · Jacobians, Singularities & Manipulability Ellipsoids",
          summary:
            "Compute J(q), run SVD to plot velocity manipulability ellipses, and compare exact vs. damped least-squares joint velocities near full extension.",
          exercises: [
            "Sweep θ₂ toward 0° and plot the Jacobian condition number explosion",
            "Tune damping λ to keep joint speeds bounded across a singularity",
          ],
        },
      },
      {
        id: "c2-m5",
        number: 5,
        slug: "static-force-duality-and-mobile-bases",
        title: "Static Force Duality and Mobile Bases",
        summary:
          "Using the Jacobian transpose to map external tip forces to holding joint torques; modeling holonomic vs. nonholonomic wheel constraints across differential drive, Ackermann steering, and omniwheel platforms.",
        keyConcepts: [
          "Static force duality (τ = JᵀF)",
          "Holonomic vs. nonholonomic constraints",
          "Differential drive, Ackermann & omniwheels",
        ],
        linkedSandboxId: "mobile-base-arena",
        companionNotebook: {
          pyPath: "notebooks/course-2/05_static_force_duality_mobile_bases.py",
          ipynbPath: "notebooks/colab/course-2/05_static_force_duality_mobile_bases.ipynb",
          title: "05 · Static Force Duality & Wheeled Base Kinematics",
          summary:
            "Compute holding joint torques via τ = JᵀF and simulate differential-drive, Ackermann, and omniwheel paths around the Instantaneous Center of Curvature.",
          exercises: [
            "Find the tip force direction that requires zero elbow holding torque",
            "Simulate a differential-drive parallel-parking maneuver from wheel speeds",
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
          "Edit a live URDF/MJCF tree snippet and toggle between detailed visual meshes and simplified collision capsules in 3D.",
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
          "Move a 2-link arm toward full extension and watch its velocity manipulability ellipsoid collapse while required joint speeds spike.",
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
          "Drive differential-drive, Ackermann car-steering, and omniwheel robots through a tight parallel-parking course to feel nonholonomic constraints.",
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
      "Teach how a robot finds safe, collision-free paths around obstacles and turns rough geometric paths into smooth, physically executable trajectories over time.",
    whyItMatters:
      "Classical planners remain standard for warehouse navigation, industrial arms, and autonomous synthetic data generation for training imitation learning models.",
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
          "Shrinking a multi-joint arm or shaped mobile base into a single point moving through joint angle space while mapping physical obstacles into C-space regions.",
        keyConcepts: [
          "Workspace vs. Configuration Space",
          "C-space obstacle inflation",
          "Shortest path in joint space",
        ],
        linkedSandboxId: "workspace-cspace-mapper",
        companionNotebook: {
          pyPath: "notebooks/course-3/01_configuration_space_intuition.py",
          ipynbPath: "notebooks/colab/course-3/01_configuration_space_intuition.ipynb",
          title: "01 · Workspace to C-Space Obstacle Mapping Lab",
          summary:
            "Sample a 2-link arm across (θ₁, θ₂), check segment-circle collisions, and run BFS directly in configuration space to dodge physical obstacles.",
          exercises: [
            "Add a second circular obstacle and observe how C-space islands merge",
            "Find the shortest collision-free joint-space path around a barrier",
          ],
        },
      },
      {
        id: "c3-m2",
        number: 2,
        slug: "grid-search-and-graph-planning",
        title: "Grid Search and Graph Planning",
        summary:
          "Occupancy grids, costmaps, Breadth-First Search, Dijkstra, and A* heuristics for 2D navigation.",
        keyConcepts: [
          "Occupancy grids & costmaps",
          "BFS, Dijkstra & A* heuristics",
          "Admissibility & search frontier",
        ],
        linkedSandboxId: "astar-vs-rrt",
        companionNotebook: {
          pyPath: "notebooks/course-3/02_grid_search_astar.py",
          ipynbPath: "notebooks/colab/course-3/02_grid_search_astar.ipynb",
          title: "02 · Grid Search, Dijkstra & A* Heuristics Lab",
          summary:
            "Implement BFS, Dijkstra, and A* on 2D occupancy grids with obstacle costmaps and compare expanded node counts side-by-side.",
          exercises: [
            "Test an inadmissible (over-weighted) heuristic and compare path optimality",
            "Add soft obstacle inflation costs near walls",
          ],
        },
      },
      {
        id: "c3-m3",
        number: 3,
        slug: "sampling-based-planners",
        title: "Sampling-Based Planners for High Dimensions",
        summary:
          "Why grid search explodes on 6- and 7-joint arms; building Probabilistic Roadmaps (PRM) and Rapidly-Exploring Random Trees (RRT and RRT*).",
        keyConcepts: [
          "Curse of dimensionality",
          "Probabilistic Roadmaps (PRM)",
          "RRT & asymptotically optimal RRT*",
        ],
        linkedSandboxId: "astar-vs-rrt",
        companionNotebook: {
          pyPath: "notebooks/course-3/03_sampling_based_planners_rrt.py",
          ipynbPath: "notebooks/colab/course-3/03_sampling_based_planners_rrt.ipynb",
          title: "03 · Sampling-Based Planners: PRM, RRT & RRT*",
          summary:
            "Grow an RRT and rewiring RRT* tree through narrow passages and compare path length improvement over iterations.",
          exercises: [
            "Vary the goal-bias probability and step size through a narrow corridor",
            "Add shortcut path pruning to smooth a raw RRT solution",
          ],
        },
      },
      {
        id: "c3-m4",
        number: 4,
        slug: "local-reactive-obstacle-avoidance",
        title: "Local Reactive Obstacle Avoidance",
        summary:
          "Artificial potential fields, local minima traps, and velocity-space rollout methods like the Dynamic Window Approach.",
        keyConcepts: [
          "Attractive & repulsive potential fields",
          "Local minima traps",
          "Dynamic Window Approach (DWA)",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-3/04_local_reactive_obstacle_avoidance.py",
          ipynbPath: "notebooks/colab/course-3/04_local_reactive_obstacle_avoidance.ipynb",
          title: "04 · Potential Fields & Dynamic Window Approach",
          summary:
            "Simulate artificial potential fields getting caught in a U-shaped trap, then escape using Dynamic Window velocity rollouts.",
          exercises: [
            "Place a U-shaped obstacle and tune repulsive gain to trigger a local minimum",
            "Adjust DWA heading vs. clearance weights and compare trajectories",
          ],
        },
      },
      {
        id: "c3-m5",
        number: 5,
        slug: "trajectory-smoothing-time-parameterization",
        title: "Trajectory Smoothing and Time Parameterization",
        summary:
          "Converting jagged planner waypoints into smooth polynomial splines that respect maximum velocity, acceleration, and jerk limits.",
        keyConcepts: [
          "Cubic & quintic splines",
          "Trapezoidal & S-curve velocity profiles",
          "Velocity, acceleration & jerk bounds",
        ],
        linkedSandboxId: "velocity-profile-tuner",
        companionNotebook: {
          pyPath: "notebooks/course-3/05_trajectory_smoothing_time_parameterization.py",
          ipynbPath: "notebooks/colab/course-3/05_trajectory_smoothing_time_parameterization.ipynb",
          title: "05 · Trajectory Smoothing & Time Parameterization",
          summary:
            "Generate trapezoidal and quintic minimum-jerk trajectories and inspect position, velocity, acceleration, and jerk limits.",
          exercises: [
            "Compute the triangular velocity limit when distance is too short for cruise speed",
            "Chain two cubic spline segments with continuous velocity at the via-point",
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
          "Drag obstacles around a 2-link arm on the left and watch the corresponding collision regions morph live in the (θ₁, θ₂) configuration space on the right.",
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
          "Draw walls and narrow passages, then race BFS, Dijkstra, A*, and RRT side-by-side to compare node expansions, path optimality, and exploration shape.",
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
          "Turn raw waypoints into smooth time-parameterized trajectories and inspect position, velocity, acceleration, and jerk curves in a reactive marimo notebook.",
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
      "Bridge pure geometry to physical forces, mass, gravity, and closed-loop motor commands so a robot actually tracks desired motions cleanly in the real world.",
    whyItMatters:
      "High-level learned policies almost never output raw motor voltages directly at kilohertz rates; they command targets into fast PD, impedance, or whole-body torque controllers that keep hardware stable under contact and payload shifts.",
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
          "Why blind motor commands drift or sag under gravity and friction; error signals, feedback loops, and disturbance rejection.",
        keyConcepts: [
          "Open-loop drift & steady-state sag",
          "Error signals & negative feedback",
          "Disturbance rejection",
        ],
        linkedSandboxId: "gravity-pid-tuner",
        companionNotebook: {
          pyPath: "notebooks/course-4/01_open_loop_vs_closed_loop.py",
          ipynbPath: "notebooks/colab/course-4/01_open_loop_vs_closed_loop.ipynb",
          title: "01 · Open-Loop vs. Closed-Loop Feedback Lab",
          summary:
            "Simulate a single-joint arm under gravity and compare blind open-loop torque commands against closed-loop feedback under payload shifts.",
          exercises: [
            "Double the link mass and measure how far open-loop sags vs. closed-loop",
            "Inject a step disturbance torque at t = 1.5 s and watch recovery",
          ],
        },
      },
      {
        id: "c4-m2",
        number: 2,
        slug: "pid-control-intuition-and-tuning",
        title: "PID Control Intuition and Practical Tuning",
        summary:
          "Understanding proportional spring stiffness, derivative damping, and integral steady-state error correction, alongside integral windup and sensor noise limits.",
        keyConcepts: [
          "Proportional (spring) & Derivative (damper)",
          "Integral action & windup",
          "Overshoot, settling time & sensor noise",
        ],
        linkedSandboxId: "gravity-pid-tuner",
        companionNotebook: {
          pyPath: "notebooks/course-4/02_pid_control_tuning.py",
          ipynbPath: "notebooks/colab/course-4/02_pid_control_tuning.ipynb",
          title: "02 · Gravity-Loaded PID Tuning & Windup Lab",
          summary:
            "Tune Kp, Ki, and Kd on a gravity-loaded pendulum arm, observe integral windup under torque saturation, and test anti-windup clamping.",
          exercises: [
            "Trigger integral windup with a tight torque limit and add anti-windup clamping",
            "Add high-frequency encoder noise and inspect derivative kick on Kd",
          ],
        },
      },
      {
        id: "c4-m3",
        number: 3,
        slug: "mass-center-of-mass-inertia-tensors",
        title: "Mass, Center of Mass, and Inertia Tensors",
        summary:
          "How mass distribution shapes rotational inertia, and why placing heavy actuators near the shoulder instead of the wrist transforms arm agility.",
        keyConcepts: [
          "Center of mass & lever arms",
          "Rotational inertia (mr²)",
          "Actuator placement & proximal mass design",
        ],
        linkedSandboxId: "inertia-arm-swing-lab",
        companionNotebook: {
          pyPath: "notebooks/course-4/03_mass_com_inertia_tensors.py",
          ipynbPath: "notebooks/colab/course-4/03_mass_com_inertia_tensors.ipynb",
          title: "03 · Mass Distribution, CoM & Rotational Inertia",
          summary:
            "Compute composite center of mass and parallel-axis inertia tensors as motor mass slides from wrist to shoulder.",
          exercises: [
            "Compare peak swing torque for wrist-mounted vs. cable-driven shoulder motors",
            "Compute the 3×3 inertia tensor of a rectangular link + gripper payload",
          ],
        },
      },
      {
        id: "c4-m4",
        number: 4,
        slug: "rigid-body-equations-of-motion",
        title: "Rigid-Body Equations of Motion",
        summary:
          "Breaking down the classic manipulator dynamics equation piece by piece: configuration-dependent mass matrix, centrifugal and Coriolis coupling, and gravity loading.",
        keyConcepts: [
          "M(q)q̈ + C(q,q̇)q̇ + g(q) = τ",
          "Configuration-dependent inertia",
          "Coriolis & centrifugal coupling",
        ],
        linkedSandboxId: "inertia-arm-swing-lab",
        companionNotebook: {
          pyPath: "notebooks/course-4/04_rigid_body_equations_of_motion.py",
          ipynbPath: "notebooks/colab/course-4/04_rigid_body_equations_of_motion.ipynb",
          title: "04 · Manipulator Dynamics: M(q), C(q,q̇) & g(q)",
          summary:
            "Evaluate each term of the 2-link manipulator equations of motion and visualize how shoulder inertia changes as the elbow bends.",
          exercises: [
            "Plot shoulder effective inertia M₁₁(θ₂) from folded to straight-arm poses",
            "Verify energy conservation during a zero-friction, zero-torque swing",
          ],
        },
      },
      {
        id: "c4-m5",
        number: 5,
        slug: "feedforward-and-compliant-control",
        title: "Feedforward and Compliant Control",
        summary:
          "Gravity compensation, computed torque control, and virtual spring-damper impedance control for safe, compliant interaction with surfaces and people.",
        keyConcepts: [
          "Gravity compensation feedforward",
          "Computed torque control",
          "Virtual spring-damper impedance control",
        ],
        linkedSandboxId: "impedance-control-tester",
        companionNotebook: {
          pyPath: "notebooks/course-4/05_feedforward_impedance_control.py",
          ipynbPath: "notebooks/colab/course-4/05_feedforward_impedance_control.ipynb",
          title: "05 · Gravity Compensation & Impedance Control",
          summary:
            "Combine feedforward gravity compensation with Cartesian virtual spring-damper impedance control against a stiff contact wall.",
          exercises: [
            "Compute contact force vs. stiffness K when pressing into a wall",
            "Tune damping B to eliminate bounce after wall impact",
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
          "Tune Kp, Ki, and Kd on a gravity-loaded pendulum arm and click to poke it with live external disturbances.",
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
          "Slide a heavy motor mass from the wrist back toward the shoulder and compare peak actuator torque and swing speed.",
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
          "Push a compliant robot arm against virtual walls and compare stiff position control vs. tuned virtual spring-damper impedance.",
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
      "Show how robots fuse noisy, drifting sensor readings over time to estimate their own state and map unfamiliar environments.",
    whyItMatters:
      "Real sensors drop frames, drift, and blur; state estimation provides the reliable odometry, spatial grounding, and uncertainty awareness that real-world deployment demands.",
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
          "Proprioceptive encoders and IMUs vs. exteroceptive LiDAR, depth cameras, and optical flow; why integrating wheel clicks or IMU acceleration alone quickly drifts off course.",
        keyConcepts: [
          "Proprioceptive vs. exteroceptive sensors",
          "Bias, white noise & double-integration drift",
          "Dead reckoning failure modes",
        ],
        linkedSandboxId: "dead-reckoning-drift",
        companionNotebook: {
          pyPath: "notebooks/course-5/01_robot_sensors_noise_drift.py",
          ipynbPath: "notebooks/colab/course-5/01_robot_sensors_noise_drift.ipynb",
          title: "01 · Wheel Odometry & IMU Dead-Reckoning Drift",
          summary:
            "Simulate wheel radius mismatch, white noise, and IMU gyro bias to see how fast dead reckoning drifts away from ground truth.",
          exercises: [
            "Measure double-integration position error from a tiny 0.05 m/s² accelerometer bias",
            "Inject a single 10-degree wheel slip event and watch downstream trajectory error",
          ],
        },
      },
      {
        id: "c5-m2",
        number: 2,
        slug: "probabilistic-belief-and-bayes-filtering",
        title: "Probabilistic Belief and Bayes Filtering",
        summary:
          "Representing robot position as a probability distribution instead of a single point; alternating motion prediction (growing uncertainty) with sensor measurement updates (shrinking uncertainty).",
        keyConcepts: [
          "Belief distributions over state",
          "Predict step (motion uncertainty)",
          "Update step (measurement Bayes rule)",
        ],
        linkedSandboxId: "ekf-sensor-fusion",
        companionNotebook: {
          pyPath: "notebooks/course-5/02_probabilistic_belief_bayes_filter.py",
          ipynbPath: "notebooks/colab/course-5/02_probabilistic_belief_bayes_filter.ipynb",
          title: "02 · Discrete 1D & 2D Bayes Filter Belief Lab",
          summary:
            "Implement a cyclic hallway histogram Bayes filter alternating motion shift/blur (Predict) with door-sensor likelihood updates.",
          exercises: [
            "Run 10 predict-only steps without measurements and watch entropy grow",
            "Track how many door sightings are needed to resolve hallway symmetry",
          ],
        },
      },
      {
        id: "c5-m3",
        number: 3,
        slug: "kalman-and-extended-kalman-filters",
        title: "Kalman and Extended Kalman Filters (EKF)",
        summary:
          "Fusing Gaussian estimates from wheel odometry, IMUs, and external landmarks; linearizing curved robot motion models step by step.",
        keyConcepts: [
          "Gaussian covariance ellipses",
          "Kalman gain & sensor weighting",
          "Nonlinear motion linearization (EKF)",
        ],
        linkedSandboxId: "ekf-sensor-fusion",
        companionNotebook: {
          pyPath: "notebooks/course-5/03_kalman_and_ekf_fusion.py",
          ipynbPath: "notebooks/colab/course-5/03_kalman_and_ekf_fusion.ipynb",
          title: "03 · Extended Kalman Filter (EKF) Sensor Fusion Lab",
          summary:
            "Code the EKF Predict/Update loop with motion and measurement Jacobians and plot 2σ covariance ellipses around landmark beacons.",
          exercises: [
            "Simulate a 10-step GPS/beacon blackout and watch covariance grow then snap back",
            "Compare numerical finite-difference Jacobians against analytical ones",
          ],
        },
      },
      {
        id: "c5-m4",
        number: 4,
        slug: "particle-filters-and-global-localization",
        title: "Particle Filters and Global Localization",
        summary:
          "Tracking multimodal beliefs with weighted particles to solve the kidnapped robot problem in symmetric hallways.",
        keyConcepts: [
          "Monte Carlo Localization (MCL)",
          "Importance weighting & resampling",
          "Solving the kidnapped robot problem",
        ],
        linkedSandboxId: "particle-filter-maze",
        companionNotebook: {
          pyPath: "notebooks/course-5/04_particle_filters_localization.py",
          ipynbPath: "notebooks/colab/course-5/04_particle_filters_localization.ipynb",
          title: "04 · Particle Filter & Kidnapped Robot Lab",
          summary:
            "Build a Monte Carlo Localization particle filter with low-variance resampling and random particle injection for global localization.",
          exercises: [
            "Test particle starvation when random injection is turned off after kidnapping",
            "Compare convergence speed with N=30 vs. N=200 particles",
          ],
        },
      },
      {
        id: "c5-m5",
        number: 5,
        slug: "simultaneous-localization-and-mapping",
        title: "Simultaneous Localization and Mapping (SLAM)",
        summary:
          "Solving the chicken-and-egg loop of mapping a room while localizing inside it; loop closure detection and pose graph relaxation.",
        keyConcepts: [
          "Joint pose & landmark estimation",
          "Loop closure detection",
          "Pose graph optimization",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-5/05_slam_pose_graph_loop_closure.py",
          ipynbPath: "notebooks/colab/course-5/05_slam_pose_graph_loop_closure.ipynb",
          title: "05 · Pose Graph SLAM & Loop Closure Relaxation",
          summary:
            "Build a 2D pose graph from drifting odometry constraints, add a loop-closure edge, and relax the entire trajectory via Gauss-Newton.",
          exercises: [
            "Observe what happens when a single false-positive loop closure is added",
            "Inspect how uncertainty shrinks along the middle of the loop after closure",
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
          "Dial in small wheel-slip and IMU gyro biases and watch estimated trajectory diverge dramatically from ground truth.",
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
          "Watch the 2σ covariance ellipse stretch during wheel odometry prediction and snap back into focus whenever a landmark beacon is observed.",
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
          "Drop a robot into a symmetric floorplan with a 2D LiDAR scan and watch hundreds of particles converge from uniform uncertainty to the true hallway.",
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
      "Tie together frames, robot models, planning, control, and state estimation inside modern data-driven robotics, physics simulation, and multimodal foundation models.",
    whyItMatters:
      "Gives learners a clear architectural picture of how learned policies and classical robotics modules fit together in contemporary research and production stacks.",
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
          "Comparing classical sense-plan-act pipelines against learned policies, and why hybrid hierarchical stacks dominate real hardware deployments.",
        keyConcepts: [
          "Sense–Plan–Act vs. end-to-end policies",
          "Hybrid hierarchical control stacks",
          "Where classical guarantees still win",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-6/01_modular_vs_end_to_end_learning.py",
          ipynbPath: "notebooks/colab/course-6/01_modular_vs_end_to_end_learning.ipynb",
          title: "01 · Modular Pipelines vs. Hybrid Hierarchical Policies",
          summary:
            "Compare a classical sense-plan-act controller against a learned policy outputting targets into a fast 500 Hz PD/safety filter.",
          exercises: [
            "Wrap a noisy learned trajectory in a velocity/workspace safety clamp",
            "Compare tracking jitter at 10 Hz policy rate with vs. without a 500 Hz inner loop",
          ],
        },
      },
      {
        id: "c6-m2",
        number: 2,
        slug: "physics-simulation-for-robot-learning",
        title: "Physics Simulation for Robot Learning",
        summary:
          "Setting up vectorized contact simulations, designing clean observation vectors, and understanding how action space selection ties back to Course 1 frames and Course 4 controllers.",
        keyConcepts: [
          "Vectorized parallel rollouts",
          "Observation space design",
          "Action space selection (joint vs. EEF deltas)",
        ],
        linkedSandboxId: "action-space-arena",
        companionNotebook: {
          pyPath: "notebooks/course-6/02_physics_sim_action_spaces.py",
          ipynbPath: "notebooks/colab/course-6/02_physics_sim_action_spaces.ipynb",
          title: "02 · Vectorized Rollouts & Action Space Selection",
          summary:
            "Step hundreds of parallel reaching environments in NumPy and compare Joint Space, Base EEF Delta, and Wrist-Frame action spaces.",
          exercises: [
            "Benchmark vectorized NumPy rollouts across 512 parallel environments",
            "Shift the goal table by 25 cm and compare wrist-relative vs. base-frame error",
          ],
        },
      },
      {
        id: "c6-m3",
        number: 3,
        slug: "imitation-learning-and-behavior-cloning",
        title: "Imitation Learning and Behavior Cloning",
        summary:
          "Collecting human teleoperation trajectories, diagnosing compounding covariate shift, and stabilizing rollouts with action chunking and diffusion policies.",
        keyConcepts: [
          "Teleoperation datasets & covariate shift",
          "Action chunking (ACT)",
          "Multimodal diffusion policies",
        ],
        companionNotebook: {
          pyPath: "notebooks/course-6/03_imitation_learning_behavior_cloning.py",
          ipynbPath: "notebooks/colab/course-6/03_imitation_learning_behavior_cloning.ipynb",
          title: "03 · Behavior Cloning, Covariate Shift & Action Chunking",
          summary:
            "Demonstrate compounding drift on single-step imitation and fix multimodal averaging & jitter with action chunking.",
          exercises: [
            "Compare MSE mode-averaging when demonstrations go both left and right around a post",
            "Test chunk sizes K=1 vs. K=8 under small observation perturbations",
          ],
        },
      },
      {
        id: "c6-m4",
        number: 4,
        slug: "reinforcement-learning-locomotion-manipulation",
        title: "Reinforcement Learning for Locomotion and Manipulation",
        summary:
          "Formulating dense vs. sparse rewards, smoothing action penalties, training policies with PPO across thousands of parallel environments, and staging curricula.",
        keyConcepts: [
          "Dense vs. sparse reward shaping",
          "Action-rate smoothness penalties",
          "PPO & curriculum staging",
        ],
        linkedSandboxId: "reward-shaping-lab",
        companionNotebook: {
          pyPath: "notebooks/course-6/04_reinforcement_learning_reward_shaping.py",
          ipynbPath: "notebooks/colab/course-6/04_reinforcement_learning_reward_shaping.ipynb",
          title: "04 · Reward Shaping & Smoothness Penalties Lab",
          summary:
            "Visualize 2D reward landscapes and see how tuning distance, sparse bonus, and action-rate penalties triggers or prevents reward hacking.",
          exercises: [
            "Increase the energy penalty until the policy prefers standing still over reaching",
            "Add an action-rate smoothness term to damp oscillatory banging",
          ],
        },
      },
      {
        id: "c6-m5",
        number: 5,
        slug: "sim-to-real-transfer-and-vla-systems",
        title: "Sim-to-Real Transfer and Vision-Language-Action (VLA) Systems",
        summary:
          "Domain randomization over friction, mass, and latency; hierarchical VLA meta-controllers that fuse vision and language to route commands into low-level motor skills.",
        keyConcepts: [
          "Domain randomization (friction, mass, latency)",
          "Sim-to-real reality gap",
          "Hierarchical VLA meta-controllers",
        ],
        linkedSandboxId: "sim-to-real-mismatch",
        companionNotebook: {
          pyPath: "notebooks/course-6/05_sim_to_real_and_vla_systems.py",
          ipynbPath: "notebooks/colab/course-6/05_sim_to_real_and_vla_systems.ipynb",
          title: "05 · Domain Randomization & Sim-to-Real Robustness",
          summary:
            "Compare nominal vs. domain-randomized policies across perturbed friction, payload mass, and control latency, plus a hierarchical VLA skill router.",
          exercises: [
            "Inject 40 ms actuator latency and measure phase lag overshoot",
            "Extend the VLA command parser to route a multi-step pick-then-place sequence",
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
          "Send identical policy deltas in Joint Space, Base Frame, and Wrist Frame to see how frame selection changes generalization and smoothness.",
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
          "Adjust task, smoothness, and energy reward weights in a reactive marimo notebook to see how unintended reward hacking emerges.",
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
          "Perturb floor friction, payload mass, and actuator latency at test time and compare a nominal policy against a domain-randomized policy.",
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
