import type { LessonContent } from "./course1Lessons";

export const COURSE_6_LESSONS: Record<string, LessonContent> = {
  "c6-m1": {
    moduleId: "c6-m1",
    readTime: "7 min read",
    intro:
      "When you watch a video of a robot folding laundry or hopping over rubble, it's tempting to assume one giant neural network is running the whole show from camera pixels straight down to motor currents. In practice, real robot hardware almost never works like that — it looks much more like a team where learned models and classical controllers each handle what they do best.",
    sectionsBeforeSandbox: [
      {
        heading: "The classic Sense–Plan–Act pipeline (and where it breaks)",
        paragraphs: [
          "For decades, robotics teams split the problem into neat boxes: a perception module detects objects and estimates poses, a planner searches for a collision-free path through space, and a low-level controller tracks that path at hundreds of hertz. That modular split is wonderful when everything is rigid and known — you can inspect every stage, prove stability bounds, and swap out a camera without retraining your arm controller.",
          "The trouble starts when objects get squishy, shiny, or cluttered. Try writing a geometric pose estimator for a crumpled t-shirt or a pile of cables. Even a tiny mistake in perception cascades downstream: the planner trusts a bad object pose, builds a pristine trajectory into empty air, and the controller dutifully misses the grasp by three centimeters.",
        ],
      },
      {
        heading: "End-to-end learning vs. hybrid stacks",
        paragraphs: [
          "End-to-end learning flips the script by training a policy that maps sensor observations directly to actions. Because gradients flow from task success all the way back to perception, the network learns to focus only on the visual cues that actually matter for moving — say, the rim of a mug rather than its exact 3D CAD mesh.",
          "Still, going 100% end-to-end down to raw motor torques throws away decades of reliable engineering. You don't want a neural network re-discovering joint limits or fighting gravity compensation from scratch on expensive hardware. That's why modern deployments settle on hybrid hierarchical stacks:",
        ],
        bullets: [
          "Top layer (1–15 Hz): a learned policy or Vision-Language model reads images and instructions, deciding what to do next or outputting short trajectory chunks.",
          "Middle layer (20–100 Hz): inverse kinematics (Course 1) or operational-space control translates Cartesian commands into safe, singularity-aware joint targets.",
          "Bottom layer (500–1000 Hz): classical PD loops, torque limits, and collision guards keep motors smooth and stop the arm before it bends a wrist into the table.",
        ],
      },
    ],
    sandboxPrompt:
      "Module 6.1 sets up the architectural map before we dive into code. As you read the scenario below, compare how a Sense–Plan–Act stack, a pure end-to-end policy, and a hybrid hierarchy respond when lighting changes or a motor hits a joint limit.",
    sectionsAfterSandbox: [
      {
        heading: "Where classical guarantees still earn their keep",
        paragraphs: [
          "Think about driving a car with modern driver assistance. You want smart perception to spot a cyclist in dusk lighting, but you also want an ordinary, deterministic anti-lock braking loop running underneath so the wheels don't lock up on wet asphalt. Nobody wants the ABS pump to hallucinate.",
          "In robot arms and legged machines, classical kinematics, state estimation filters, and low-level impedance controllers act like that safety floor. They make the learning problem vastly easier because the policy only has to steer a well-behaved, damped machine rather than wrestling raw electrical currents.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Hybrid policy-to-controller decomposition",
      formula: "u_motor = PD_1kHz( q_ref = IK( x_eef + Δx_policy(obs_20Hz) ), q, q̇ )",
      explanation:
        "The learned policy predicts compact, high-level corrections at 10–50 Hz, while deterministic kinematics and high-rate PD loops enforce smoothness and safety.",
    },
    checkYourIntuition: {
      question:
        "Your lab builds a bin-picking robot using a learned vision policy. Why do most teams still keep a classical IK solver and 1 kHz joint PD loop underneath the policy instead of outputting raw motor voltages directly from the neural network?",
      options: [
        "Neural networks cannot output floating-point numbers fast enough for voltages",
        "Classical kinematics and high-rate PD loops handle joint limits, gravity compensation, and smooth tracking, making the policy easier to train and safer on hardware",
        "Raw motor voltages are only used on mobile robots, never on robot arms",
      ],
      correctIndex: 1,
      explanation:
        "Separating high-level visual decision making from low-level safety, kinematics, and high-frequency damping shrinks the learning search space and protects the hardware.",
    },
    modernRoboticsNote:
      "In the companion notebook for 6.1, you'll simulate a tabletop reach with perception noise and compare how cascading errors hurt a rigid modular pipeline while a closed-loop hybrid controller recovers gracefully.",
  },

  "c6-m2": {
    moduleId: "c6-m2",
    readTime: "8 min read",
    intro:
      "Training a robot policy directly on physical hardware is slow and nerve-wracking — a single bad exploration step can snap a 3D-printed finger or trip a breaker. Fast physics simulators let us trade wall-clock waiting for parallel compute, running thousands of robots at once before touching a single real screw.",
    sectionsBeforeSandbox: [
      {
        heading: "Vectorized contact simulation on GPUs",
        paragraphs: [
          "If you've ever watched one robot fail a grasp fifty times in a row, you know how painful single-threaded data collection feels. Modern simulators like MuJoCo MJX and Isaac Lab solve this by vectorizing physics: instead of stepping one robot on one CPU core, they pack 4,096 copies of the environment into GPU arrays and step all of them in lockstep.",
          "At 50,000+ simulated frames per second, an afternoon of real-world practice turns into years of robotic trial and error before your coffee gets cold. The catch is that simulation only helps if you design clean observations and pick the right action space.",
        ],
      },
      {
        heading: "Designing observations and picking an action space",
        paragraphs: [
          "A clean observation vector gives the policy everything it needs to act without tempting it to memorize irrelevant quirks. For manipulation or locomotion, that usually means joint positions, joint velocities, the previous action (so the policy knows what it just asked for), and goal offsets expressed in a local frame.",
          "Choosing the action space is just as important, and it ties directly back to Course 1 coordinate frames and Course 4 PD controllers. You're usually picking between three options:",
        ],
        bullets: [
          "Joint Space deltas: output Δq for each hinge, fed to a joint PD controller. Fast and simple, but tied to one robot geometry and sensitive to workspace shifts.",
          "Base-Frame EEF deltas: output [Δx, Δy, Δz] in the robot's base frame and let IK convert to joint angles. Cleaner paths, though world-anchored shifts still require re-aiming.",
          "Wrist-Frame deltas: express motion relative to the gripper or wrist camera ('move 2 cm toward what I see ahead'). Shifts in table position barely faze it because local geometry stays invariant.",
        ],
      },
    ],
    sandboxPrompt:
      "Switch between Joint Space, Base Frame EEF Δ, and Wrist Frame Δ in the Action Space Arena below. Slide Table shift (m) away from zero and toggle between 10 Hz and 50 Hz to watch how coordinate frames and control rate shape both error and smoothness.",
    sectionsAfterSandbox: [
      {
        heading: "Why frequency and frames show up together",
        paragraphs: [
          "Notice in the arena what happens when you drop Policy frequency from 50 Hz down to 10 Hz. Each policy command gets held constant for 100 milliseconds while the underlying PD loop keeps stepping, producing visible corner-cutting and choppy accelerations. Running the exact same policy at 50 Hz smooths out those kinks immediately.",
          "At the same time, look at the Table shift slider: Joint Space blindly replays old joint targets and misses the shifted mug by nearly the full table offset, whereas Wrist Frame Δ stays locked onto the local target relative to the gripper. Picking the right frame gives you generalization for free before you even collect extra training data.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Action space as a low-level PD target",
      formula: "q_target = q + Δq   (Joint)   |   q_target = IK(T_base←eef · ΔT_wrist)   (Wrist Δ)",
      explanation:
        "Even when policies act in Cartesian or wrist coordinates, a Course 4 joint PD controller (τ = Kp(q_target − q) − Kd q̇) ultimately drives the motors.",
    },
    checkYourIntuition: {
      question:
        "You train a tabletop wiping policy using only a wrist-mounted camera, and then someone rolls the table 25 cm to the left. Which action representation breaks the least without retraining?",
      options: [
        "Absolute joint angles recorded from the original table position",
        "Wrist-frame end-effector deltas relative to the gripper",
        "Open-loop motor torque pulses in world coordinates",
      ],
      correctIndex: 1,
      explanation:
        "Wrist-frame deltas describe motion relative to the gripper and wrist camera themselves, so translating the table leaves the local sensor-to-action relationship intact.",
    },
    modernRoboticsNote:
      "In production VLA and teleoperation stacks, policies almost never output raw torques; they output either delta joint positions or delta end-effector poses at 20–50 Hz into a damped IK/PD controller.",
  },

  "c6-m3": {
    moduleId: "c6-m3",
    readTime: "8 min read",
    intro:
      "Writing a reward function for folding a towel or pouring coffee without spilling is surprisingly hard. Often the simplest way to teach a robot a finicky skill is just to show it — guiding the arm yourself with a joystick, leader-follower rig, or VR controller, and asking a neural network to imitate your hands.",
    sectionsBeforeSandbox: [
      {
        heading: "Behavior cloning and the covariate shift trap",
        paragraphs: [
          "The most direct form of imitation learning is Behavior Cloning (BC): record pairs of (observation, expert action) during human teleoperation and train a network with supervised regression to predict the human's next move. On paper it looks just like standard image classification or curve fitting.",
          "On a real robot, naive single-step BC runs into a nasty feedback loop called compounding covariate shift. Every physical rollout has tiny execution noise. A 2-millimeter drift puts the gripper slightly outside the clean path the human demonstrated. Because the network never saw that slightly off-center state during training, its next prediction is a bit worse — which pushes it even farther off course until the gripper drifts completely off the table.",
        ],
      },
      {
        heading: "Fixing jitter and mode-averaging: Action Chunking & Diffusion",
        paragraphs: [
          "Two practical ideas turned imitation learning from a fragile lab demo into a workhorse for bimanual manipulation:",
        ],
        bullets: [
          "Action Chunking (ACT): instead of predicting just one tiny action for the next 20 ms step, predict a short sequence (chunk) of the next 16–50 steps at once. Executing chunks enforces temporal consistency, cuts out high-frequency hesitation, and slashes the number of sequential decisions where errors can compound.",
          "Diffusion Policies: suppose a human demonstrator sometimes goes left around a mug and sometimes goes right. A plain MSE regression model averages the two choices and drives straight through the middle of the mug. Diffusion policies treat action generation as iterative denoising from random noise, letting the model represent multi-modal choices cleanly and commit to one valid path.",
        ],
      },
    ],
    sandboxPrompt:
      "In Module 6.3, explore the compounding error and multimodal averaging trade-offs directly in the companion notebook — you'll step through a 2D corridor navigation demo where naive MSE averages two valid paths into an obstacle while chunked/multimodal policies pick a clean route.",
    sectionsAfterSandbox: [
      {
        heading: "Collecting demonstrations that actually generalize",
        paragraphs: [
          "Even with action chunking and diffusion, imitation learning is only as broad as the demonstrations you feed it. If all fifty demos start with the mug in the exact same square centimeter, the policy will freeze or flail the first time someone sets the mug down crooked.",
          "Good teleop datasets deliberately vary object starting poses, lighting, and clutter — and increasingly mix in recovery demos where the human gently bumps an object out of place and corrects it, teaching the policy what to do when a state is slightly messy.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Quadratic compounding error vs. action chunking",
      formula: "E[J(π_BC)] ≤ O(ε · T²)   →   chunking horizon H reduces decision steps from T to T/H",
      explanation:
        "Single-step errors ε grow quadratically over episode length T due to covariate shift; predicting H-step chunks shrinks effective horizon and smooths motion.",
    },
    checkYourIntuition: {
      question:
        "In half your teleoperation demos, you reach around the left side of a water bottle to grab a snack; in the other half, you reach around the right side. What happens if you train a plain MSE regression behavior-cloning policy on that dataset?",
      options: [
        "It randomly alternates between left and right cleanly on every episode",
        "It averages the two trajectories and steers straight into the water bottle",
        "It refuses to move until you add a sparse RL reward",
      ],
      correctIndex: 1,
      explanation:
        "Standard MSE regression outputs the conditional mean of the demonstrations. The mean of going left and going right goes straight down the center into the obstacle.",
    },
    modernRoboticsNote:
      "Modern visuomotor policies like ACT, Diffusion Policy, and Flow-Matching VLA action heads all predict multi-step action chunks rather than single frames, typically blending overlapping chunks with temporal ensembling.",
  },

  "c6-m4": {
    moduleId: "c6-m4",
    readTime: "8 min read",
    intro:
      "Imitation learning is great when a human can smoothly teleoperate the task, but nobody wants to teleoperate a 12-motor quadruped sprinting up rocky stairs at 50 Hz. For dynamic balance, locomotion, and forceful contact recovery, Reinforcement Learning (RL) lets the robot discover motor strategies we couldn't easily demonstrate by hand.",
    sectionsBeforeSandbox: [
      {
        heading: "Dense vs. sparse rewards (and the art of not breaking your robot)",
        paragraphs: [
          "If you only give a robot a +10 sparse reward when it reaches a goal, a randomly flailing policy starting two meters away will almost never stumble into the goal by luck — it gets zero learning signal. So we add dense shaping rewards, like subtracting the distance to the target on every step.",
          "Here's the catch: RL optimizers are ruthlessly literal. Whatever loophole exists in your reward formula, the policy will find it. Forget to penalize large motor torques or sudden jumps between consecutive actions, and the policy learns to vibrate violently at 50 Hz or fling itself forward using unrealistic simulator spikes. Crank the energy penalty too high, on the other hand, and the robot discovers a 'lazy' exploit: sit completely still, collect zero action penalties, and ignore the goal altogether.",
        ],
      },
      {
        heading: "PPO across parallel worlds and curriculum staging",
        paragraphs: [
          "Most modern sim-to-real locomotion stacks use Proximal Policy Optimization (PPO) paired with thousands of parallel simulation environments. PPO collects short rollouts across all environments, estimates which actions beat the average return (advantage), and updates the policy cautiously within a clipped trust region so one noisy batch doesn't blow up an already decent gait.",
          "Instead of dropping an untrained policy onto 30-centimeter stairs on step one, teams stage a curriculum: start on flat ground at slow walking speeds, and automatically bump up terrain height or obstacle roughness only when the policy proves it can succeed consistently.",
        ],
      },
    ],
    sandboxPrompt:
      "Adjust the Dense distance weight, Sparse goal bonus, and Energy / action penalty sliders in the Reward Shaping Lab below. Watch the reward contour grid and simulated greedy trajectory shift between Clean Reach, Lazy / Reward Hacking, and Overshoot / Oscillating.",
    sectionsAfterSandbox: [
      {
        heading: "Reading reward diagnostics before touching real motors",
        paragraphs: [
          "Try pushing Energy / action penalty high while keeping Dense distance weight low: the trajectory stops cold near the start because staying put earns a higher total episode return than spending energy to move. Now drop the Energy penalty near zero and crank the goal incentives: the agent sprints straight at the goal, blows past it, and rings back and forth.",
          "In real RL tuning, you spend just as much time inspecting action-rate norms (`||a_t − a_{t−1}||²`) and joint velocity histograms as you do watching the success rate curve. A policy that hits 98% success in sim by slamming motors end-to-end will burn out a real gearbox in five minutes.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Standard shaped RL step reward with smoothness regularization",
      formula: "r_t = −w_dist · ‖p_t − p_goal‖ + R_goal · 𝟙[success] − w_act · ‖a_t‖² − w_rate · ‖a_t − a_{t−1}‖²",
      explanation:
        "Task progress pulls the robot toward the goal, while action magnitude and action-rate penalties keep motor commands smooth enough for physical actuators.",
    },
    checkYourIntuition: {
      question:
        "During RL training for a quadruped, your robot scores great episode returns in simulation by standing completely frozen in place instead of walking toward the velocity command. Which bug is the most likely culprit?",
      options: [
        "Your energy, torque, or survival-bonus weights overpower the forward velocity tracking reward",
        "PPO's discount factor γ is slightly below 1.0",
        "The simulator is running too many parallel environments",
      ],
      correctIndex: 0,
      explanation:
        "When action/energy penalties or per-step 'alive' bonuses outweigh the reward for making progress, standing still becomes the mathematically optimal reward-hacking strategy.",
    },
    modernRoboticsNote:
      "Isaac Lab and MJX locomotion configs routinely combine 6–10 reward terms — linear/angular velocity tracking, foot air-time, orientation stability, torque, and action-rate penalties — tuned via ablation curves before hardware transfer.",
  },

  "c6-m5": {
    moduleId: "c6-m5",
    readTime: "8 min read",
    intro:
      "Every simulator is a polite fiction. Floors in simulation have crisp Coulomb friction, links weigh exactly what the CAD file says, and observations arrive with zero delay. Unbox a real robot on dusty tile with a heavier mug and 35 milliseconds of USB camera lag, and a brittle policy trained in one idealized simulator falls apart on its first step.",
    sectionsBeforeSandbox: [
      {
        heading: "Closing the reality gap with Domain Randomization",
        paragraphs: [
          "If we can't model every loose belt, slick floorboard, and cable snag to perfection, we can do the next best thing: train the policy across a wide range of imperfectly modeled worlds. On every simulated episode, Domain Randomization (DR) scrambles physical parameters — floor friction, link and payload masses, actuator stiffness, sensor noise, and control latency.",
          "Crucially, if you pair DR with a short observation history (or recurrent memory), the policy doesn't just become conservatively sluggish. By watching how the robot actually responds over the last half-second of commands, it implicitly infers whether the floor is icy or the payload is heavy and adjusts its push online.",
        ],
      },
      {
        heading: "Hierarchical Vision-Language-Action (VLA) systems",
        paragraphs: [
          "Once low-level motor skills transfer cleanly to hardware, the remaining piece is general reasoning: understanding an instruction like 'put the ceramic bowl next to the sink after wiping the spill' and adapting to objects the robot has never seen in your lab.",
          "This is where Vision-Language-Action (VLA) models fit into the stack. Built atop pretrained vision-language backbones, a VLA fuses camera images and natural language prompts into robot actions. On real machines, VLAs increasingly run as hierarchical meta-controllers: a heavier vision-language backbone reasons at a few hertz and emits semantic subgoals or short action chunks, while a fast motor head (50+ Hz) and classical safety filters execute smooth contact-rich motion underneath.",
        ],
      },
    ],
    sandboxPrompt:
      "Perturb Floor friction, Payload mass, and Control latency in the Sim-to-Real Mismatch Explorer below. Toggle between the Nominal Policy and the Domain-Randomized Policy to see how unmodeled lag and heavy payloads pull a nominal controller off course.",
    sectionsAfterSandbox: [
      {
        heading: "Putting the whole curriculum together",
        paragraphs: [
          "Look closely at what happens in the explorer when you raise Control latency toward 40–60 ms or drop Floor friction down to 0.4x: the nominal policy begins slipping and ringing around the target curve because its feedback gains assume instant response and ideal traction. Meanwhile, the domain-randomized policy trims peak accelerations, adapts for sag, and preserves high success rates across the sweep.",
          "Across Courses 1 through 6, the big lesson is that modern embodied AI didn't replace classical robotics — it sits right on top of it. Frames, Jacobians, state estimation, planning, PD control, and learned policies all reinforce each other inside every capable machine working in the real world.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Domain-randomized policy objective across physics distribution p(ξ)",
      formula: "max_θ  𝔼_{ξ ~ p(ξ)} [ ∑_t γᵗ r(s_t, a_t; ξ) ] ,   ξ = (μ_friction, m_payload, τ_latency, ...)",
      explanation:
        "Maximizing expected return across a distribution of physical parameters ξ forces the policy to stay robust and infer hidden dynamics from observation history.",
    },
    checkYourIntuition: {
      question:
        "Your walking policy succeeds 100% in simulation, yet on real hardware the legs oscillate wildly and fall over within two seconds. Checking logs, you find the real camera-to-motor loop has 35 ms of unmodeled delay. What is the cleanest fix?",
      options: [
        "Remove the IMU sensor so fewer numbers enter the network",
        "Add randomized observation/action latency buffers (e.g., 0–50 ms) during simulated training via domain randomization",
        "Lower the simulator physics timestep to 1 Hz",
      ],
      correctIndex: 1,
      explanation:
        "Training with randomized communication and actuator latency forces the policy to account for delayed feedback instead of relying on zero-delay simulator timing.",
    },
    modernRoboticsNote:
      "Contemporary generalist systems (like π₀, GR00T, and OpenVLA derivatives) pair internet-scale VLM pretraining with fast flow-matching or diffusion action heads, bridging high-level language grounding with 50 Hz physical dexterity.",
  },
};

export function getCourse6Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_6_LESSONS[moduleId];
}
