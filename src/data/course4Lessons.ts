import type { LessonContent } from "./course1Lessons";

export const COURSE_4_LESSONS: Record<string, LessonContent> = {
  "c4-m1": {
    moduleId: "c4-m1",
    readTime: "6 min read",
    intro:
      "Up to now, we've treated robot motion like drawing on graph paper — ask for an angle, and the arm magically snaps there. The first time you power up real motors on a workbench, you learn fast that physics pushes back. Gravity pulls links downward, joints stick with friction, and a blind motor command almost never lands where you hoped.",
    sectionsBeforeSandbox: [
      {
        heading: "Why blind commands sag and drift",
        paragraphs: [
          "Imagine holding your foot completely steady on a car's gas pedal at 30% throttle. On flat pavement, you might cruise happily at 45 mph. Hit a steep hill, catch a headwind, or load three friends into the back seat, and your speed drops even though your foot didn't move an inch. That's open-loop control: you send a command based on a guess, and you never look at what actually happened.",
          "A robot arm running open-loop has the exact same problem. Suppose you calculate how much motor current it takes to hold a 1 kg arm horizontal, and you send that fixed current. If someone clips a 200 g camera onto the wrist, or the gearbox warms up and loses a bit of friction, the arm quietly sags below the target. Worse, if a breeze or a light bump knocks the arm aside, an open-loop controller has no idea anything went wrong.",
        ],
      },
      {
        heading: "Closing the loop with an error signal",
        paragraphs: [
          "Closed-loop feedback fixes this by constantly asking one simple question: where do I want to be, minus where am I right now? That difference — target minus measured position — is the error signal e(t).",
          "Once a joint encoder tells the controller the real angle hundreds or thousands of times a second, the motor can react automatically:",
        ],
        bullets: [
          "If the arm sags below the target, error becomes positive and the motor pushes harder upward.",
          "If the arm overshoots above the target, error flips negative and the motor pulls back.",
          "If someone pokes the arm mid-task (an external disturbance), the encoder spots the deviation immediately and the controller fights to reject it.",
        ],
      },
    ],
    sandboxPrompt:
      "In the Gravity-Loaded PID Tuner below, start by dragging Kp, Ki, and Kd down to zero (pure open-loop with zero torque) or turning Kp way down to see the arm sag under gravity. Then bring Kp up to around 25 and toggle 'Inject disturbance poke' to watch a closed loop catch and recover from a mid-air bump.",
    sectionsAfterSandbox: [
      {
        heading: "The stubborn catch: proportional droop",
        paragraphs: [
          "Even with feedback turned on, notice something sneaky in the plot when Gravity Compensation is off and Ki is 0: the arm climbs up toward the target, stops oscillating, and then settles noticeably below the dashed target line.",
          "Why doesn't a simple proportional controller finish the job? Because proportional torque equals Kp times error. If the arm ever reached zero error, the motor torque would drop to zero too — and gravity would immediately yank the arm right back down. So the arm finds a compromise angle where its sag creates just enough error to hold up its own weight.",
        ],
      },
    ],
    mathTakeaway: {
      title: "The feedback error signal",
      formula: "e(t) = θ_target − θ_measured(t)   →   τ_fb = f(e, ė, ∫e dt)",
      explanation:
        "Open-loop control ignores θ_measured entirely. Closed-loop control measures the gap at every tick and turns that gap into corrective motor torque.",
    },
    checkYourIntuition: {
      question:
        "You command an open-loop motor torque calibrated for an empty gripper, then pick up a heavy wrench without changing the command. What happens?",
      options: [
        "The arm still hits the exact target angle because the motor torque stayed constant",
        "The arm sags below the target because it has no encoder feedback to notice the extra weight",
        "The arm oscillates violently back and forth around the target",
      ],
      correctIndex: 1,
      explanation:
        "Open-loop control never checks the actual joint angle. With extra payload torque pulling down and no feedback loop increasing motor current, the arm settles lower than planned.",
    },
    modernRoboticsNote:
      "Even when a learned policy runs slowly at 20–50 Hz, real robots rely on a tight inner feedback loop running at 500–2,000 Hz right at the motor drivers to track targets cleanly and reject unexpected bumps.",
  },

  "c4-m2": {
    moduleId: "c4-m2",
    readTime: "8 min read",
    intro:
      "PID control has been around for over a century, and honestly, it's still the workhorse running underneath most robots you've ever seen. Once you stop treating Kp, Ki, and Kd as mysterious tuning knobs and picture them as a physical spring, a shock absorber, and a patient memory bank, tuning stops feeling like guesswork.",
    sectionsBeforeSandbox: [
      {
        heading: "P is a spring, D is a shock absorber",
        paragraphs: [
          "The Proportional term (Kp · e) acts like an invisible rubber band or coil spring tied between the arm and the target angle. Crank Kp up and the spring gets stiffer: the arm snaps toward the target faster and sags less under gravity. Crank it too high without anything to slow the arm down, though, and the arm flies right past the target and bounces up and down like a car with blown shocks.",
          "That's where the Derivative term (Kd · ė) comes in. Instead of looking at where the arm is, D looks at how fast the error is changing — essentially how fast the joint is moving. It behaves like a viscous oil damper or shock absorber, resisting rapid motion so the arm glides onto the target without ringing.",
        ],
      },
      {
        heading: "I cleans up steady-state droop — until it winds up",
        paragraphs: [
          "Even a well-damped PD controller still sags slightly against constant gravity, because a spring has to stay stretched to hold weight. The Integral term (Ki · ∫ e dt) fixes that by keeping a running sum of past error over time. As long as the arm sits even half a degree low, that sum keeps growing and quietly adds extra upward torque until the steady-state error reaches zero.",
          "The catch shows up when something blocks the arm or the motor hits its torque limit. While the arm is pinned, the integral sum keeps piling up like a coiled spring — a headache called integral windup. The moment the obstacle moves, that huge stored integral blasts the arm into a nasty overshoot.",
        ],
      },
    ],
    sandboxPrompt:
      "Try tuning a classic PID response in the sandbox below: set Kp = 32, Kd = 0, Ki = 0 and notice the bouncy overshoot. Slowly raise Kd toward 6–8 until the ringing disappears. Then watch the steady-state error readout, add Ki = 12, and see how it pulls the settled angle cleanly onto the dashed target.",
    sectionsAfterSandbox: [
      {
        heading: "Why cranking D too high hurts on real encoders",
        paragraphs: [
          "In a clean simulation, derivative gain feels like free stability — crank Kd up and oscillations vanish. On real hardware, joint encoders measure position in discrete ticks and carry electrical jitter. Taking a numerical derivative (Δθ / Δt) amplifies high-frequency sensor noise by 1/Δt.",
          "If your loop runs at 1 kHz and Kd is too aggressive, the motor starts buzzing, heating up, and vibrating against phantom velocity spikes. That's why practical controllers low-pass filter the velocity estimate and keep Kd just high enough for clean damping.",
        ],
        bullets: [
          "Start with Kp only: raise it until the arm responds briskly with mild oscillation.",
          "Add Kd: increase damping until overshoot settles smoothly without motor buzz.",
          "Add a gentle Ki (with anti-windup clamping) or gravity compensation to remove steady-state sag.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Parallel PID control law",
      formula: "τ = Kp · e(t)  +  Ki · ∫ e(τ) dτ  +  Kd · (de/dt)",
      explanation:
        "P pulls proportionally to current error (spring), I accumulates persistent error over time (droop remover), and D opposes fast motion (damper).",
    },
    checkYourIntuition: {
      question:
        "Your robot arm reaches its target angle quickly, but overshoots and rings back and forth five times before settling. Which gain adjustment fixes that ringing first?",
      options: [
        "Increase Ki so the integral term pushes harder",
        "Increase Kd to add velocity damping, or slightly lower Kp",
        "Set Kd to zero so friction isn't fought",
      ],
      correctIndex: 1,
      explanation:
        "Ringing and overshoot mean the virtual spring (Kp) has too little damping (Kd). Adding derivative damping absorbs kinetic energy as the arm approaches the target.",
    },
    modernRoboticsNote:
      "Most quadrupeds and manipulators trained with reinforcement learning actually output target joint angles into a fast PD loop (Ki = 0, moderate Kp and Kd) so the robot stays compliant instead of fighting contacts with a winding integrator.",
  },

  "c4-m3": {
    moduleId: "c4-m3",
    readTime: "6 min read",
    intro:
      "If you've ever swung a hammer while holding the wooden grip versus flipping it around and swinging it from the heavy steel head, you already understand rotational inertia in your bones. The total weight in your hand didn't change by a single gram, yet one way feels effortless and the other feels like wrestling a crowbar.",
    sectionsBeforeSandbox: [
      {
        heading: "Mass vs. center of mass vs. r-squared",
        paragraphs: [
          "For straight-line motion, F = m·a tells the whole story: twice the mass takes twice the push. For spinning joints, distance from the pivot matters far more than raw mass alone. A point mass m sitting at radius r from a hinge has rotational inertia I = m·r².",
          "Notice that squared r. Move a 2 kg motor twice as far down a robot arm, and its rotational inertia doesn't double — it quadruples. Meanwhile, the arm's Center of Mass (CoM) shifts outward too, lengthening the lever arm that gravity pulls on every time the shoulder lifts.",
        ],
      },
      {
        heading: "Why engineers hide heavy motors near the shoulder",
        paragraphs: [
          "Think about how a human arm is built. Your shoulder and upper arm carry thick muscles; your forearm tapers down; your fingers are light tendons driven remotely from the forearm. Robot designers copy that exact trick for the exact same physics reason.",
          "If you bolt a heavy wrist actuator straight out at the end of a long link, the shoulder motor now has to accelerate both the payload and that wrist motor through a huge radius r. Put the elbow and wrist motors back near the shoulder instead — driving the outer joints through belts, pushrods, or cable transmissions — and the outer links stay feather-light.",
        ],
      },
    ],
    sandboxPrompt:
      "Drag the motor placement slider from 0.05 L (right at the shoulder) out to 0.95 L (near the wrist), and watch how both rotational inertia I and the required shoulder torque bar shoot up quadratically.",
    sectionsAfterSandbox: [
      {
        heading: "From a single scalar I to a 3D inertia tensor",
        paragraphs: [
          "In 2D around a single hinge pin, inertia is just one number I. Once a rigid link tumbles in 3D space, how hard it is to spin depends on which axis you twist around — spinning a broomstick along its long axis is trivial compared to cartwheeling it end-over-end.",
          "We pack those directional resistances into a 3×3 symmetric matrix called the inertia tensor, alongside the link's center of mass offset. In every URDF or MJCF robot description file, each rigid body carries those exact numbers: mass, center-of-mass XYZ, and the 3×3 inertia matrix.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Point-mass rotational inertia",
      formula: "I = Σ mᵢ · rᵢ²     and     τ_accel = I · α",
      explanation:
        "Because radius r is squared, mass near the tip dominates rotational inertia and forces the base actuator to burn far more torque for the same angular acceleration α.",
    },
    checkYourIntuition: {
      question:
        "You move a 2 kg elbow actuator from 0.25 m away from the shoulder out to 0.75 m away (3× farther). By what factor does that motor's contribution to shoulder rotational inertia grow?",
      options: [
        "3× — it scales linearly with distance",
        "6× — distance doubles the lever arm twice",
        "9× — rotational inertia scales with r²",
      ],
      correctIndex: 2,
      explanation:
        "Since I = m·r², tripling the distance r multiplies inertia by 3² = 9×, which is why proximal actuator placement makes arms dramatically faster and lighter.",
    },
    modernRoboticsNote:
      "Legged robots like Spot, Unitree quadrupeds, and modern humanoids obsessively cluster knee and ankle actuators up in the hip or thigh, using linkages or belts below so legs can swing rapidly without bruising impact inertia.",
  },

  "c4-m4": {
    moduleId: "c4-m4",
    readTime: "7 min read",
    intro:
      "Once a robot has two or more joints swinging together, each joint stops living in its own tidy bubble. Bending your elbow changes how heavy your shoulder feels; spinning your waist flings your outstretched hand outward. The rigid-body manipulator equation looks intimidating at first glance, yet every single symbol in it corresponds to a physical push you can feel yourself.",
    sectionsBeforeSandbox: [
      {
        heading: "Reading M(q)q̈ + C(q,q̇)q̇ + g(q) = τ in plain English",
        paragraphs: [
          "Think of this famous equation as an accountant's ledger for joint torque τ. On the right side is the torque your motors actually deliver. On the left side are the three physical jobs that torque has to pay for:",
        ],
        bullets: [
          "M(q)q̈ — Inertia torque: accelerating the links. Notice M depends on q (the pose)! When an elbow stretches straight out, the shoulder's effective inertia M₁₁ spikes compared to when the elbow is tucked tight against the chest.",
          "C(q,q̇)q̇ — Velocity coupling (Coriolis & centrifugal): forces that appear only when joints are already moving (q̇ ≠ 0). Spin around on an office chair and pull your arms inward: as inertia drops, you speed up — that's the same coupling.",
          "g(q) — Gravity torque: the static load required just to keep the links from falling at the current pose q, even when velocity and acceleration are zero.",
        ],
      },
      {
        heading: "Why M(q) changes mid-reach",
        paragraphs: [
          "When you tuck a heavy dumbbell tight against your shoulder, swinging your upper arm left and right feels quick and snappy. Extend your elbow straight out, and suddenly your shoulder has to move that same weight on a much longer radius.",
          "Even on a 1-link arm, sliding a motor or payload closer to vs. farther from the shoulder changes M(q) dramatically. On a multi-link arm, bending the elbow literally moves the forearm's mass closer to or farther from the shoulder axis in real time.",
        ],
      },
    ],
    sandboxPrompt:
      "Use the Inertia & Swing Lab below as a concrete single-joint slice of M(q)q̈ = τ: treat the motor distance slider as your arm's effective reach r(q) changing as outer joints fold or extend, and watch how the required acceleration torque τ = I·α shifts while payload mass stays fixed.",
    sectionsAfterSandbox: [
      {
        heading: "Forward dynamics vs. inverse dynamics",
        paragraphs: [
          "Depending on which side of the equals sign you already know, the exact same equation runs in two opposite directions:",
          "In inverse dynamics, you have a desired trajectory (q, q̇, q̈) and plug it into the left-hand side to solve immediately for the motor torques τ needed to pull it off. In forward dynamics — what physics engines like MuJoCo or Isaac Sim run at every timestep — you know the motor torques τ, invert M(q), and solve for the resulting joint accelerations q̈ to step the simulation forward.",
        ],
      },
    ],
    mathTakeaway: {
      title: "The manipulator equation of motion",
      formula: "M(q) q̈  +  C(q, q̇) q̇  +  g(q)  =  τ",
      explanation:
        "Total motor torque τ pays for accelerating pose-dependent inertia M(q)q̈, handling moving-frame centrifugal/Coriolis forces C(q,q̇)q̇, and holding up gravity g(q).",
    },
    checkYourIntuition: {
      question:
        "A robot arm is holding completely still (q̇ = 0 and q̈ = 0) straight out to the side. Which terms in M(q)q̈ + C(q,q̇)q̇ + g(q) = τ are nonzero?",
      options: [
        "Only M(q)q̈, because mass never disappears",
        "Only g(q), because velocity and acceleration are both zero",
        "Both C(q,q̇)q̇ and g(q), because the arm is stretched out",
      ],
      correctIndex: 1,
      explanation:
        "When q̇ = 0 and q̈ = 0, both the inertial acceleration term M(q)q̈ and the velocity coupling term C(q,q̇)q̇ vanish completely, leaving τ = g(q) to balance gravity.",
    },
    modernRoboticsNote:
      "Fast C++ rigid-body libraries like Pinocchio and MuJoCo compute inverse dynamics (RNEA) and forward dynamics (ABA) in microseconds, letting whole-body controllers and RL environments evaluate full multi-joint physics inside tight control loops.",
  },

  "c4-m5": {
    moduleId: "c4-m5",
    readTime: "7 min read",
    intro:
      "If you ask a stiff position controller to wipe a whiteboard, you're asking for trouble. Misjudge the wall's distance by two millimeters, and a stiff controller treats the wall like an error to crush — slamming motor current to maximum until either the marker snaps or the wrist faults out. Humans don't wipe tables by locking their joints like concrete; we keep our arm springy and let the surface guide our hand.",
    sectionsBeforeSandbox: [
      {
        heading: "Feedforward: paying gravity before the error happens",
        paragraphs: [
          "The cleanest upgrade you can give any feedback controller is feedforward: instead of waiting for gravity to pull the arm down so PID can notice the error, you compute g(q) ahead of time and add it directly to the motor command.",
          "Take that idea one step further and you get computed torque control: compute the full model τ_ff = M(q)q̈_des + C(q,q̇)q̇ + g(q) in feedforward, and let a gentle PD loop clean up whatever small friction or modeling errors remain. Because feedforward handles the heavy lifting, your feedback gains don't have to be brutally stiff anymore.",
        ],
      },
      {
        heading: "Impedance control: programming a virtual spring and damper",
        paragraphs: [
          "Once gravity compensation holds the arm weightless in mid-air, what should happen if someone bumps the wrist or a table blocks the gripper? With impedance control, we stop commanding rigid positions and instead make the end-effector behave like a tunable virtual spring and shock absorber attached to the target:",
        ],
        bullets: [
          "When the path is clear, the virtual spring pulls the hand cleanly to the target.",
          "When a rigid surface or human hand pushes in, the arm yields smoothly along the virtual spring instead of fighting at max torque.",
          "Tuning stiffness K sets how firm the touch feels; tuning damping B keeps rebounds smooth and calm.",
        ],
      },
    ],
    sandboxPrompt:
      "In the Impedance Control Tester below, start in 'Stiff Position Control' and slide the virtual wall leftward into the target — watch the contact force vector spike into the danger zone. Then switch to 'Compliant Impedance Control' and dial K and B to feel how the arm yields gracefully with gentle, bounded force.",
    sectionsAfterSandbox: [
      {
        heading: "Choosing stiffness for the task",
        paragraphs: [
          "Compliance doesn't mean floppy everywhere. When carrying a heavy tray across a room, you might dial K up high along vertical Z so the tray stays level, while keeping K soft along X and Y so bumping a doorframe doesn't spill anything. That directional stiffness — plus gravity compensation underneath — is what turns a rigid industrial robot into a safe collaborator.",
        ],
      },
    ],
    mathTakeaway: {
      title: "Gravity-compensated impedance control",
      formula: "τ = g(q) + J(q)ᵀ [ K (x_target − x) − B · ẋ ]",
      explanation:
        "Gravity compensation g(q) cancels weight ahead of time, while the virtual spring K and damper B translate end-effector deflection into safe, bounded joint torques via Jᵀ.",
    },
    checkYourIntuition: {
      question:
        "A robot is trying to insert a snug peg into a chamfered hole that might be offset by 3 mm. Why does compliant impedance control beat stiff high-gain PID here?",
      options: [
        "Impedance control ignores position targets completely",
        "Lower lateral stiffness lets the hole's chamfer gently guide the peg in without building up huge jamming forces",
        "Impedance control disables all motor encoders during contact",
      ],
      correctIndex: 1,
      explanation:
        "With moderate stiffness K, a 3 mm misalignment produces a small, safe lateral force instead of maxing out the actuators, allowing the physical chamfer geometry to slide the peg home.",
    },
    modernRoboticsNote:
      "Virtually every modern contact-rich manipulation stack — from surgical arms to diffusion policies inserting USB plugs — runs an underlying impedance or operational-space controller with gravity compensation so learned trajectories stay safe during real physical contact.",
  },
};

export function getCourse4Lesson(moduleId: string): LessonContent | undefined {
  return COURSE_4_LESSONS[moduleId];
}
