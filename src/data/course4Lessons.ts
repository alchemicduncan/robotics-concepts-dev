import type { LessonContent } from "./lessonTypes";

export const COURSE_4_LESSONS: Record<string, LessonContent> = {
  "c4-m1": {
    moduleId: "c4-m1",
    readTime: "7 min read",
    intro:
      "Up to now, we've treated robot motion like drawing on graph paper — ask for an angle, and the arm magically snaps there. The first time I wired up real motors on a workbench, I learned fast that physics pushes back. Gravity pulls links downward, gearboxes stick with friction, and sending a blind **torque** (`τ`, the rotational twisting force from a motor) almost never lands the arm where you hoped.",
    sectionsBeforeSandbox: [
      {
        heading: "Why blind commands sag and drift",
        paragraphs: [
          "Imagine holding your foot completely steady on a car's gas pedal at 30% throttle. On flat pavement, you might cruise happily at 45 mph. Hit a steep hill, catch a headwind, or load three friends into the back seat, and your speed drops even though your foot didn't move an inch. That's **open-loop control**: you send a fixed command based on a guess, and you never check what actually happened.",
          "A robot arm running open-loop runs into the exact same wall. Suppose you figure out how much motor torque it takes to hold an empty 1 kg arm horizontal, and you send that constant command forever. The moment the gripper picks up an extra **payload** (extra weight held by the gripper, like a 200 g wrench) or someone bumps the elbow, the arm quietly sags below the target. Because nothing is watching the joint, the controller has no idea anything went wrong.",
        ],
      },
      {
        heading: "Closing the loop with cruise control and encoders",
        paragraphs: [
          "Think about switching from a steady foot on the gas pedal to **car cruise control** — or how a **home thermostat** keeps a room at 70°F when a cold window opens. Neither system guesses one magic heater or throttle setting in advance. Instead, both measure reality continuously and adjust whenever a gap opens up.",
          "On a robot, we close that loop by mounting a **joint encoder** (a rotary angle sensor on the motor shaft) and checking it hundreds or thousands of times per second — a control rate measured in **Hz** (control updates per second). At every tick, the controller computes one humble number: where I want to be minus where I actually am. That gap is the **error signal** `e(t)`:",
        ],
        bullets: [
          "If gravity pulls the arm below the target, `e(t)` becomes positive and the motor twists harder upward.",
          "If momentum carries the arm past the target, `e(t)` flips negative and the motor pulls back.",
          "If someone pokes the wrist mid-air, the encoder catches the dip on the very next millisecond and fights to recover.",
        ],
        codeSnippet: {
          language: "python",
          caption: "Blind open-loop command vs. a 500 Hz closed-loop feedback loop",
          code: `# Open-loop: send a guess and hope nothing changes
set_torque(0.5)
sleep(2.0)  # sags if payload changes or someone bumps the arm!

# Closed-loop (500 Hz): measure reality and push proportional to error
while True:
    error = target_angle - read_encoder()
    set_torque(kp * error)
    sleep(1 / 500)`,
        },
      },
    ],
    sandboxPrompt:
      "In the Gravity-Loaded Tuner below, click the **Zero Torque (Open-Loop)** preset first to watch the unpowered arm fall straight down under gravity, then click **PD (Sags)** to turn on feedback. Drag `Kp` (spring stiffness per degree of error — we'll unpack `Ki` and `Kd` in Module 4.2) from `5` up to `35`, and toggle **Inject disturbance poke** to watch the closed loop catch a mid-air bump.",
    sectionsAfterSandbox: [
      {
        heading: "The stubborn catch: why proportional feedback still sags",
        paragraphs: [
          "When you clicked **PD (Sags)** and dragged `Kp` upward, you probably noticed something sneaky in the plot: the arm climbs briskly toward the dashed `25°` target line, settles down cleanly, and then parks itself several degrees **below** the goal.",
          "Why doesn't a pure proportional loop finish the last few degrees? Look at `τ_fb = Kp · e(t)`. If the arm ever reached the exact target, `e(t)` would hit zero, motor torque `τ_fb` would drop to zero, and gravity would immediately yank the arm right back down. So the arm settles into an honest compromise where a few degrees of droop create just enough error to hold up its own weight. Removing that final droop is exactly what Module 4.2 solves.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Proportional closed-loop feedback",
      formula: "e(t) = θ_target − θ_measured(t)   →   τ_fb = Kp · e(t)",
      explanation:
        "Open-loop control ignores θ_measured(t) completely. Closed-loop control measures the angle gap at every tick and multiplies it by stiffness gain Kp to produce corrective motor torque.",
      symbolTable: [
        { symbol: "e(t)", meaning: "Angle error at time `t` (how far off target we are right now)" },
        { symbol: "θ_target", meaning: "Desired joint angle we asked the arm to reach" },
        { symbol: "θ_measured(t)", meaning: "Actual joint angle reported live by the shaft encoder" },
        { symbol: "Kp", meaning: "Proportional stiffness gain — torque applied per unit of angle error" },
        { symbol: "τ_fb", meaning: "Corrective feedback torque sent to the motor (`N·m`)" },
      ],
    },
    checkYourIntuition: {
      question:
        "You command an open-loop motor torque calibrated for an empty gripper, then pick up a heavy wrench without changing the command. What happens?",
      options: [
        "The arm still hits the exact target angle because the motor torque stayed constant",
        "The arm sags below the target because it has no encoder feedback to notice the extra payload",
        "The arm oscillates violently back and forth around the target",
      ],
      correctIndex: 1,
      explanation:
        "Open-loop control never reads the joint encoder. With extra payload weight pulling down and no feedback loop increasing motor torque, the arm settles lower than planned.",
    },
    modernRoboticsNote:
      "Even when a learned AI policy decides high-level moves at a leisurely `20–50 Hz`, real robot arms rely on a tight inner feedback loop running at `500–2,000 Hz` right on the motor drivers to track targets smoothly and reject unexpected bumps.",
  },

  "c4-m2": {
    moduleId: "c4-m2",
    readTime: "8 min read",
    intro:
      "**PID (Proportional–Integral–Derivative)** control has been around for over a century, and honestly, it is still the quiet workhorse running underneath almost every robot I've ever worked on. When I first tried tuning `Kp`, `Ki`, and `Kd`, I treated them like three magic numbers to guess at random. Once you picture them instead as a **virtual spring**, a **patient memory bank**, and a **viscous shock absorber**, tuning stops feeling like guesswork.",
    sectionsBeforeSandbox: [
      {
        heading: "P is a spring, D stops the ringing",
        paragraphs: [
          "The **Proportional** term (`Kp · e`) acts like an invisible coil spring stretched between the arm's current angle and the target. Crank `Kp` up and the spring gets stiffer: the arm snaps toward the goal faster and droops less under gravity. Crank `Kp` high on its own, though, and momentum carries the arm right past the target — **ringing** (oscillating back and forth across the target like a plucked guitar string or struck bell) before it finally calms down.",
          "That's why we pair the spring with the **Derivative** term (`Kd · de/dt`). Instead of asking where the arm is, `D` asks how fast the error is changing — essentially how fast the joint is moving. Just like the hydraulic closer on a heavy screen door, `Kd` pushes back against rapid motion, bleeding off extra speed so the arm glides onto the target without ringing.",
        ],
      },
      {
        heading: "I cleans up steady-state error — unless it winds up",
        paragraphs: [
          "Even a smoothly damped `PD` loop leaves behind **steady-state error** (the stubborn gap left over after motion settles) whenever constant gravity pulls on the arm, because a spring only pulls while it stays stretched. The **Integral** term (`Ki · ∫ e(s) ds`) erases that gap by keeping a running sum of past error over time. As long as the arm sits even half a degree low, that running sum keeps climbing and quietly adds upward torque until steady-state error hits zero.",
          "The catch shows up when an obstacle blocks the arm or the motor hits its maximum torque limit. While the arm is stuck, an unchecked integral sum keeps piling higher and higher — a classic trap called **integral windup**. The instant the obstacle clears, all that pent-up sum unleashes at once and flings the arm into a huge overshoot unless we clamp the sum with **anti-windup** limits.",
        ],
      },
    ],
    sandboxPrompt:
      "Try tuning a clean PID step response in the sandbox below: set `Kp = 32`, `Kd = 0`, `Ki = 0` first to see pure spring ringing. Raise `Kd` toward `6–8` until the ringing vanishes. Finally, check the steady-state error readout and bring `Ki` up to `12–16` to pull the settled arm cleanly onto the dashed target.",
    sectionsAfterSandbox: [
      {
        heading: "What PID actually looks like in six lines of code",
        paragraphs: [
          "On paper, integrals and derivatives look like calculus homework. Inside a robot's `1,000 Hz` control loop, they are wonderfully ordinary arithmetic: an accumulator `error_sum += error * dt` and a finite difference `(error - prev_error) / dt`.",
          "One hardware gotcha worth knowing early: real joint encoders count discrete ticks, so dividing tiny tick jumps by a tiny `dt` (`0.001 s`) amplifies high-frequency jitter by `1000×` and makes motors buzz and run hot if `Kd` is too aggressive. Real controllers tame that buzz by clamping the integral sum (**anti-windup**) and smoothing raw velocity with a one-line **low-pass filter** (an exponential moving average):",
        ],
        codeSnippet: {
          language: "python",
          caption: "Discrete PID tick with anti-windup clamping and velocity low-pass filter",
          code: `error = target - angle
error_sum = np.clip(error_sum + error * dt, -max_i, max_i)   # integral + anti-windup
raw_vel = (error - prev_error) / dt                          # raw derivative de/dt
vel = 0.85 * vel + 0.15 * raw_vel                            # low-pass filter buzz
torque = kp * error + ki * error_sum + kd * vel
prev_error = error`,
        },
        bullets: [
          "Start with `Kp` alone (`Ki = 0`, `Kd = 0`): raise stiffness until the arm moves briskly with light ringing.",
          "Bring up `Kd` next: add just enough damping to stop overshoot without making the motor buzz.",
          "Add gentle `Ki` (with anti-windup clamping) — or feedforward gravity compensation — to clear steady-state error.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Parallel PID control law",
      formula: "τ = Kp · e(t)  +  Ki · ∫₀ᵗ e(s) ds  +  Kd · (de/dt)",
      explanation:
        "We use s as the dummy time variable inside the integral from 0 to t so it never collides with motor torque τ on the left! P pulls like a spring, I accumulates stubborn past error, and D damps fast motion.",
      symbolTable: [
        { symbol: "τ", meaning: "Commanded motor torque (`N·m`)" },
        { symbol: "e(t)", meaning: "Current angle error `θ_target − θ_measured(t)`" },
        { symbol: "∫₀ᵗ e(s) ds", meaning: "Running sum of error accumulated from time `0` to `t` (`s` is elapsed time)" },
        { symbol: "de/dt", meaning: "Rate of change of error (how fast the gap is closing or opening)" },
        { symbol: "Kp, Ki, Kd", meaning: "Proportional (spring), Integral (memory), and Derivative (damper) gains" },
      ],
    },
    checkYourIntuition: {
      question:
        "Your robot arm reaches its target angle quickly, but overshoots and exhibits ringing five times before settling. Which gain adjustment fixes that ringing first?",
      options: [
        "Increase `Ki` so the integral term pushes harder",
        "Increase `Kd` to add velocity damping, or slightly lower `Kp`",
        "Set `Kd` to zero so gearbox friction isn't fought",
      ],
      correctIndex: 1,
      explanation:
        "Ringing and overshoot happen when the virtual spring (`Kp`) stores kinetic energy with too little damping (`Kd`) to absorb it as the arm approaches the target.",
    },
    modernRoboticsNote:
      "Most quadrupeds and manipulators trained with reinforcement learning output target joint angles into a fast **PD loop** (`Ki = 0`, moderate `Kp` and `Kd`) so legs and grippers stay springy on uneven ground instead of winding up an integrator against obstacles.",
  },

  "c4-m3": {
    moduleId: "c4-m3",
    readTime: "7 min read",
    intro:
      "If you've ever swung a hammer while holding the wooden handle versus flipping it around and gripping the heavy steel head, you already feel **rotational inertia** in your wrists. Total mass didn't change by a single gram, yet one orientation whips around effortlessly and the other feels sluggish. Designing fast, nimble robots comes down to respecting where mass sits relative to every joint.",
    sectionsBeforeSandbox: [
      {
        heading: "Linear `F = m · a` vs. rotational `τ = I · α`",
        paragraphs: [
          "For straight-line pushes, Newton's `F = m · a` says double the mass needs double the force. Spinning around a hinge swaps every piece of that equation into its rotational twin: `τ = I · α` (**Torque = Rotational Inertia × Angular Acceleration**). And for a lump of mass `m` sitting at a **lever arm** (perpendicular distance `r` from the pivot axis), rotational inertia is `I = m · r²`.",
          "That `r²` exponent changes every hardware decision you make. Slide a `2 kg` **actuator** (a motor + gearbox assembly) twice as far down a link, and its rotational inertia around the shoulder doesn't double — it **quadruples** (`2² = 4×`). At the same time, the link's **Center of Mass (CoM)** — the single balance point where gravity effectively pulls on the whole part — shifts outward, lengthening the lever arm the shoulder has to hold up even while standing still.",
        ],
      },
      {
        heading: "Why smart robots keep motors proximal",
        paragraphs: [
          "Look at your own arm for a second. Your heavy shoulder and bicep muscles sit close to your torso, while your fingers are moved by light tendons pulled all the way from your forearm. Engineers call mounting actuators close to the shoulder or hip base **proximal** placement — as opposed to bolting heavy motors out near the wrist or ankle.",
          "Whenever you keep heavy actuators proximal and route power outward with belts, cables, or pushrod linkages, `r` stays tiny. The outer links stay feather-light, the shoulder needs a smaller motor, and accidental bumps carry far less momentum.",
        ],
      },
    ],
    sandboxPrompt:
      "Drag the motor placement slider from `0.05 L` (proximal, tucked right at the shoulder) out to `0.95 L` (out at the wrist) in the Inertia & Swing Lab below, and watch how both rotational inertia `I` and required shoulder torque climb with `r²`.",
    sectionsAfterSandbox: [
      {
        heading: "Unpacking the `3×3` inertia tensor in 3D",
        paragraphs: [
          "Around a single 2D pin joint, rotational inertia is just one number `I`. Once a link can tumble or twist in 3D space, how hard it is to spin depends on **which axis** you spin around — twirling a broomstick between your palms along its length is easy, whereas cartwheeling that same broomstick end-over-end takes real effort.",
          "Physics engines store those directional resistances in a `3×3` matrix called the **inertia tensor**, measured about the link's Center of Mass. Its three main diagonal numbers (`Ixx`, `Iyy`, `Izz`) tell you how stubbornly the body resists spinning around its local `X`, `Y`, and `Z` axes, while the off-diagonal terms (`Ixy`, `Ixz`, `Iyz`) capture any lopsided wobble if the part isn't symmetric:",
        ],
        codeSnippet: {
          language: "typescript",
          caption: "Link mass properties and r-squared inertia scaling in TypeScript",
          code: `const link = {
  massKg: 2.0,
  comMeters: [0.35, 0.0, 0.0], // balance point (Center of Mass)
  // Diagonal entries = resistance to spinning around local X, Y, Z axes:
  inertiaTensor: { Ixx: 0.004, Iyy: 0.082, Izz: 0.082 }, // thin rod along X!
};

const shoulderInertiaAtRadius = (m: number, r: number) => m * r ** 2;`,
        },
      },
    ],
    mathTakeaway: {
      title: "Rotational inertia and angular acceleration",
      formula: "I = Σ mᵢ · rᵢ²     and     τ = I · α",
      explanation:
        "Just like F = m · a for straight lines, torque τ equals rotational inertia I times angular acceleration α. Because distance r is squared, mass near the wrist dominates I.",
      symbolTable: [
        { symbol: "mᵢ", meaning: "Mass of each component along the link (`kg`)" },
        { symbol: "rᵢ", meaning: "Distance (lever arm) from the joint rotation axis to `mᵢ` (`m`)" },
        { symbol: "I", meaning: "Rotational inertia around the joint (`kg·m²`) — resistance to speeding up or slowing down" },
        { symbol: "α", meaning: "Angular acceleration (`rad/s²`) — how fast spin speed changes" },
        { symbol: "τ", meaning: "Net torque needed to produce angular acceleration `α` (`N·m`)" },
      ],
    },
    checkYourIntuition: {
      question:
        "You move a 2 kg elbow actuator from a proximal mount `0.25 m` from the shoulder out to `0.75 m` away (`3×` farther). By what factor does that motor's contribution to shoulder rotational inertia grow?",
      options: [
        "`3×` — rotational inertia scales linearly with lever arm distance",
        "`6×` — distance doubles the torque twice",
        "`9×` — rotational inertia scales with `r²` (`3² = 9`)",
      ],
      correctIndex: 2,
      explanation:
        "Because `I = m · r²`, tripling the radius `r` multiplies that motor's rotational inertia around the shoulder by `3² = 9×` — the main reason legged robots and fast arms keep actuators proximal.",
    },
    modernRoboticsNote:
      "Quadrupeds like Spot and Unitree Go2, along with modern humanoids, tuck their knee and ankle actuators high up in the hip and thigh (**proximal** actuation) via linkages or belts so the lower legs swing fast and survive footfalls without jarring impacts.",
  },

  "c4-m4": {
    moduleId: "c4-m4",
    readTime: "8 min read",
    intro:
      "The first time you open a robotics textbook and see `M(q)q̈ + C(q,q̇)q̇ + g(q) = τ`, it looks like a wall of hieroglyphics. Take a breath — it's really just `F = m · a` dressed up for a multi-joint arm where bending your elbow changes how heavy your shoulder feels, and swinging one joint tugs on its neighbors.",
    sectionsBeforeSandbox: [
      {
        heading: "Notation decoder: dots and matrices before the equation",
        paragraphs: [
          "Physics papers use Newton's shorthand of putting tiny dots over letters to mean rates of change over time. Before touching the equation itself, let's translate every symbol into code variables you already know:",
        ],
        bullets: [
          "`q` — **Joint positions**: a plain array of all `N` joint angles right now, like `[shoulderRad, elbowRad]`.",
          "`q̇` (read **\"q-dot\"**) — **Joint velocities**: how fast each joint is spinning (`rad/s`). Zero when still.",
          "`q̈` (read **\"q-double-dot\"**) — **Joint accelerations**: how fast each joint is speeding up or slowing down (`rad/s²`).",
          "`M(q)` — **Mass / inertia matrix** (`N×N`): the multi-joint upgrade of scalar mass `m`. Diagonal entry `M₁₁` is Joint 1's rotational inertia at pose `q`, while off-diagonal `M₁₂` captures the **reaction kick** Joint 2 throws onto Joint 1 when your elbow snaps!",
        ],
      },
      {
        heading: "Three physical jobs motor torque `τ` pays for",
        paragraphs: [
          "Once you can read the dots, `M(q)q̈ + C(q,q̇)q̇ + g(q) = τ` becomes an itemized receipt for motor torque `τ`. Every newton-meter your motors produce goes toward three physical effects you can feel with your own body:",
          "First, `M(q)q̈` accelerates the links — and notice `M` depends on pose `q`, because swinging your shoulder with your elbow tucked tight (`r` small) takes way less torque than swinging with your arm stretched straight out (`r` huge). Second, `C(q,q̇)q̇` bundles velocity-dependent **centrifugal** forces (the outward tug you feel riding a spinning merry-go-round) and **Coriolis** forces (the sideways push you feel if you pull a dumbbell inward toward your chest while spinning in an office chair). Third, `g(q)` is pure static gravity — the holding torque needed just so the arm doesn't flop down at pose `q`.",
        ],
      },
    ],
    sandboxPrompt:
      "Use the Inertia & Swing Lab below as a live slice of `M(q)q̈ = τ`: treat the radius slider as your outer elbow folding inward (`0.1 L`) vs. stretching straight out (`0.9 L`), changing `M(q)` in real time even though not a single gram of hardware was added.",
    sectionsAfterSandbox: [
      {
        heading: "Two ways to run the exact same equation in code",
        paragraphs: [
          "Depending on whether you are controlling a real robot or writing a physics simulator, you solve the manipulator equation in two opposite directions.",
          "**Inverse dynamics** asks the motion-control question: \"I know the smooth path `(q, qVel, qAcc)` I want the arm to follow — what torque bill `τ` must my motors pay right now?\" **Forward dynamics** asks the simulator's question: \"The motors just pushed with `torques` — what joint accelerations `qAcc` happen next?\" Rearranging the terms gives `qAcc = M(q)⁻¹ · (τ − C − g)`, which is literally `a = F_net / m` in matrix clothes:",
        ],
        codeSnippet: {
          language: "typescript",
          caption: "Inverse dynamics (controller) vs. forward dynamics (simulator)",
          code: `// 1. Inverse Dynamics: desired motion -> required motor torques
function inverseDynamics(q: Vec, qVel: Vec, qAcc: Vec): Torques {
  return add(mulMatVec(M(q), qAcc), C(q, qVel), g(q));
}

// 2. Forward Dynamics: applied motor torques -> resulting acceleration (a = F / m)
function forwardDynamics(q: Vec, qVel: Vec, torques: Torques): JointAcc {
  const netTorque = sub(torques, add(C(q, qVel), g(q)));
  return solveLinear(M(q), netTorque); // computes M(q)^(-1) * (tau - C - g)
}`,
        },
      },
    ],
    mathTakeaway: {
      title: "The rigid-body manipulator equation",
      formula: "M(q) q̈  +  C(q, q̇) q̇  +  g(q)  =  τ",
      explanation:
        "Total joint torque τ pays to accelerate pose-dependent inertia M(q)q̈, counteract spinning centrifugal/Coriolis coupling C(q,q̇)q̇, and hold up gravity g(q).",
      symbolTable: [
        { symbol: "q, q̇, q̈", meaning: "Vectors of `N` joint angles (`q`), speeds (`q-dot`), and accelerations (`q-double-dot`)" },
        { symbol: "M(q)", meaning: "`N×N` symmetric mass/inertia matrix at pose `q` (diagonal = self-inertia, off-diagonal = cross-joint kicks)" },
        { symbol: "C(q, q̇) q̇", meaning: "Centrifugal (outward spin pull) and Coriolis (moving-radius sideways push) torques" },
        { symbol: "g(q)", meaning: "Gravity torque vector required to hold pose `q` stationary" },
        { symbol: "τ", meaning: "Vector of motor torques applied at each joint (`N·m`)" },
      ],
    },
    checkYourIntuition: {
      question:
        "A robot arm is holding completely still (`q̇ = 0` and `q̈ = 0`) stretched straight out horizontally. Which terms in `M(q)q̈ + C(q,q̇)q̇ + g(q) = τ` are nonzero?",
      options: [
        "Only `M(q)q̈`, because link mass never disappears",
        "Only `g(q)`, because joint speeds and accelerations are both zero",
        "Both `C(q,q̇)q̇` and `g(q)`, because the arm is stretched out",
      ],
      correctIndex: 1,
      explanation:
        "When `q̇ = 0` and `q̈ = 0`, both the acceleration term `M(q)q̈` and the velocity-coupling term `C(q,q̇)q̇` multiply by zero and vanish, leaving `τ = g(q)` to balance gravity.",
    },
    modernRoboticsNote:
      "C++ dynamics engines like Pinocchio and MuJoCo evaluate inverse dynamics via the **Recursive Newton-Euler Algorithm (RNEA)** and forward dynamics via the **Articulated-Body Algorithm (ABA)** in just a few microseconds — fast enough to run inside `1,000 Hz` whole-body control loops.",
  },

  "c4-m5": {
    moduleId: "c4-m5",
    readTime: "8 min read",
    intro:
      "Ask a stiff position-controlled robot to wipe a whiteboard, and you are asking for broken parts. If the wall sits two millimeters closer than expected, a stiff PID loop treats the wall as an \"error\" and slams motor current to maximum trying to drive **through** the drywall. Humans never wipe tables by locking our joints like concrete — we brace beforehand and keep our wrist springy.",
    sectionsBeforeSandbox: [
      {
        heading: "Feedforward vs. feedback: catching a heavy medicine ball",
        paragraphs: [
          "Imagine a friend tossing you a heavy medicine ball. You don't keep your arms limp, wait for the ball to yank your hands toward the floor, and react afterward — your brain tenses your biceps **just before impact** based on how heavy the ball looks. In software terms, **feedback** is reactive auto-scaling **after** CPU load spikes to 99%, while **feedforward** is pre-warming servers at 8:55 AM because you already know traffic hits at 9:00 AM.",
          "Using Module 4.4's model, our controller can compute the exact gravity load `g(q)` ahead of time and feed that torque straight to the motors on every tick. Even better, **computed torque control** predicts the entire motion bill `τ_ff = M(q)q̈_des + C(q,q̇)q̇ + g(q)` proactively, leaving a gentle feedback loop to clean up only small modeling mismatches or unexpected bumps.",
        ],
      },
      {
        heading: "Why impedance control is named after a programmable spring",
        paragraphs: [
          "Once feedforward `g(q)` makes the arm float weightlessly in mid-air, we can rethink contact completely. In physics, **mechanical impedance** simply describes how strongly a system resists being pushed when you move it — its springiness and damping. Instead of commanding a rigid target coordinate at all costs, **impedance control** programs the robot's hand to behave like a tunable 3D virtual spring (`K`) and shock absorber (`B`) tied to the target:",
        ],
        bullets: [
          "In open air, the virtual spring gently pulls the gripper right onto `x_target`.",
          "When the gripper meets a table or human hand, it yields smoothly with a predictable, safe force proportional to deflection `(x_target − x)`.",
          "You can shape stiffness per axis: stiff vertically (`Z`) to hold a full coffee mug level, yet soft horizontally (`X, Y`) so bumping a cabinet doesn't snap the handle.",
        ],
      },
    ],
    sandboxPrompt:
      "In the Impedance Control Tester below, start in **Stiff Position Control** and slide the virtual wall leftward into the target — watch the contact force arrow spike into the red danger zone. Then switch to **Compliant Impedance Control** and dial stiffness `K` and damping `B` to see the hand yield gently against the wall.",
    sectionsAfterSandbox: [
      {
        heading: "Bridging hand springs to joint motors with `J(q)ᵀ`",
        paragraphs: [
          "Here is my favorite connection across the entire first four courses. Our virtual spring computes a desired 3D push force right at the hand: `F_hand = K · (x_target − x) − B · ẋ`, where `x` is the gripper's 3D position and `ẋ` is its 3D velocity. But motors live at the **joints**, not floating in 3D space — how do we turn a desired hand force `F_hand` into shoulder and elbow motor torques `τ`?",
          "Back in Course 2, we saw that the **Jacobian transpose** `J(q)ᵀ` is the exact geometric lever-arm bridge that maps end-effector forces into joint torques (`τ_spring = J(q)ᵀ · F_hand`), without needing a single brittle matrix inverse! Add feedforward gravity `g(q)` underneath, and a complete task-space impedance controller fits in four clean lines of Python:",
        ],
        codeSnippet: {
          language: "python",
          caption: "Task-space impedance control law using Course 2's Jacobian transpose",
          code: `x, x_vel = forward_kinematics_and_vel(q, q_vel)
f_hand = K @ (x_target - x) - B @ x_vel   # virtual 3D spring-damper at gripper
tau_task = jacobian(q).T @ f_hand         # J(q)^T maps hand force -> joint torques
tau_cmd = gravity_torque(q) + tau_task    # add feedforward gravity compensation`,
        },
      },
    ],
    mathTakeaway: {
      title: "Gravity-compensated task-space impedance control",
      formula: "τ = g(q)  +  J(q)ᵀ [ K (x_target − x) − B · ẋ ]",
      explanation:
        "Feedforward g(q) cancels the arm's own weight upfront, the bracket computes the virtual 3D spring-damper force F_hand at the gripper, and J(q)ᵀ converts that hand force directly into safe motor torques.",
      symbolTable: [
        { symbol: "g(q)", meaning: "Feedforward gravity torque holding the arm weightless at pose `q`" },
        { symbol: "x_target, x", meaning: "Desired and current 3D gripper poses (`m`)" },
        { symbol: "ẋ", meaning: "Current 3D gripper velocity (`x-dot`, in `m/s`)" },
        { symbol: "K, B", meaning: "Virtual 3D stiffness (`N/m`) and damping (`N·s/m`) matrices" },
        { symbol: "J(q)ᵀ", meaning: "Transpose of the geometric Jacobian — maps 3D hand forces to joint torques" },
      ],
    },
    checkYourIntuition: {
      question:
        "A robot is inserting a snug metal peg into a **chamfered hole** (a hole with a slightly beveled, funnel-shaped rim) whose true center is offset by `3 mm`. Why does compliant impedance control succeed where stiff high-gain PID jams?",
      options: [
        "Impedance control ignores position targets completely",
        "Moderate lateral stiffness lets the hole's beveled rim gently guide the peg sideways into alignment without building up huge jamming forces",
        "Impedance control turns off all joint encoders during physical contact",
      ],
      correctIndex: 1,
      explanation:
        "With gentle lateral stiffness `K`, a `3 mm` offset creates only a light sideways spring force, allowing the beveled chamfer to slide the peg smoothly into the hole instead of binding at max motor torque.",
    },
    modernRoboticsNote:
      "Almost every contact-rich manipulation system — from surgical arms to **diffusion policies** (modern trajectory-generating AI models covered in Course 6) plugging in USB cables — runs an impedance controller with gravity compensation underneath so small vision errors stay gentle on real hardware.",
  },
};

export function getCourse4Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_4_LESSONS[moduleId];
}
