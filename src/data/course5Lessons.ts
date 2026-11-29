import type { LessonContent } from "./course1Lessons";

export const COURSE_5_LESSONS: Record<string, LessonContent> = {
  "c5-m1": {
    moduleId: "c5-m1",
    readTime: "6 min read",
    intro:
      "If you close your eyes and try to walk a square around your living room — ten steps forward, turn ninety degrees, repeat — you'll almost never land back on the exact rug corner you started from. Even if you swear you turned cleanly and kept a steady stride, tiny missteps pile up. Robots hit that exact same wall the moment they try to navigate using only their internal sensors.",
    sectionsBeforeSandbox: [
      {
        heading: "Looking inward vs. looking outward",
        paragraphs: [
          "Robot sensors split cleanly into two camps. Proprioceptive sensors measure what is happening inside the robot's own body: wheel encoders count motor shaft rotations, and an Inertial Measurement Unit (IMU) measures linear acceleration and angular turning rate. They are fast, cheap, and work in pitch darkness or thick dust.",
          "Exteroceptive sensors look outward at the world around the robot: 2D/3D LiDAR shoots laser pulses to time wall reflections, depth cameras estimate pixel distances, and downward-facing optical flow cameras track floor texture passing underneath. They anchor the robot to real landmarks instead of its own guesses.",
        ],
      },
      {
        heading: "Why dead reckoning always drifts",
        paragraphs: [
          "Computing your position by adding up wheel clicks or integrating IMU rates over time is called dead reckoning. It works great for the first meter or two, and then reality shows up.",
          "Suppose your left tire is slightly under-inflated — just 2% smaller in radius than your code assumes — or slips a bit on smooth concrete. Every wheel revolution pushes the robot slightly off its expected arc. Even worse, an IMU gyroscope almost always has a tiny constant bias (say, 0.5°/s when sitting perfectly still), and an accelerometer has to be integrated twice to get position: once to get velocity, and a second time to get distance. Any constant bias grows linearly in velocity and quadratically in position.",
        ],
        bullets: [
          "Wheel encoders suffer from tire radius errors, uneven floors, and wheel slip during sharp turns.",
          "Gyroscope bias bends straight paths into wide, unintended curves over tens of seconds.",
          "Accelerometer double integration turns a tiny gravity-alignment error into meters of drift within seconds.",
        ],
      },
    ],
    sandboxPrompt:
      "Dial in a small wheel radius/slip error and a tiny IMU gyro bias in the simulator below. Watch the dashed estimated path peel away from the true closed loop — and notice how big the final loop-closure gap gets by the time the robot returns home.",
    sectionsAfterSandbox: [
      {
        heading: "Reading the drift curve",
        paragraphs: [
          "Notice in the cumulative error plot that drift rarely stays flat. Early on, a small heading mistake barely shifts your X/Y coordinates. Once your estimated heading points 10° the wrong way, every forward meter you drive carries you sideways off the true track.",
          "That is why real mobile robots never bet the farm on odometry alone. Proprioceptive sensors give smooth, high-rate updates between frames (often 100–1000 Hz), while exteroceptive sensors step in periodically to pull the drifting estimate back onto the real room.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Why bias blows up during integration",
      formula: "θ_err(t) = b_gyro · t   |   pos_err(t) ≈ ½ · b_accel · t²",
      explanation:
        "A tiny constant gyro bias grows linearly in heading error over time, while an uncalibrated acceleration bias grows with the square of time.",
    },
    checkYourIntuition: {
      question:
        "A delivery robot drives around a rectangular warehouse block and returns to its exact starting dock, yet its wheel-plus-IMU dead reckoning claims it is 2.4 meters away. What is the single biggest reason?",
      options: [
        "Heading error from gyro bias or uneven wheel slip rotated every subsequent forward step in the wrong direction",
        "The LiDAR sensor slowed down the CPU clock",
        "Wheel encoders always drop half their ticks when driving straight",
      ],
      correctIndex: 0,
      explanation:
        "Once heading drifts even a few degrees, every forward distance estimate gets projected along a tilted direction, compounding position error rapidly.",
    },
    modernRoboticsNote:
      "In real deployments — from warehouse AMRs to legged humanoids — visual-inertial odometry (VIO) fuses high-rate IMU readings with camera feature tracking so the robot stays steady even when wheels slip or feet scuff.",
  },

  "c5-m2": {
    moduleId: "c5-m2",
    readTime: "6 min read",
    intro:
      "When I first tried writing localization code, I kept wanting a single clean (x, y) variable for where the robot was. Every time a noisy sensor disagreed with the wheels, I didn't know which number to trust. Switching from tracking a single point to tracking a cloud of probability — a belief — is the moment state estimation finally clicks.",
    sectionsBeforeSandbox: [
      {
        heading: "Thinking in clouds instead of points",
        paragraphs: [
          "Imagine losing your keys somewhere in a dim hallway. You don't actually know their exact coordinate, so your brain carries a mental heat map: high probability near the coat rack, a decent chance by the kitchen counter, almost zero in the bathtub.",
          "In robotics, that heat map over possible poses is called the belief distribution, written bel(x_t). Instead of pretending we know our exact pose, we keep both our best guess (the peak) and how uncertain we are (how wide the blob is).",
        ],
      },
      {
        heading: "The two-beat rhythm of Bayes filtering",
        paragraphs: [
          "Every probabilistic filter — from simple 1D grids to full 3D SLAM — repeats the same two-step dance over and over:",
        ],
        bullets: [
          "Predict (motion update): the robot drives forward using noisy wheel commands. Because motion adds fresh uncertainty (slip, bumps, gyro noise), the belief distribution shifts forward and spreads out wider.",
          "Update (measurement Bayes rule): a sensor spots a known landmark or wall. We multiply our spread-out prediction by the sensor's likelihood — shrinking the belief back down around the poses that agree with both.",
        ],
      },
    ],
    sandboxPrompt:
      "Use the Predict and Update buttons in the EKF visualizer below to see this two-beat cycle directly. Click Predict a few times in a row to watch the shaded uncertainty ellipse bloat, then click Update to see a landmark reading pull it back into focus.",
    sectionsAfterSandbox: [
      {
        heading: "Why confidence calibration matters",
        paragraphs: [
          "Notice what happens if you turn on Landmark dropout and keep clicking Predict: without external measurements to anchor it, your uncertainty keeps growing without bound. That isn't a bug — it's an honest report from the math telling you the robot no longer knows where it is.",
          "A robot that knows it is uncertain can slow down, spin its camera around to look for a marker, or ask for help. A robot that tracks only a single point estimate will confidently drive straight into a table leg.",
        ],
      },
    ],
    mathTakeaway: {
      title: "The recursive Bayes filter loop",
      formula: "bel̄(x_t) = ∫ p(x_t | u_t, x_{t-1}) bel(x_{t-1}) dx_{t-1}   →   bel(x_t) = η · p(z_t | x_t) · bel̄(x_t)",
      explanation:
        "Predict smears the prior belief forward through the noisy motion model; Update multiplies by the measurement likelihood and renormalizes.",
    },
    checkYourIntuition: {
      question:
        "A robot sits completely still for 10 seconds with only its wheel odometry running (Predict) and no camera/LiDAR sightings (no Update). What should happen to its belief?",
      options: [
        "Its uncertainty shrinks because it isn't moving",
        "Its uncertainty stays flat or widens slightly due to process noise, because no external measurement confirmed it stayed put",
        "Its belief jumps to a random corner of the room",
      ],
      correctIndex: 1,
      explanation:
        "Only an external measurement update can inject fresh certainty about where you are relative to the world; predicting without sensing never shrinks uncertainty.",
    },
    modernRoboticsNote:
      "Modern robot policies increasingly output distributions or uncertainty estimates alongside actions, borrowing the exact same idea: knowing when a perception estimate is fuzzy lets a planner stay cautious near obstacles.",
  },

  "c5-m3": {
    moduleId: "c5-m3",
    readTime: "7 min read",
    intro:
      "Tracking a full arbitrary probability map over a 3D room would melt a small onboard computer in milliseconds. The Kalman filter makes a clever practical bargain: what if we assume our belief is always a clean bell curve — a Gaussian — described completely by a mean pose and a covariance matrix?",
    sectionsBeforeSandbox: [
      {
        heading: "Ellipses as a compact language for uncertainty",
        paragraphs: [
          "In 2D, a Gaussian belief over (x, y) draws as an ellipse. The center of the ellipse is our mean estimate. A tiny tight circle means we're confident to within a couple centimeters; a long, stretched-out oval means we know roughly which lane we're in, just not how far forward we've rolled.",
          "That ellipse is encoded by a small covariance matrix P. When we fuse two noisy sensors — say, shaky wheel odometry and a range-bearing beacon — the Kalman filter computes an optimal blend called the Kalman Gain K.",
        ],
        bullets: [
          "When process noise Q is large and measurement noise R is tiny, Kalman Gain K leans toward 1: trust the new landmark sighting and snap the ellipse onto it.",
          "When the sensor is noisy (R is large) and our motion model is solid (Q is small), K stays small: nudge the estimate gently instead of chasing sensor jitter.",
        ],
      },
      {
        heading: "Handling curves with the Extended Kalman Filter",
        paragraphs: [
          "The textbook linear Kalman filter only works when motion and sensors are straight-line matrix multiplications. Real mobile robots steer in arcs using sines and cosines, and range-bearing beacons involve square roots and arctangents. Push a Gaussian through a curve and it bends into a banana shape instead of a clean ellipse.",
          "The Extended Kalman Filter (EKF) solves this pragmatically: at each step, it takes the local tangent plane — the Jacobian matrix — around the current mean pose, propagates the ellipse along that local linear approximation, and runs the exact same Kalman Gain math.",
        ],
      },
    ],
    sandboxPrompt:
      "Click Step Both a few times to trace the curved path, then drag the Process Noise (Q) and Measurement Noise (R) sliders. Watch how the Kalman Gain matrix K shifts weight between motion and beacons, and watch the 2σ ellipse stretch and snap.",
    sectionsAfterSandbox: [
      {
        heading: "Where the EKF shines — and where it cracks",
        paragraphs: [
          "Try cranking Process Noise Q way up while turning Landmark dropout ON, then turning dropout back OFF. Notice how quickly the filter recovers once a single clean beacon reading arrives — that's the magic of tracking cross-covariances between x, y, and heading θ.",
          "The catch is that an EKF can only represent one unimodal bell curve at a time. If your robot genuinely has no idea whether it's in the north hallway or the identical south hallway, a single Gaussian ellipse will awkwardly average the two and land in the solid wall between them.",
        ],
      },
    ],
    mathTakeaway: {
      title: "EKF Predict, Kalman Gain, and Update",
      formula: "P̄ = F P Fᵀ + Q   |   K = P̄ Hᵀ (H P̄ Hᵀ + R)⁻¹   |   x = x̄ + K(z − h(x̄))",
      explanation:
        "F and H are the local Jacobians of motion and sensing. K automatically balances our predicted covariance P̄ against sensor noise R.",
    },
    checkYourIntuition: {
      question:
        "Your robot's laser beacon rangefinder gets covered in dust, making its measurement noise R ten times larger than usual. How does the Kalman filter respond?",
      options: [
        "Kalman Gain K drops closer to zero, relying more on the motion prediction and ignoring wild laser spikes",
        "Kalman Gain K jumps to 1.0 to trust the dusty sensor more",
        "The filter deletes the motion model completely",
      ],
      correctIndex: 0,
      explanation:
        "Because K = P̄ Hᵀ (H P̄ Hᵀ + R)⁻¹, making R huge shrinks K, automatically down-weighting noisy measurements.",
    },
    modernRoboticsNote:
      "Error-State EKFs (ES-EKF) and factor-graph smoothers are still workhorses in drones, legged robots, and autonomous cars whenever you need rock-solid 200+ Hz state estimates from IMU, encoders, and GPS/vision.",
  },

  "c5-m4": {
    moduleId: "c5-m4",
    readTime: "7 min read",
    intro:
      "Picture waking up inside an office building with two identical long hallways. Until you walk to the end and spot the breakroom coffee machine, you have two completely separate, equally good guesses for where you are. A single Gaussian bell curve can't hold two separate hypotheses at once — and that is exactly why particle filters exist.",
    sectionsBeforeSandbox: [
      {
        heading: "Hundreds of tiny guesses voting together",
        paragraphs: [
          "Instead of summarizing belief as one ellipse, Monte Carlo Localization (MCL) scatters hundreds or thousands of weighted dots — particles — across the map. Each particle is a concrete hypothesis: 'Maybe I'm right here, facing east.'",
          "When the robot moves one meter forward, every particle moves one meter forward in its own local direction (plus a sprinkle of random motion noise). When the 2D LiDAR scans the walls, we ask each particle: if I were standing at your spot, would my laser rays hit walls at roughly these same distances? Particles that match the scan get heavy weights; particles facing an open doorway when the robot sees a wall get crushed toward zero.",
        ],
      },
      {
        heading: "Importance resampling and the kidnapped robot problem",
        paragraphs: [
          "After weighting, we resample: draw a fresh batch of particles where high-weight survivors get duplicated and near-zero guesses vanish. In a symmetric hallway, you'll watch two clusters survive side-by-side until one asymmetrical corner or alcove breaks the tie and collapses the whole cloud onto the true robot.",
          "What if someone picks the robot up while it's running and drops it in a completely different room — the classic kidnapped robot problem? If every particle had already converged to the wrong hallway, pure resampling can get trapped. Mixing a small fraction of fresh random particles into each resample gives the filter a way to rediscover its true room.",
        ],
      },
    ],
    sandboxPrompt:
      "Click Move + Sense and Resample in the symmetric two-corridor floorplan below. Watch the 80 particles split into two competing clusters across the identical corridors before snapping to the true hallway — then click Kidnap Robot to test how the filter recovers.",
    sectionsAfterSandbox: [
      {
        heading: "Watching Effective Sample Size (N_eff)",
        paragraphs: [
          "Keep an eye on the Effective Sample Size (N_eff) readout. Right after a uniform reset, all 80 particles carry equal weight, so N_eff = 80. After a sharp laser scan rules out bad guesses, only a handful of particles hold most of the weight and N_eff plunges — that's your cue to resample so compute isn't wasted tracking dead hypotheses.",
          "The trade-off with particle filters is dimensionality: 80 to 500 particles easily cover a 2D floorplan (x, y, θ), whereas covering a 12-joint humanoid state space with particles would take more dots than atoms in the room. Pick the filter that fits your state dimension.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Importance weight and Effective Sample Size",
      formula: "w_t^(i) ∝ p(z_t | x_t^(i))   |   N_eff = 1 / Σ (w̃_t^(i))²",
      explanation:
        "Normalized weights w̃ sum to 1. When only a few particles match the scan, N_eff drops low and triggers resampling.",
    },
    checkYourIntuition: {
      question:
        "Why does a particle filter beat a standard single-Gaussian EKF when a robot powers on inside an unfamiliar hallway with no starting coordinates?",
      options: [
        "Particles can represent multiple separate candidate rooms simultaneously until an asymmetric feature breaks the tie",
        "Particle filters never need a map of the walls",
        "Particles run faster because they ignore sensor noise",
      ],
      correctIndex: 0,
      explanation:
        "Global localization starts with multimodal uncertainty across symmetric places; a particle cloud naturally holds multiple separate clusters until measurements disambiguate them.",
    },
    modernRoboticsNote:
      "ROS's classic AMCL (Adaptive Monte Carlo Localization) package runs on thousands of factory and hospital mobile robots, dynamically scaling particle counts up when confused and down once locked onto a floorplan.",
  },

  "c5-m5": {
    moduleId: "c5-m5",
    readTime: "7 min read",
    intro:
      "Every filter we've looked at so far cheated a tiny bit: it assumed someone already handed the robot a clean map of beacons or corridor walls. In the real world — exploring a collapsed tunnel, a new apartment, or an orchard — you don't get a blueprint ahead of time. You have to build the map while figuring out where you are inside it.",
    sectionsBeforeSandbox: [
      {
        heading: "The chicken-and-egg problem of SLAM",
        paragraphs: [
          "Simultaneous Localization and Mapping (SLAM) looks impossible at first glance: to localize accurately, you need a reliable map; to place walls and landmarks accurately onto a map, you need to know where the robot was standing when it saw them.",
          "If your odometry slowly drifts 3° while driving down a long loop, every wall you paint onto the map gets slightly rotated. By the time you loop back to where you started, your map shows two slightly offset copies of the same front door instead of one clean room.",
        ],
      },
      {
        heading: "Loop closure and pose graph relaxation",
        paragraphs: [
          "Modern SLAM breaks that dead-end with two big ideas. First, instead of throwing away old poses, the robot builds a pose graph: nodes are past robot positions along its drive, and edges are odometry links ('step 4 to step 5 felt like 0.4 m forward') plus landmark sightings.",
          "Second, when the robot loops back and its camera or LiDAR recognizes a corner it visited minutes ago — a loop closure — it adds a new, high-confidence constraint tying the end of the trajectory directly back to the start. Now the graph is over-constrained, and a fast optimizer gently relaxes all the nodes along the loop, spreading the tiny accumulated drift evenly across the whole path until the two doorways snap cleanly into one.",
        ],
        bullets: [
          "Front-end SLAM extracts features, matches consecutive scans, and proposes candidate loop closures.",
          "Back-end SLAM solves the nonlinear least-squares pose graph to align every past pose and landmark consistently.",
          "Bundle adjustment and factor graphs generalize this exact idea to 3D visual SLAM and LiDAR-inertial mapping.",
        ],
      },
    ],
    sandboxPrompt:
      "There is no separate web widget for this module — instead, open the companion notebook (`05_slam_pose_graph_loop_closure.py`) to step through a drifting robot loop, trigger a loop closure constraint, and watch least-squares pose graph relaxation snap the broken map shut.",
    sectionsAfterSandbox: [
      {
        heading: "From maps to persistent spatial memory",
        paragraphs: [
          "Seeing a warped, double-walled map snap into crisp alignment after one loop closure is one of the most satisfying moments in robotics. Suddenly, the robot isn't just surviving moment to moment — it has a consistent geometric memory of the building.",
          "Across Course 5, we've gone all the way from raw noisy wheel clicks, to tracking uncertainty with Bayes rule and Kalman ellipses, to handling ambiguous hallways with particles, and finally to building maps from scratch with SLAM. Next, in Course 6, we look at how modern robot learning and embodied AI connect perception directly to generalizable control.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Pose graph optimization objective",
      formula: "x* = argmin_x Σ || e_odom(x_i, x_{i+1}) ||²_Ω + Σ || e_loop(x_i, x_j) ||²_Ω_loop",
      explanation:
        "SLAM finds the full chain of poses x that minimizes disagreement across both sequential odometry edges and long-range loop-closure links.",
    },
    checkYourIntuition: {
      question:
        "A mapping robot drives all the way around a large square courtyard and draws a map whose start and end hallways fail to meet by 1.2 meters. What happens the instant SLAM detects a valid loop closure?",
      options: [
        "Only the final pose jumps by 1.2 meters, leaving a sharp tear in the middle of the map",
        "Pose graph optimization distributes the 1.2-meter correction smoothly across the entire loop of poses and mapped walls",
        "The robot deletes the entire map and starts over from scratch",
      ],
      correctIndex: 1,
      explanation:
        "Adding the loop-closure edge lets the optimizer relax all interconnected poses along the trajectory, smoothly aligning both the path and mapped geometry.",
    },
    modernRoboticsNote:
      "Open-source back-ends like GTSAM, g2o, Cartographer, and ORB-SLAM3 power everything from autonomous drones and home vacuums to AR headsets — turning noisy sensor streams into metric 3D maps in real time.",
  },
};

export function getCourse5Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_5_LESSONS[moduleId];
}
