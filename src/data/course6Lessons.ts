import type { LessonContent } from "./lessonTypes";

export const COURSE_6_LESSONS: Record<string, LessonContent> = {
  "c6-m1": {
    moduleId: "c6-m1",
    readTime: "8 min read",
    intro:
      "When you watch a video of a robot folding laundry or stepping across rubble, it is tempting to assume one giant neural network is running the entire machine from raw camera pixels down to motor currents. In practice, real robot stacks almost never look like that — they pair a learned **policy** (in robot learning, a policy is simply the decision function `policy(observation) -> action`, usually a neural network) with the exact classical kinematics and controllers you built in Courses 1–5.",
    sectionsBeforeSandbox: [
      {
        heading: "Typed microservices vs. monoliths: why `BoxPose3D` breaks on laundry",
        paragraphs: [
          "For decades, robotics teams organized code just like **strictly typed microservices** in a classical **Sense–Plan–Act** pipeline: Perception detects objects and emits a clean JSON struct like `BoxPose3D { x, y, z, yaw }`, Planning computes a collision-free path, and Control tracks it. When parts are rigid boxes on a bright conveyor belt, that separation is wonderful — you can unit-test every stage independently.",
          "Now drop a crumpled towel, a transparent plastic bag, or a pile of tangled USB cables onto the table. What is the single `BoxPose3D` of a crumpled towel? The strict interface breaks down immediately: if Perception misjudges a shiny mug rim by `3 cm`, Planning dutifully plots a mathematically optimal path into empty air.",
        ],
      },
      {
        heading: "Why real robots settle on a two-speed hybrid stack",
        paragraphs: [
          "**End-to-end learning** swings toward a single monolith: train a policy from camera images straight to actions so perception learns to notice whatever visual features actually help grasp the towel. Yet going `100%` end-to-end all the way to raw `1,000 Hz` motor currents throws away decades of rock-solid physics engineering — nobody wants a neural network learning joint limits by snapping an aluminum wrist.",
          "Modern production robots combine the best of both worlds in a **hybrid API stack**: an AI policy handles messy visual judgment at `20–50 Hz`, while a deterministic `1,000 Hz` classical controller handles inverse kinematics, clamping, and spring-damper safety underneath:",
        ],
        codeSnippet: {
          language: "typescript",
          caption: "Hybrid two-speed stack: 20 Hz neural policy feeding a 1,000 Hz classical safety loop",
          code: `// Outer AI loop (20 Hz): messy camera pixels -> small hand nudge
const deltaX = clampWorkspace(policy.predict(cameraRgb, q));
const qTarget = clampJointLimits(solveIK(fk(q).add(deltaX)));

// Inner classical loop (1,000 Hz): Course 4 PD + gravity compensation
const torque = add(gravityTorque(q), pdStep(qTarget, q, qVel));`,
        },
      },
    ],
    sandboxPrompt:
      "Compare the three architectures in the failure-mode walkthrough below — specifically when **room lighting suddenly dims** or **an arm nears a hard joint limit** — then open `01_modular_vs_end_to_end_learning.py` to test perception noise and safety clamps in code.",
    sectionsAfterSandbox: [
      {
        heading: "Side-by-side: dimmed lights and hard joint limits",
        paragraphs: [
          "To see why almost every serious robotics lab lands on the hybrid middle ground, walk through what happens to all three architectures under two everyday lab surprises — **room lighting suddenly dimming** at dusk, and the **elbow nearing a hard mechanical joint limit**:",
        ],
        bullets: [
          "**Classical Sense–Plan–Act:** Under dimmed lighting, the rigid `BoxPose3D` detector loses an edge and outputs a stale or `4 cm`-off coordinate, so the planner confidently grasps thin air. Near a **hard joint limit**, however, its analytical IK and trajectory limits stop cleanly with zero drama.",
          "**Pure raw-torque end-to-end network:** Trained across varied lighting, its visual layers often shrug off dimmed lights and still spot the mug's silhouette — yet near a **hard joint limit**, an unguarded torque network can command full motor current straight into the mechanical stop if that corner of state space was sparse in training.",
          "**Hybrid hierarchical stack** (`20 Hz` policy + `1,000 Hz` IK/PD): Visual features adapt smoothly when **lighting dims**, while the deterministic kinematic clamp and `1,000 Hz` Course 4 controller refuse to cross the **hard joint limit** no matter what the neural network asks for.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Two-rate hybrid policy-to-controller composition",
      formula: "u_motor = PD_1kHz( q_ref = IK( x_eef + Δx_policy(obs_20Hz) ), q, q̇ )",
      explanation:
        "The neural policy runs at camera frame rates (20 Hz) to output safe, compact Cartesian nudges Δx, while deterministic IK and a 1,000 Hz PD loop guard hardware limits.",
      symbolTable: [
        { symbol: "obs_20Hz", meaning: "Camera images + current joint state sampled at `20 Hz`" },
        { symbol: "Δx_policy(...)", meaning: "Small 3D gripper nudge predicted by the learned neural policy" },
        { symbol: "x_eef", meaning: "Current 3D end-effector (gripper) pose from forward kinematics" },
        { symbol: "q_ref", meaning: "Joint-limit-checked reference angles solved by Inverse Kinematics (`IK`)" },
        { symbol: "u_motor", meaning: "Final `1,000 Hz` motor torque command after Course 4 PD damping" },
      ],
    },
    checkYourIntuition: {
      question:
        "Your team trains a vision policy for bin picking. Why keep a classical IK solver and `1,000 Hz` joint PD loop underneath the policy instead of letting the neural network output raw motor voltages directly?",
      options: [
        "Neural networks cannot output floating-point numbers fast enough for voltages",
        "Classical kinematics and high-rate PD loops enforce joint limits, cancel gravity, and damp motion, making learning much easier and hardware much safer",
        "Raw motor voltages only work on wheeled robots, never on arms",
      ],
      correctIndex: 1,
      explanation:
        "Letting deterministic math handle joint limits, gravity, and `1,000 Hz` damping keeps the robot safe and shrinks what the neural network has to learn down to clean task-level nudges.",
    },
    modernRoboticsNote:
      "In the companion notebook (`01_modular_vs_end_to_end_learning.py`), you'll inject camera pose jitter and test how a workspace safety clamp + `500 Hz` PD loop keeps even a noisy `20 Hz` policy smooth.",
  },

  "c6-m2": {
    moduleId: "c6-m2",
    readTime: "8 min read",
    intro:
      "Training a policy from scratch on one physical robot arm feels like watching paint dry while holding a fire extinguisher — one wild exploration command can snap a 3D-printed finger. Fast physics simulators flip that bottleneck on its head, letting you step thousands of virtual robots in parallel before risking a single real bolt.",
    sectionsBeforeSandbox: [
      {
        heading: "Vectorized physics: batched GPU arrays instead of `for` loops",
        paragraphs: [
          "Stepping one simulated robot inside a Python `for` loop on one CPU core barely runs faster than real life. Modern GPU simulators like **MuJoCo MJX** and **Isaac Lab** use **vectorized physics**: just like replacing a slow Python loop over pixels with one batched NumPy or PyTorch array operation, they pack `4,096` robots into a single tensor of shape `[4096, num_joints]` and step all `4,096` worlds in one GPU kernel.",
          "Before stepping a single world, though, you have to define the API contract around `policy(obs) -> action`: the **observation space** (the input struct/tensor passed into `policy(obs)`, such as joint angles, velocities, and camera images) and the **action space** (the output format returned by `policy(obs)`).",
        ],
      },
      {
        heading: "Compass grid vs. driver's seat: choosing an action space",
        paragraphs: [
          "Almost all modern policies output **deltas** (`Δ`) — small relative step nudges from where the robot is right now — aimed at either the joints or the **EEF** (**end-effector / gripper**). Picking **which coordinate frame** those deltas live in ties directly back to Course 1:",
          "Think about navigating a parking lot. **Base-Frame EEF deltas** are like giving compass directions from the building's front door (\"move `2 cm` North\") — intuitive, until someone rotates the table or parks from a different angle. **Wrist-Frame deltas** are like sitting in the **driver's seat** (\"steer `2 cm` forward toward what my wrist camera sees right in front of the bumper\"). If someone slides the whole table `25 cm` sideways, what the wrist camera sees relative to the fingers hasn't changed at all:",
        ],
        bullets: [
          "**Joint Space deltas** (`Δq`): nudge each motor angle directly. Zero IK needed, but tied to one arm's link lengths and fragile when objects shift across the table.",
          "**Base-Frame EEF deltas** (`Δx_base`): nudge `[Δx, Δy, Δz]` in the robot base's compass grid via IK. Smooth straight lines, though workspace shifts change global coordinates.",
          "**Wrist-Frame deltas** (`ΔT_wrist`): nudge relative to the gripper/wrist camera's own driver's seat (`T_base←eef · ΔT_wrist`), staying naturally invariant when tables or objects move.",
        ],
        codeSnippet: {
          language: "python",
          caption: "Batched GPU rollout shape + driver's-seat Wrist-Frame delta transform",
          code: `# Vectorized sim: step 4,096 robots at once with zero Python for-loops!
obs = sim.reset()                      # shape: (4096, obs_dim)
delta_wrist = policy(obs)              # shape: (4096, 6) small EEF nudges

# Driver's-seat update: apply nudge in local wrist frame, then solve IK
T_target = T_base_eef @ pose_from_delta(delta_wrist)
q_target = batched_ik(T_target)        # shape: (4096, num_joints)`,
        },
      },
    ],
    sandboxPrompt:
      "Switch between **Joint Space**, **Base Frame EEF Δ**, and **Wrist Frame Δ** in the Action Space Arena below. Drag **Table shift (m)** away from zero and toggle between `10 Hz` and `50 Hz` to see how frame choice and control rate govern both tracking accuracy and smoothness.",
    sectionsAfterSandbox: [
      {
        heading: "What the arena reveals about control rate and frames",
        paragraphs: [
          "Drop **Policy frequency** from `50 Hz` down to `10 Hz` first: because each AI nudge is held for a full `100 ms` before the next camera check, curved paths turn into chunky stair-steps. Bumping the rate up to `50 Hz` makes those deltas short and silky.",
          "Next, slide **Table shift** out to `0.25 m`: **Joint Space** replays memorized joint angles into empty air, whereas **Wrist Frame Δ** rides along with the local view from the gripper and lands cleanly on target — giving you generalization from pure Course 1 geometry before collecting a single extra training demo.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Mapping Joint vs. Wrist-Frame policy deltas to motor targets",
      formula: "q_target = q + Δq   (Joint)     |     q_target = IK( T_base←eef · ΔT_wrist )   (Wrist Δ)",
      explanation:
        "Right-multiplying T_base←eef by ΔT_wrist applies the policy's small nudge in the gripper's own local driver's-seat frame before IK and a Course 4 PD loop move the joints.",
      symbolTable: [
        { symbol: "q, Δq", meaning: "Current joint angle vector `q` and small relative joint nudge `Δq`" },
        { symbol: "T_base←eef", meaning: "Current `4×4` homogeneous transform of the gripper (`EEF`) in the base frame" },
        { symbol: "ΔT_wrist", meaning: "Small `4×4` relative motion nudge expressed in the wrist/gripper's local frame" },
        { symbol: "q_target", meaning: "Target joint angles passed down to the `1,000 Hz` joint PD controller" },
      ],
    },
    checkYourIntuition: {
      question:
        "You train a mug-grasping policy using a wrist-mounted camera, and the next morning someone rolls the workbench `25 cm` to the left. Which action space keeps working best without retraining?",
      options: [
        "Absolute joint angles memorized at the old workbench position",
        "Wrist-frame end-effector deltas (`ΔT_wrist`) relative to the gripper",
        "Fixed open-loop motor torque scripts timed by a stopwatch",
      ],
      correctIndex: 1,
      explanation:
        "Wrist-frame deltas express motion from the gripper and wrist camera's own point of view (`driver's seat`), so sliding the workbench leaves the local camera-to-action mapping unchanged.",
    },
    modernRoboticsNote:
      "Modern **VLA** (**Vision-Language-Action**, multimodal AI models turning images + text into robot moves) and **teleoperation** (human remote-control) stacks almost universally output `20–50 Hz` wrist- or EEF-delta chunks into a damped IK/PD controller.",
  },

  "c6-m3": {
    moduleId: "c6-m3",
    readTime: "8 min read",
    intro:
      "Try writing an equation that scores how neatly a towel is folded or how gently a ripe strawberry is picked, and you'll spend weeks fighting edge cases. Often the most human way to teach a robot a dexterous skill is **teleoperation** (a human remote-controlling the robot to record training demos) — often using a **leader-follower rig** (a lightweight twin puppet arm moved by a human operator's hands while the robot mirrors every joint).",
    sectionsBeforeSandbox: [
      {
        heading: "Behavior Cloning, rollouts, and the covariate shift snowball",
        paragraphs: [
          "**Behavior Cloning (BC)** turns human demos into standard **supervised regression** (curve-fitting inputs `X` to continuous targets `Y`): record thousands of `(observation, human_action)` pairs and train a policy `π_BC` to predict what the human did in each state.",
          "Everything looks great on validation loss until you run a live **rollout** (a start-to-finish test run on the robot). Suppose a tiny motor hiccup nudges the gripper `3 mm` left of any path the human ever demonstrated. That drift into unfamiliar states outside the training set is called **covariate shift**. Because `π_BC` never saw a recovery from `3 mm` off-track, it makes a slightly worse mistake — drifting `8 mm`, then `20 mm`, until errors snowball quadratically (`O(ε · T²)`) right off the table.",
        ],
      },
      {
        heading: "Why MSE drives into obstacles — and how Chunking + Diffusion fix it",
        paragraphs: [
          "Naive Behavior Cloning also hits a mathematical trap whenever humans demonstrate two equally valid ways around an obstacle (say, steering `+0.2` left around a mug on half the demos and `-0.2` right on the other half). Training with **MSE (Mean Squared Error)** — the standard curve-fitting loss that minimizes squared distance `(a_pred − a_demo)²` to training actions — mathematically forces the network to output the **arithmetic mean** of those two paths (`0.0`), driving straight into the mug!",
          "Two breakthroughs rescued **bimanual** (two-armed) imitation learning from covariate shift and MSE averaging:",
        ],
        bullets: [
          "**Action Chunking** (`ACT`): just like **streaming audio/video buffers** download `2-second` chunks of frames instead of stuttering one sample at a time, the policy predicts the next `H = 16–50` action steps in one shot — cutting jerky hesitation and shrinking decision steps from `T` down to `T / H`.",
          "**Diffusion Policies:** inspired by **AI image generators** (like Stable Diffusion turning random TV static into one crisp photo), the policy starts from random trajectory noise and iteratively denoises it into **one clean path** (either cleanly left **or** cleanly right, never the destructive average).",
        ],
        codeSnippet: {
          language: "python",
          caption: "Why MSE averages two valid paths into a crash vs. multimodal sampling",
          code: `left_demos  = [+0.20, +0.20, +0.20]   # steer +0.2 rad left of the mug
right_demos = [-0.20, -0.20, -0.20]   # steer -0.2 rad right of the mug
all_demos   = left_demos + right_demos

# Minimizing Mean Squared Error (MSE) predicts the exact mean:
mse_action = sum(all_demos) / len(all_demos)  # 0.00 rad -> drives into the mug!`,
        },
      },
    ],
    sandboxPrompt:
      "Open the companion notebook (`03_imitation_learning_behavior_cloning.py`) below to watch a plain MSE policy average left/right demos straight into an obstacle, then switch on multi-step action chunking and multimodal selection to steer cleanly around it.",
    sectionsAfterSandbox: [
      {
        heading: "What makes a teleoperation dataset worth its weight in gold",
        paragraphs: [
          "Even the best Diffusion Policy can only imitate behaviors covered by its demos. If you record `50` spotless picks with the mug dead-center under bright studio lamps, the robot will still stall when someone sets the mug near the edge.",
          "Experienced teleoperators deliberately randomize starting poses, toss clutter onto the table, and record short **recovery nudges** — purposely letting the gripper start slightly off-center and guiding it back — so the policy actually sees how to recover from small mistakes.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Compounding Behavior Cloning error vs. Action Chunking",
      formula: "E[J(π_BC)] ≤ O(ε · T²)     →     chunking horizon H cuts effective steps to T / H",
      explanation:
        "Because each small error ε pushes the robot into unfamiliar states (covariate shift), total trajectory cost grows with T². Predicting H-step chunks slashes compounding steps.",
      symbolTable: [
        { symbol: "π_BC", meaning: "Behavior Cloning policy trained by supervised learning on human demos" },
        { symbol: "E[J(π_BC)]", meaning: "Expected cumulative mistake / cost across a full test rollout" },
        { symbol: "ε", meaning: "Average single-step prediction error (`epsilon`) on states seen in training" },
        { symbol: "T", meaning: "Total number of control steps in an episode (e.g., `500` ticks)" },
        { symbol: "H", meaning: "Action chunk length (e.g., predicting `H = 25` future steps per inference)" },
      ],
    },
    checkYourIntuition: {
      question:
        "In half your teleoperation demos you reach left around a water bottle; in the other half you reach right. What happens if you train a plain **MSE (Mean Squared Error)** regression Behavior Cloning policy on those demos?",
      options: [
        "It cleanly flips a coin and picks left or right on each episode",
        "It outputs the average of left and right, steering straight into the water bottle",
        "It refuses to move until you add a reinforcement learning reward",
      ],
      correctIndex: 1,
      explanation:
        "Minimizing Mean Squared Error (`MSE`) converges to the conditional mean of all demonstrated actions at that state — and the average of `+left` and `−right` goes straight through the center obstacle.",
    },
    modernRoboticsNote:
      "Systems like **ALOHA / ACT** and **Diffusion Policy** pair multi-step action chunks with **temporal ensembling** (smoothly blending overlapping predicted chunks with exponential weights so transitions never jerk at chunk boundaries).",
  },

  "c6-m4": {
    moduleId: "c6-m4",
    readTime: "8 min read",
    intro:
      "Imitation learning shines when a human can puppeteer the task calmly, yet no human on Earth can simultaneously wiggle `12` leg motors at `50 Hz` to keep a quadruped upright on icy stairs. When a skill demands reflexes faster than human hands, **Reinforcement Learning (RL)** lets the robot discover control strategies through millions of simulated trials.",
    sectionsBeforeSandbox: [
      {
        heading: "\"Hotter / Colder\" vs. Goodhart's Law in reward design",
        paragraphs: [
          "In RL, after every action the simulator hands the policy a scalar **step reward** (`r_t`) — a single instant score for that `20 ms` tick. Across a whole run, the agent tries to maximize its discounted **episode return** (the total score accumulated across a whole run), weighted by a **discount factor** `γ` (**gamma**) — a `0.95–0.99` patience multiplier making immediate rewards count slightly more than distant ones.",
          "Think about the childhood game **\"Hotter / Colder.\"** Only saying \"You found it!\" at the exact hiding spot is a **sparse reward** — clean and honest, except a random beginner wandering a big house almost never stumbles onto the prize to learn anything. Calling out \"warmer... warmer... colder!\" on every step is a **dense shaping reward** (`−w_dist · distance`). Dense hints make learning `100×` faster, until you bump into **Goodhart's Law / Software KPI Gaming**: just like paying engineers per lines of code produces bloated files instead of working apps, RL ruthlessly exploits every loophole in your formula! Forget smoothness penalties and motors chatter violently; set the energy penalty too high and the robot learns to play dead so it pays zero energy tax.",
        ],
      },
      {
        heading: "How PPO learns calmly across thousands of parallel robots",
        paragraphs: [
          "Most deployed locomotion policies are trained with **Proximal Policy Optimization (PPO)** in three calm, repeatable beats: **(1) Rollout collection** — let `4,096` simulated robots try the current policy for a couple seconds; **(2) Advantage estimation** — score each move by asking \"did this action earn a better return than our usual average from this state?\"; and **(3) Clipped cautious update** — nudge network weights toward positive-advantage moves while **clipping** how far the policy is allowed to change in a single update so one lucky batch never wrecks an already working walk.",
          "Translating the textbook reward formula into Python is completely straightforward — `‖v‖` is just Euclidean vector length (`np.linalg.norm`), and the indicator `𝟙[success]` is literally `1.0 if at_goal else 0.0`:",
        ],
        codeSnippet: {
          language: "python",
          caption: "Shaped step reward in Python: progress + goal bonus - effort & jerk",
          code: `dist = np.linalg.norm(pos - goal_pos)            # ||p_t - p_goal||
at_goal = 1.0 if dist < 0.03 else 0.0            # 1[success] indicator
effort = np.sum(action ** 2)                     # ||a_t||^2 torque/energy cost
jerk   = np.sum((action - prev_action) ** 2)     # ||a_t - a_{t-1}||^2 chatter cost

reward = -w_dist * dist + r_goal * at_goal - w_act * effort - w_rate * jerk`,
        },
      },
    ],
    sandboxPrompt:
      "Tune the **Dense distance weight**, **Sparse goal bonus**, **Energy / action penalty**, and **Discount factor** `γ` sliders in the Reward Shaping Lab below. Watch the reward landscape and rollout trajectory flip between **Clean Reach**, **Lazy / Reward Hacking**, and **Overshoot / Oscillating**.",
    sectionsAfterSandbox: [
      {
        heading: "Checking action-rate chatter before touching real gearboxes",
        paragraphs: [
          "Crank the **Energy / action penalty** way up in the lab first: notice how the robot parks near its starting spot because doing nothing beats paying the movement tax! Now drop the penalty to zero and boost goal weights: the trajectory sprints in and rings wildly across the goal.",
          "Before deploying any sim-trained RL policy onto real motors, robotics engineers check **action-rate norms** (`‖a_t − a_{t−1}‖²`) just as closely as episode return. A gait that scores `99%` in sim by hammering commands from `+1` to `−1` every `20 ms` will shake real bolts loose in under a minute.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Shaped RL step reward with actuator smoothness penalties",
      formula: "r_t = −w_dist · ‖p_t − p_goal‖ + R_goal · 𝟙[success] − w_act · ‖a_t‖² − w_rate · ‖a_t − a_{t−1}‖²",
      explanation:
        "Dense distance hints (" + "\"warmer/colder\"" + ") and the sparse goal bonus pull the robot to the target, while effort and frame-to-frame rate penalties keep real actuators cool and quiet.",
      symbolTable: [
        { symbol: "r_t", meaning: "Scalar step reward earned on control tick `t` (summed with discount `γ` for episode return)" },
        { symbol: "‖p_t − p_goal‖", meaning: "Euclidean 3D distance (`np.linalg.norm`) between current position `p_t` and goal" },
        { symbol: "𝟙[success]", meaning: "Boolean indicator: `1.0` when inside the goal tolerance, `0.0` otherwise" },
        { symbol: "‖a_t‖²", meaning: "Squared action magnitude — penalizes excessive motor torque / battery drain" },
        { symbol: "‖a_t − a_{t−1}‖²", meaning: "Squared jump from last tick's action — suppresses high-frequency motor buzz" },
      ],
    },
    checkYourIntuition: {
      question:
        "During RL training, your quadruped achieves a surprisingly high episode return by standing completely frozen in place instead of trotting forward. Which reward bug is most likely happening?",
      options: [
        "Energy/torque penalties (or per-step 'staying alive' bonuses) outweigh the forward progress reward, making standing still the highest-scoring loophole",
        "The discount factor `γ` was set to `0.99` instead of `1.00`",
        "GPU vectorization ran `4,096` robots instead of `1`",
      ],
      correctIndex: 0,
      explanation:
        "Goodhart's Law in action: when moving costs more in action penalties than it earns in progress reward (or standing still collects free survival points), freezing in place is mathematically optimal.",
    },
    modernRoboticsNote:
      "Production locomotion frameworks like **Isaac Lab** tune 6–10 reward terms via **ablation** studies (removing or changing one reward term at a time to verify what each weight actually contributes before hardware deployment).",
  },

  "c6-m5": {
    moduleId: "c6-m5",
    readTime: "8 min read",
    intro:
      "Shipping a policy trained in one clean simulator straight onto real hardware feels just like watching code pass `100%` of `localhost` **unit-test mocks** (`0 ms` network lag, clean JSON) and immediately crash in production. Simulators use **idealized textbook friction**, exact CAD weights, and instant array reads; real tile floors collect dust, grippers wear down, and USB buses lag by `35 ms`.",
    sectionsBeforeSandbox: [
      {
        heading: "Domain Randomization is chaos engineering for physics",
        paragraphs: [
          "A **Nominal Policy** — a policy trained only in one fixed, idealized default simulator with zero randomization — overfits to that single polite world. Drop floor grip by `40%` or add `35 ms` of camera-to-motor delay, and its aggressive gains slip and oscillate.",
          "**Domain Randomization (DR)** brings **production chaos engineering and fuzz testing** to physics training. At the start of every simulated episode, we randomly scramble world parameters `ξ`: floor friction, payload mass, motor strength, sensor noise, and communication latency. Better yet, when we feed the policy **recurrent memory** (a short sliding window of recent observations and actions over the last `0.5 s`), it doesn't just become timid — it feels how much the arm sagged or slipped on the last ten ticks and adapts online!",
        ],
      },
      {
        heading: "Tracing one English prompt through a 3-rate VLA system",
        paragraphs: [
          "Once low-level control survives real-world messiness, **Vision-Language-Action (VLA)** models connect internet-scale visual and language understanding directly to physical dexterity. Rather than running a multi-billion-parameter language model at `1,000 Hz`, modern VLA robots split one plain-English request — say, `\"put the ceramic bowl in the sink\"` — across three cooperating clock rates:",
        ],
        bullets: [
          "`5 Hz` **Vision-Language Planner (VLM):** reads workspace cameras + `\"put the ceramic bowl in the sink\"`, locates the chipped white bowl and stainless sink, and updates high-level semantic conditioning every `200 ms`.",
          "`50 Hz` **Action-Chunk Head:** a lightweight diffusion or flow-matching transformer takes those visual-language tokens + wrist state and streams smooth `50 Hz` wrist-frame pose deltas (`ΔT_wrist`) toward the bowl rim and over the sink lip.",
          "`1,000 Hz` **Course 4 Impedance Controller:** converts those `50 Hz` targets into gentle spring-damper joint torques `τ = g(q) + J(q)ᵀ F_hand` so setting the ceramic bowl down against hard steel never chips the rim!",
        ],
        codeSnippet: {
          language: "python",
          caption: "Tracing 'put the ceramic bowl in the sink' across 5 Hz, 50 Hz, and 1,000 Hz",
          code: `# 5 Hz: VLM grounds language + scene cameras into task tokens
vlm_tokens = vlm_backbone(rgb_cams, prompt="put the ceramic bowl in the sink")

# 50 Hz: fast action head denoises a smooth chunk of wrist-frame deltas
wrist_deltas = diffusion_action_head(vlm_tokens, wrist_cam, q_history)

# 1,000 Hz: Course 4 impedance + gravity comp touches the sink gently!
tau = gravity_torque(q) + J(q).T @ (K @ (x_ref - x) - B @ x_vel)`,
        },
      },
    ],
    sandboxPrompt:
      "Scramble **Floor friction**, **Payload mass**, and **Control latency** in the Sim-to-Real Mismatch Explorer below. Toggle between the **Nominal Policy** (trained on fixed mocks) and the **Domain-Randomized Policy** (trained with physics fuzzing) to watch how latency and slip affect real tracking.",
    sectionsAfterSandbox: [
      {
        heading: "How Courses 1–6 click together into one real machine",
        paragraphs: [
          "Push **Control latency** up to `45 ms` and drop **Floor friction** to `0.5×` in the explorer: the **Nominal Policy** overshoots and skids because it expects `0 ms` delay and perfect grip, whereas the **Domain-Randomized Policy** leads its predictions ahead of the delay and caps lateral push inside available traction.",
          "Stepping back across all six courses, I hope one takeaway feels unmistakable: embodied AI didn't make classical robotics obsolete — it gave classical robotics eyes, common sense, and adaptability. Coordinate frames (Course 1), Jacobians (Course 2), collision planning (Course 3), impedance dynamics (Course 4), Bayesian state estimation (Course 5), and learned policies (Course 6) all run side by side inside every capable robot we build today.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Domain-randomized policy training across physics distribution p(ξ)",
      formula: "max_w  𝔼_{ξ ~ p(ξ)} [ ∑_t γᵗ r(s_t, a_t; ξ) ] ,   ξ = (μ_friction, m_payload, Δt_latency, ...)",
      explanation:
        "We write neural network weights as w here (avoiding θ, which stood for joint angle in Courses 1–5!). Training w to maximize average return across randomized worlds ξ builds policies that handle messy real hardware.",
      symbolTable: [
        { symbol: "w", meaning: "Trainable neural network weights of the policy (written `w` so it never collides with joint angle `θ`)" },
        { symbol: "ξ", meaning: "Randomized physics tuple (`xi`): friction, payload mass, motor delay, sensor noise" },
        { symbol: "𝔼_{ξ ~ p(ξ)}", meaning: "Average episode return across thousands of randomly fuzzed simulator worlds `ξ`" },
        { symbol: "γᵗ", meaning: "Discount factor `γ` raised to step `t` (`0.99ᵗ`), weighting near-term rewards slightly higher" },
      ],
    },
    checkYourIntuition: {
      question:
        "A **Nominal Policy** walks cleanly in simulation (`0 ms` lag), yet on the real robot its legs oscillate wildly within two seconds. Your logs reveal `35 ms` of camera-to-actuator bus latency on hardware. What is the cleanest fix?",
      options: [
        "Delete the joint encoders so the observation vector is shorter",
        "Inject randomized `0–50 ms` observation and action latency buffers during simulated training (Domain Randomization)",
        "Drop the low-level motor PD loop down to `1 Hz`",
      ],
      correctIndex: 1,
      explanation:
        "Fuzzing observation and command latency (`0–50 ms`) during training teaches the policy to anticipate realistic hardware delays instead of relying on instant `localhost` simulator reads.",
    },
    modernRoboticsNote:
      "Generalist foundation policies — such as **π₀ (pi-zero)**, **GR00T**, **Gemini Robotics**, and **OpenVLA** — follow this exact blueprint: internet-pretrained vision-language backbones paired with `50 Hz` flow-matching/diffusion action chunks and `1,000 Hz` compliant controllers.",
  },
};

export function getCourse6Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_6_LESSONS[moduleId];
}
