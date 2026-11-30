import type { LessonContent } from "./lessonTypes";

export const COURSE_5_LESSONS: Record<string, LessonContent> = {
  "c5-m1": {
    moduleId: "c5-m1",
    readTime: "7 min read",
    intro:
      "Close your eyes and try walking a clean square around your living room — ten steps forward, ninety-degree turn, four times in a row. Even if you swear your stride stayed steady, you'll almost never finish on the exact corner of the rug where you started. Mobile robots hit that exact wall the first time they rely on **odometry** (estimating how far you've traveled by counting wheel turns or motion steps, just like a car's odometer).",
    sectionsBeforeSandbox: [
      {
        heading: "Proprioceptive (inward) vs. exteroceptive (outward) sensors",
        paragraphs: [
          "Every sensor on a robot falls into one of two camps. **Proprioceptive sensors** measure what is happening **inside** the robot's own body: wheel encoders count shaft clicks, and an **Inertial Measurement Unit (IMU)** measures 3D linear acceleration plus spinning rate. They run fast (`200–1,000 Hz`), cost pennies, and never care if the lights go out.",
          "**Exteroceptive sensors** look **outward** at the surrounding world: 2D/3D LiDAR times laser reflections off walls, depth cameras measure pixel range, and downward-facing **optical flow** cameras watch floor grain slide past underneath — the exact way a wireless optical mouse tracks motion across your desk. Exteroceptive sensors are slower and noisier frame-to-frame, yet they anchor the robot to real walls instead of internal guesses.",
        ],
      },
      {
        heading: "White noise vs. constant bias: why double integration blows up",
        paragraphs: [
          "Adding up internal wheel steps or IMU readings over time without outside landmarks is called **dead reckoning**. Beginners often expect sensor errors to average out — and **zero-mean white noise** (random `+`/`−` jitter around zero) actually does partially cancel out when you sum thousands of samples.",
          "What quietly ruins dead reckoning is **constant sensor bias**: a tiny steady offset, like an accelerometer reading `+0.05 m/s²` even while bolted motionless to a table, or a left tire inflated `2%` softer than the right. Because we integrate acceleration once to get velocity and a **second** time to get position, a tiny steady bias piles up relentlessly with the **square of time** (`½ · bias · t²`):",
        ],
        bullets: [
          "**Wheel odometry** drifts whenever a tire slips on dusty concrete or wears down a millimeter in radius.",
          "**Gyroscope bias** (say `0.3°/s`) slowly bends a straight hallway drive into a wide, banana-shaped arc.",
          "**Accelerometer bias** integrated twice turns a `0.05 m/s²` offset into `2.5 m` of phantom travel in just `10 seconds`!",
        ],
        codeSnippet: {
          language: "python",
          caption: "Five lines showing why constant accelerometer bias grows quadratically (`0.5 * b * t^2`)",
          code: `vel, pos, dt = 0.0, 0.0, 0.01
bias = 0.05  # tiny +0.05 m/s^2 offset while sitting completely still!
for _ in range(1000):        # 10 seconds at 100 Hz
    vel += bias * dt         # grows linearly with t  (0.50 m/s)
    pos += vel * dt          # grows quadratically: 0.5 * bias * t^2 = 2.50 m!`,
        },
      },
    ],
    sandboxPrompt:
      "Dial in a small wheel radius/slip mismatch and a tiny IMU gyro bias in the Dead-Reckoning Simulator below. Watch the dashed odometry path peel away from the true loop — and check how wide the **start-to-finish drift gap** becomes by the time the robot returns to its dock.",
    sectionsAfterSandbox: [
      {
        heading: "Why heading drift hurts worst of all",
        paragraphs: [
          "Look at the error curve right after the robot rounds its second corner. Early on, a `2°` heading error barely nudges `X` and `Y`. Once accumulated gyro bias tilts the robot's mental compass by `10°`, every perfectly measured meter of forward wheel rotation gets projected sideways off the real corridor.",
          "That is why real robots never trust dead reckoning on its own. Fast internal odometry bridges the gaps between camera frames, while external sensors periodically yank the drifting estimate back onto reality — the exact partnership we'll build with Bayes filtering next.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Linear heading drift and quadratic position drift",
      formula: "θ_err(t) = b_gyro · t     |     pos_err(t) = ½ · b_accel · t²",
      explanation:
        "Zero-mean jitter mostly averages down, whereas a constant gyro bias grows linearly with time t and an uncalibrated accelerometer bias grows with t².",
      symbolTable: [
        { symbol: "b_gyro", meaning: "Constant gyroscope offset (`rad/s` or `deg/s`) present even when stationary" },
        { symbol: "b_accel", meaning: "Constant accelerometer offset (`m/s²`), often from slight tilt against gravity" },
        { symbol: "t", meaning: "Elapsed travel time (`s`) since the last external landmark reset" },
        { symbol: "θ_err(t)", meaning: "Accumulated heading error after `t` seconds" },
        { symbol: "pos_err(t)", meaning: "Accumulated position drift (`m`) from double-integrating `b_accel`" },
      ],
    },
    checkYourIntuition: {
      question:
        "A warehouse robot drives around a rectangular aisle block and parks back on its exact starting tape mark, yet its wheel-plus-IMU odometry claims it is `2.4 m` away. What is the main culprit?",
      options: [
        "Accumulated heading error from gyro bias or uneven wheel slip aimed every later forward step along a tilted angle",
        "The LiDAR sensor slowed down the onboard CPU clock",
        "Wheel encoders always drop exactly half their ticks on straightaways",
      ],
      correctIndex: 0,
      explanation:
        "Once heading drifts by even a few degrees, every subsequent forward meter gets projected in the wrong direction, compounding position drift rapidly around the loop.",
    },
    modernRoboticsNote:
      "From warehouse **AMRs** (**Autonomous Mobile Robots**) to legged humanoids, **Visual-Inertial Odometry (VIO)** fuses `200+ Hz` IMU integration with `30 Hz` camera feature tracking to estimate IMU bias online and keep drift tiny between map updates.",
  },

  "c5-m2": {
    moduleId: "c5-m2",
    readTime: "7 min read",
    intro:
      "When I wrote my first localization script, I tried storing the robot's position in two plain floats: `x` and `y`. Every time a noisy sonar ping disagreed with the wheel encoders, my code turned into a mess of `if/else` patches. Letting go of a single \"true\" coordinate and tracking an array of probabilities — a **belief** — is the moment robot perception finally clicks.",
    sectionsBeforeSandbox: [
      {
        heading: "A 4-tile hallway array before any scary integrals",
        paragraphs: [
          "Forget continuous calculus for two minutes and picture a tiny hallway made of just **4 floor tiles** (`0, 1, 2, 3`), where tiles `1` and `3` have doors. At startup, the robot has zero clue where it is, so its **belief** is just a 4-element Python list summing to `1.0`: `belief = [0.25, 0.25, 0.25, 0.25]`.",
          "Every probabilistic estimator — all the way up to full 3D **SLAM** (**Simultaneous Localization and Mapping**, building a map while locating yourself inside it) — just runs a two-step loop on that array: **Predict** when the wheels move, and **Update** when a sensor looks out at the room:",
        ],
        bullets: [
          "**Step 1 — Predict (motion + process noise):** command \"move 1 tile right.\" Because wheels occasionally slip (**process noise**, uncertainty added by imperfect motion), `80%` of each tile's probability shifts right cleanly while `20%` smears onto neighbors. Uncertainty **widens**.",
          "**Step 2 — Update (sensor likelihood + normalize):** a side sensor reports \"I see a door!\" We multiply each tile's predicted belief by its **likelihood** `p(z | x)` (read `|` as **\"given\"**: how likely is seeing a door **given** we stand on tile `x`?), then divide by `sum(belief)` so the numbers add back up to `1.0`.",
        ],
        codeSnippet: {
          language: "python",
          caption: "Discrete Bayes filter on a 4-tile hallway (eta is literally 1 / sum!)",
          code: `belief = [0.25, 0.25, 0.25, 0.25]          # uniform uncertainty across 4 tiles

# 1. PREDICT: move +1 tile right with 20% wheel-slip process noise
pred = [0.05, 0.25, 0.25, 0.45]            # shifted right, smeared wider

# 2. UPDATE: sensor sees a door (doors exist at tiles 1 and 3)
likelihood = [0.1, 0.9, 0.1, 0.9]          # p(z="door" | tile x)
unnorm = [b * l for b, l in zip(pred, likelihood)]
belief = [v / sum(unnorm) for v in unnorm] # divide by sum -> eta normalizer!`,
        },
      },
      {
        heading: "Scaling from 4 tiles to continuous rooms",
        paragraphs: [
          "Once that 6-line Python snippet makes sense, the textbook Bayes filter equation holds zero surprises. When pose `x` becomes continuous `(x, y, θ)` instead of four discrete tiles, the `for` loop in **Predict** becomes an integral `∫`, the temporary array `pred` is written `bel̄(x_t)` (\"bar\" means **before** looking at the sensor), and `1 / sum(unnorm)` is abbreviated with the Greek letter `η` (**eta**).",
        ],
      },
    ],
    sandboxPrompt:
      "In the sensor-fusion lab below — which runs a continuous Gaussian version of Bayes filtering we'll unpack next in Module 5.3 — click **Predict** three or four times in a row to watch wheel slip bloat the shaded uncertainty ring, then click **Update** to watch a landmark sighting sharpen belief back down.",
    sectionsAfterSandbox: [
      {
        heading: "Why knowing when you don't know saves hardware",
        paragraphs: [
          "Toggle **Landmark dropout** ON in the lab and click **Predict** five times. Without external sightings, the shaded region keeps ballooning outward. That growing cloud isn't a failure — it is the filter giving you a calibrated honesty report.",
          "A robot that tracks only `(x, y)` drives at full speed into a stairwell when its wheels slip. A robot tracking `bel(x_t)` sees its uncertainty cross a safety threshold, slows to a crawl, and pans its camera until a landmark locks its belief tight again.",
        ],
      },
    ],
    mathTakeaway: {
      title: "The two-step recursive Bayes filter",
      formula: "bel̄(x_t) = ∫ p(x_t | u_t, x_{t-1}) bel(x_{t-1}) dx_{t-1}   →   bel(x_t) = η · p(z_t | x_t) · bel̄(x_t)",
      explanation:
        "Predict pushes yesterday's belief through the noisy motion model (widening uncertainty); Update multiplies by sensor likelihood and divides by the total sum (η) so probabilities add to 1.",
      symbolTable: [
        { symbol: "bel(x_t)", meaning: "Updated belief (probability distribution over pose `x_t` **after** sensing)" },
        { symbol: "bel̄(x_t)", meaning: "Predicted prior belief **after** moving with `u_t`, **before** checking sensors" },
        { symbol: "u_t, z_t", meaning: "Motion command `u_t` (wheel speeds) and external sensor reading `z_t`" },
        { symbol: "|", meaning: "Read as **\"given\"** — e.g., `p(z_t | x_t)` = probability of reading `z_t` given pose `x_t`" },
        { symbol: "p(z_t | x_t)", meaning: "Sensor likelihood: how well pose `x_t` explains measurement `z_t`" },
        { symbol: "η", meaning: "Normalizer (`1 / total_sum`) ensuring the updated belief integrates to `1.0`" },
      ],
    },
    checkYourIntuition: {
      question:
        "A mobile robot sits still for `10 seconds` running only its motion prediction step (**Predict**) while its cameras and LiDAR are covered (no **Update**). What happens to its belief uncertainty?",
      options: [
        "Uncertainty shrinks toward zero because the wheels aren't turning",
        "Uncertainty stays flat or widens slightly from process noise, because no external measurement confirmed its pose",
        "Belief teleports to a single random corner with 100% certainty",
      ],
      correctIndex: 1,
      explanation:
        "Motion prediction can only preserve or widen uncertainty via process noise; only an external sensor **Update** (`p(z_t | x_t)`) injects fresh information to shrink the belief cloud.",
    },
    modernRoboticsNote:
      "End-to-end learned perception stacks increasingly output **uncertainty heatmaps** or ensemble variance alongside object poses, letting downstream planners apply this exact Bayesian caution when cameras face glare or occlusion.",
  },

  "c5-m3": {
    moduleId: "c5-m3",
    readTime: "8 min read",
    intro:
      "Storing a fine-grained probability grid across every millimeter and angle of a 3D warehouse would eat gigabytes of RAM. In 1960, Rudolf Kálmán introduced a wonderfully pragmatic shortcut — one that ended up guiding Apollo 11 to the Moon: what if we summarize our entire belief cloud as a single **Gaussian bell curve**?",
    sectionsBeforeSandbox: [
      {
        heading: "Start in 1D: Kalman Gain is just a smart `lerp`",
        paragraphs: [
          "Before touching a single matrix, look at how a **1D Kalman filter** fuses two uncertain numbers along a straight track. Suppose wheel odometry predicts we are at `x_pred = 10.0 m` with variance `pred_var = 0.4`, while a laser rangefinder says `z = 10.6 m` with sensor noise variance `sensor_var = 0.1`.",
          "How should we blend them? We compute a blend weight `K` (**Kalman Gain**, always between `0` and `1` in 1D) from the ratio of uncertainties, and nudge our prediction toward the **sensor surprise** `z - x_pred` (formally called the **innovation** — how far the sensor reading differed from what we expected):",
        ],
        codeSnippet: {
          language: "python",
          caption: "1D scalar Kalman update is literally an uncertainty-weighted lerp!",
          code: `# pred_var = 0.4 (shaky wheels), sensor_var = 0.1 (crisp laser)
K = pred_var / (pred_var + sensor_var)   # K = 0.4 / 0.5 = 0.80 -> trust laser 80%!
surprise = z - x_pred                    # innovation: what the sensor caught
x_new = x_pred + K * surprise            # weighted blend between prediction & z
var_new = (1.0 - K) * pred_var           # fused variance shrinks to 0.08!`,
        },
        bullets: [
          "If the sensor is super crisp (`sensor_var → 0`), `K → 1`: snap straight onto the measurement `z`.",
          "If the lens is smeared with mud (`sensor_var` huge), `K → 0`: ignore the wild sensor surprise and ride the motion prediction.",
        ],
      },
      {
        heading: "Upgrading to 2D ovals and curved paths (EKF)",
        paragraphs: [
          "Moving from a 1D rail to a 2D floor `(x, y, θ)` keeps the exact same logic and swaps scalars for small `3×3` matrices. Our Gaussian bell curve is now defined by its center `x` plus a **covariance matrix** `P`, which encodes the width, length, and tilt of a `2σ` **ellipse** (the `~95%` confidence ring drawn in the visualizer below). **Process noise** `Q` describes how much wheel slip inflates `P` during Predict, while **measurement noise** `R` describes how jittery our **range-bearing beacon** (a landmark sensor measuring distance + angle) is during Update.",
          "One wrinkle: real robots steer along curves (`sin θ`, `cos θ`), and beacon angles use `atan2`. Pushing an oval through a nonlinear curve bends it slightly. The **Extended Kalman Filter (EKF)** handles this cleanly by taking local first-derivative matrices — **Jacobians** `F` (motion) and `H` (sensor), just like Course 2! — to linearize around our current pose at every tick.",
        ],
      },
    ],
    sandboxPrompt:
      "Click **Step Both** several times in the EKF Sensor Fusion Lab below to follow the curved loop, then drag **Process Noise (Q)** and **Measurement Noise (R)**. Watch how Kalman Gain `K` shifts trust between wheels and beacons while the `2σ` (`95%`) confidence ellipse stretches and snaps tight.",
    sectionsAfterSandbox: [
      {
        heading: "The EKF's superpower — and its single-peak blind spot",
        paragraphs: [
          "Because a `3×3` EKF only multiplies tiny matrices, it runs effortlessly at `500+ Hz` on a microcontroller and tracks subtle cross-correlations (like realizing lateral beacon drift actually came from a `3°` heading mistake).",
          "Its one big limitation is baked right into the Gaussian assumption: a bell curve is strictly **unimodal** (single-peaked). If your robot powers up with zero clue whether it's parked in Wing A or an identical twin Wing B, a single ellipse tries to average both wings and places its mean inside a concrete wall. Handling multi-peaked ambiguity takes us straight to particle filters in Module 5.4.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Extended Kalman Filter (EKF) covariance & state update",
      formula: "P̄ = F P Fᵀ + Q   |   K = P̄ Hᵀ (H P̄ Hᵀ + R)⁻¹   |   x = x̄ + K (z − h(x̄))",
      explanation:
        "Even in matrix form, K = P̄ Hᵀ (H P̄ Hᵀ + R)⁻¹ is the exact multi-dimensional twin of pred_var / (pred_var + sensor_var), scaling the sensor surprise (z − h(x̄)).",
      symbolTable: [
        { symbol: "P, P̄", meaning: "Pose uncertainty covariance matrix (`3×3`) after last update (`P`) and after motion prediction (`P̄`)" },
        { symbol: "F, H", meaning: "Local Jacobian matrices linearizing curved motion (`F`) and nonlinear beacon sensing (`H`)" },
        { symbol: "Q, R", meaning: "Process noise covariance `Q` (wheel/IMU slip) and measurement noise covariance `R` (sensor jitter)" },
        { symbol: "z − h(x̄)", meaning: "**Sensor surprise (innovation)**: actual beacon reading `z` minus expected reading `h(x̄)`" },
        { symbol: "K", meaning: "**Kalman Gain** matrix deciding how strongly each state variable trusts the sensor surprise" },
      ],
    },
    checkYourIntuition: {
      question:
        "Steam fogs up your robot's laser beacon sensor, making its measurement noise covariance `R` ten times larger than normal. How does the EKF respond automatically?",
      options: [
        "Kalman Gain `K` shrinks closer to zero, leaning on motion prediction and shrugging off wild laser spikes",
        "Kalman Gain `K` jumps toward `1.0` to trust the foggy laser even more",
        "The covariance matrix `P` resets to all zeros",
      ],
      correctIndex: 0,
      explanation:
        "Because `R` sits in the denominator `(H P̄ Hᵀ + R)⁻¹`, inflating `R` shrinks `K` toward zero — just like `pred_var / (pred_var + sensor_var)` in 1D.",
    },
    modernRoboticsNote:
      "**Error-State EKFs (ES-EKF)** run at `400–1,000 Hz` inside virtually every flight controller (PX4, ArduPilot), quadruped state estimator, and AR headset to fuse IMU, joint/wheel encoders, and vision.",
  },

  "c5-m4": {
    moduleId: "c5-m4",
    readTime: "7 min read",
    intro:
      "Imagine waking up from a nap on a train and looking out the window at a generic brick station platform. Until the train rolls past a town sign, you might hold three completely separate guesses for where you are along the line. Solving **global localization** (figuring out where you are across an entire building from scratch) requires a **multimodal** belief — a probability distribution with multiple separate peaks, like two equally plausible hallways.",
    sectionsBeforeSandbox: [
      {
        heading: "Why it's called Monte Carlo: swarms of concrete guesses",
        paragraphs: [
          "Physicists working at Los Alamos in the 1940s nicknamed randomized simulation methods **Monte Carlo** after the famous Monaco casino, because they replaced impossible analytical integrals with thousands of random dice rolls. **Monte Carlo Localization (MCL)** — better known as a **particle filter** — brings that exact trick to robotics.",
          "Instead of forcing belief into one Gaussian oval, we maintain a Python array of `N` concrete pose guesses called **particles**: `particles = [(x₀, y₀, θ₀), ...]`. Each particle is one plain hypothesis saying, \"Maybe the robot is standing right here, facing this angle.\" When the wheels drive `0.5 m` forward, we step every particle forward `0.5 m` plus a random draw of wheel-slip noise.",
        ],
      },
      {
        heading: "Scoring scans and resampling like `random.choices`",
        paragraphs: [
          "Next comes the reality check. When the robot's 2D LiDAR measures wall distances around it, we score every particle `i` by asking: if the robot really stood at `particles[i]`, how closely would simulated raycasts match the real scan? Good matches earn high **importance weights** `w[i]`; particles staring at a wall while the real robot sees open hallway drop near zero.",
          "Then we run **importance resampling** — which in code is literally a weighted lottery draw (`random.choices`) that duplicates accurate particles and lets bad guesses die out. Better yet, sprinkling `5%` fresh random particles across the map solves the **kidnapped robot problem** (someone picking up a localized robot and carrying it to a totally different room):",
        ],
        codeSnippet: {
          language: "python",
          caption: "One full Particle Filter cycle in pure Python",
          code: `# 1. Move every particle with noisy wheel odometry
particles = [move_with_noise(p, cmd) for p in particles]

# 2. Score each particle against the real LiDAR scan & normalize weights
weights = [scan_likelihood(lidar_scan, p, floorplan) for p in particles]
w_norm = [w / sum(weights) for w in weights]

# 3. Importance resampling: high-weight clusters multiply, duds vanish!
particles = random.choices(particles, weights=w_norm, k=len(particles))`,
        },
      },
    ],
    sandboxPrompt:
      "Click **Move + Sense** and **Resample** in the symmetric two-corridor floorplan below. Watch the `80` particles split cleanly into **two multimodal clusters** down the twin hallways until an asymmetric alcove breaks the tie — then hit **Kidnap Robot** to watch random particle injection recover from a surprise teleport!",
    sectionsAfterSandbox: [
      {
        heading: "Sanity-checking `N_eff` (Effective Sample Size)",
        paragraphs: [
          "Resampling on every single millisecond can prematurely wipe out diversity when nothing new was seen, so smart filters watch **Effective Sample Size** (`N_eff = 1 / Σ w̃ᵢ²`) to count how many particles actually carry meaningful weight.",
          "Try a quick 2-particle mental check to see why `1 / Σ w̃ᵢ²` works so cleanly: if two particles share equal weight `[0.5, 0.5]`, then `1 / (0.5² + 0.5²) = 1 / 0.5 = 2` active guesses. If one particle hogs all the weight `[1.0, 0.0]`, then `1 / (1.0² + 0.0²) = 1` — telling you the rest of your array is dead weight and it is time to resample (typically whenever `N_eff < N / 2`).",
        ],
      },
    ],
    mathTakeaway: {
      title: "Particle importance weighting and Effective Sample Size",
      formula: "w_t^(i) ∝ p(z_t | x_t^(i))     |     N_eff = 1 / Σ (w̃_t^(i))²",
      explanation:
        "Superscript (i) means array index particles[i] — NOT raising to a power! Each particle's weight grows proportional to (∝) how well its pose explains scan z_t, and N_eff tracks how many live hypotheses remain.",
      symbolTable: [
        { symbol: "x_t^(i)", meaning: "Pose hypothesis of the `i`-th particle (`particles[i]`, not an exponent!)" },
        { symbol: "∝", meaning: "**Proportional to** — equal up to dividing by the sum of all weights" },
        { symbol: "w_t^(i), w̃_t^(i)", meaning: "Raw importance weight `w` and normalized weight `w̃` (where `Σ w̃ = 1.0`)" },
        { symbol: "N_eff", meaning: "Effective number of active particles (`N` when equal, `1` when collapsed to one dot)" },
      ],
    },
    checkYourIntuition: {
      question:
        "Why does a particle filter succeed where a standard single-Gaussian EKF fails when a robot boots up in a building with four identical-looking elevator lobbies?",
      options: [
        "A particle cloud is multimodal — it can maintain four separate clusters simultaneously until unique room features break the tie",
        "Particle filters never require a floorplan or LiDAR sensor",
        "Particles run without any random numbers",
      ],
      correctIndex: 0,
      explanation:
        "Global localization across symmetric spaces produces multimodal uncertainty. Separate clusters of particles track all four lobbies in parallel until seeing a distinct doorway collapses the cloud onto the true floor.",
    },
    modernRoboticsNote:
      "The open-source **AMCL (Adaptive Monte Carlo Localization)** package in ROS 2 still drives thousands of hospital tugs and factory carts every day, shrinking from `2,000` particles at boot down to `150` once locked in.",
  },

  "c5-m5": {
    moduleId: "c5-m5",
    readTime: "8 min read",
    intro:
      "Every filter in Modules 5.2 through 5.4 relied on a quiet favor: someone handed the robot a finished map before the shift started. Roll a robot into a brand-new apartment, a construction site, or a lunar lava tube, and nobody has a blueprint. You have to sketch the map while simultaneously figuring out where you stand on that sketch — **Simultaneous Localization and Mapping (SLAM)**.",
    sectionsBeforeSandbox: [
      {
        heading: "Pose graphs as a chain of stiff and stretchy rubber bands",
        paragraphs: [
          "At first glance, SLAM sounds like a hopeless chicken-and-egg loop: drifting odometry warps the walls you draw, and warped walls ruin localization. Modern **GraphSLAM** untangles this by keeping a bread-crumb trail of past robot poses (`x₀, x₁, x₂, ...`) as nodes in a **pose graph**.",
          "If you've ever played with a **D3 force-directed network graph** in JavaScript — or linked paperclips together with **rubber bands** — you already have the exact physical intuition for **pose graph relaxation**. Each sequential odometry step (`xᵢ → xᵢ₊₁`) is a slightly stretchy rubber band saying \"I think I drove `1.0 m` north.\" As long as you drive down an open hallway, small stretches accumulate unnoticed. The magic happens at **loop closure**: when your camera or LiDAR recognizes a landmark from ten minutes ago (like returning to the front door) and snaps a stiff, high-confidence rubber band directly from your newest pose `xₙ` back onto `x₀`!",
        ],
        bullets: [
          "**SLAM front-end:** matches consecutive LiDAR/camera scans and spots loop closures (\"hey, that's the lobby pillars from step `0`!\").",
          "**SLAM back-end:** lets the whole rubber-band network spring into minimum-energy balance via nonlinear least-squares.",
          "**Factor graphs & bundle adjustment:** extend this exact spring-network solver to 3D (**bundle adjustment** jointly refines 3D camera poses and thousands of 3D landmark points at once).",
        ],
      },
    ],
    sandboxPrompt:
      "Open the companion Python notebook (`05_slam_pose_graph_loop_closure.py`) below to trace a drifting robot around a square hallway, fire a loop-closure link, and watch least-squares pose graph relaxation snap the double-drawn walls into one crisp floorplan.",
    sectionsAfterSandbox: [
      {
        heading: "Tracing a 4-step numerical loop closure by hand",
        paragraphs: [
          "Let's make pose graph relaxation completely concrete with four straight segments along a loop that starts and ends at the front door (`0.0 m`). Suppose wheel slip adds `+0.3 m` of drift on each of the four legs, so after `4` legs your raw odometry poses sit at `[0.0, 1.3, 2.6, 3.9, 5.2]` — missing the true front door at `4.0 m` by a glaring `1.2 m` **gap**!",
          "The instant the robot recognizes the front door (`x₄ ≈ x₀ + 4.0` around the loop), we don't just teleport `x₄` backward by `1.2 m` and tear a `1.2 m` rip between `x₃` and `x₄`. Instead, minimizing total spring energy distributes the `1.2 m` error evenly across all four odometry rubber bands — subtracting `0.3 m` **per step** so the corrected trail relaxes smoothly onto `[0.0, 1.0, 2.0, 3.0, 4.0]`:",
        ],
        codeSnippet: {
          language: "python",
          caption: "Distributing a 1.2 m loop-closure gap evenly across 4 odometry edges",
          code: `poses = [0.0, 1.3, 2.6, 3.9, 5.2]   # +0.3 m drift per leg -> 1.2 m gap vs 4.0!
loop_error = poses[-1] - 4.0        # +1.2 m discrepancy spotted at front door
n_edges = len(poses) - 1            # 4 equal-stiffness odometry rubber bands

# Relaxing equal-weight springs spreads the 1.2 m fix as 0.3 m per step:
relaxed = [round(p - (i / n_edges) * loop_error, 2) for i, p in enumerate(poses)]
# relaxed -> [0.0, 1.0, 2.0, 3.0, 4.0]  (every hallway wall aligns cleanly!)`,
        },
      },
    ],
    mathTakeaway: {
      title: "Pose graph least-squares relaxation",
      formula: "x* = argmin_x  Σ ‖ e_odom(xᵢ, xᵢ₊₁) ‖²_Ω  +  Σ ‖ e_loop(xᵢ, xⱼ) ‖²_Ω_loop",
      explanation:
        "Think of squared errors weighted by Ω as Hooke's spring energy (½ k Δx²): the optimizer adjusts all past poses x simultaneously until total tension across odometry and loop-closure springs hits its minimum.",
      symbolTable: [
        { symbol: "x*", meaning: "Globally consistent trajectory `[x₀, x₁, ..., xₙ]` after relaxation" },
        { symbol: "argmin_x", meaning: "\"Find the set of poses `x` that makes total spring tension as small as possible\"" },
        { symbol: "e_odom(xᵢ, xᵢ₊₁)", meaning: "Disagreement between two consecutive poses and the wheel/IMU odometry edge" },
        { symbol: "e_loop(xᵢ, xⱼ)", meaning: "Disagreement on a **loop closure** linking pose `xⱼ` back to earlier pose `xᵢ`" },
        { symbol: "Ω, Ω_loop", meaning: "Information matrices (spring stiffness / sensor confidence weights; inverse of covariance)" },
      ],
    },
    checkYourIntuition: {
      question:
        "A mapping robot drives around a square courtyard and notices its newly drawn lobby misses its starting lobby by `1.2 m`. What happens when the SLAM back-end adds a validated loop-closure constraint?",
      options: [
        "Only the final pose snaps back `1.2 m`, leaving a jagged tear in the fourth corridor",
        "Pose graph optimization relaxes the entire chain of poses, distributing the `1.2 m` correction smoothly around the courtyard",
        "The robot throws away its sensor history and reboots",
      ],
      correctIndex: 1,
      explanation:
        "Because every pose is connected to its neighbors by odometry springs, pulling the final pose onto the start smoothly distributes the `1.2 m` correction across the whole loop.",
    },
    modernRoboticsNote:
      "Factor-graph solvers like **GTSAM**, **Ceres**, **g2o**, and **RTAB-Map** run inside robot vacuums, autonomous drones, and mixed-reality headsets — relaxing thousands of poses in milliseconds whenever you walk back into a room.",
  },
};

export function getCourse5Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_5_LESSONS[moduleId];
}
