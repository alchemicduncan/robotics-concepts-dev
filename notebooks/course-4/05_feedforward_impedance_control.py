# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "marimo",
#     "numpy",
#     "matplotlib",
# ]
# ///

import marimo

__generated_with = "0.26.0"
app = marimo.App(width="medium")


@app.cell
def _():
    import marimo as mo
    import matplotlib.pyplot as plt
    import numpy as np

    return mo, np, plt


@app.cell
def _(mo):
    mo.md(r"""
    # Module 4.5: Feedforward & Compliant Impedance Control

    Instead of fighting physical surfaces with stiff high-gain position servos, **Task-Space Impedance Control** combines **gravity compensation feedforward** $g(q)$ with a **virtual Cartesian spring-damper** ($F_{\text{spring}} = K(x_{\text{target}} - x) - B\dot{x}$) so the robot touches walls gently and safely.

    ### Python & NumPy Decoder
    - **Virtual spring-damper `F_spring = K * (target_x - x) - B * v`:** Programs the gripper to behave like a soft mechanical spring of stiffness `K` (`N/m`) and damper `B` (`N·s/m`). If a wall blocks the hand `5 cm` (`0.05 m`) short of `target_x` with `K = 220 N/m`, the steady push force is simply `220 * 0.05 = 11 N` instead of saturating the motors!
    - **How do real robot joints render `F_spring`? (`tau = J.T @ F_spring + g(q)`):** On an articulated arm, we multiply the transposed velocity Jacobian `J.T` by the 2D/3D virtual hand force (`J.T @ F_spring`, static force duality from Module 2.5!) and add `g(q)` (gravity feedforward from Module 4.4) so the links float weightlessly while the hand feels compliant!
    - **Critical damping `B_crit = 2 * np.sqrt(K * m_eff)`:** The exact damping threshold where an impacting spring settles onto the wall without bouncing.
    """)
    return


@app.cell
def _(np):
    def task_space_impedance_torques(J, pos_err_xy, vel_xy, g_vec, K=220.0, B=28.0):
        """Map a 2D virtual spring-damper at the hand into joint motor torques: tau = J.T @ F_spring + g(q)."""
        F_spring = K * np.asarray(pos_err_xy, dtype=float) - B * np.asarray(vel_xy, dtype=float)
        return J.T @ F_spring + np.asarray(g_vec, dtype=float), F_spring

    def simulate_wall_contact(
        mode="compliant",
        wall_x=0.55,
        target_x=0.60,
        stiffness_k=220.0,
        damping_b=28.0,
        approach_vel=0.30,
        duration=1.2,
        dt=0.002,
    ):
        """Simulate a 1D effective-mass end-effector moving into a rigid virtual wall."""
        m_eff = 1.6
        k_wall = 12000.0
        max_force = 180.0

        k_ctrl = 4000.0 if mode == "stiff" else stiffness_k
        b_ctrl = 24.0 if mode == "stiff" else damping_b

        x = min(target_x, wall_x) - 0.02
        v = approach_vel

        steps = int(round(duration / dt))
        times = np.linspace(0.0, duration, steps + 1)
        x_hist = np.zeros(steps + 1)
        f_contact_hist = np.zeros(steps + 1)

        for _k in range(steps + 1):
            penetration = max(0.0, x - wall_x)
            f_wall = k_wall * penetration
            f_ctrl = float(np.clip(k_ctrl * (target_x - x) - b_ctrl * v, -max_force, max_force))

            x_hist[_k] = x
            f_contact_hist[_k] = min(max_force, f_wall)
            if _k == steps:
                break

            accel = (f_ctrl - f_wall) / m_eff
            v += accel * dt
            x += v * dt

        return times, x_hist, f_contact_hist

    return simulate_wall_contact, task_space_impedance_torques


@app.cell
def _(mo):
    mode_ui = mo.ui.dropdown(
        {"Stiff Position Control": "stiff", "Compliant Impedance Control": "compliant"},
        value="Compliant Impedance Control",
        label="Controller Mode",
    )
    wall_ui = mo.ui.slider(0.45, 0.65, step=0.01, value=0.55, label="Wall X position (target = 0.60 m)")
    k_ui = mo.ui.slider(50, 800, step=10, value=220, label="Virtual Stiffness K (N/m)")
    b_ui = mo.ui.slider(4, 80, step=2, value=28, label="Virtual Damping B (N·s/m)")

    mo.vstack([
        mo.hstack([mode_ui, wall_ui], justify="start"),
        mo.hstack([k_ui, b_ui], justify="start"),
    ])
    return b_ui, k_ui, mode_ui, wall_ui


@app.cell
def _(b_ui, k_ui, mo, mode_ui, np, plt, simulate_wall_contact, wall_ui):
    _t, _x_c, _f_c = simulate_wall_contact(
        mode=mode_ui.value,
        wall_x=float(wall_ui.value),
        stiffness_k=float(k_ui.value),
        damping_b=float(b_ui.value),
    )
    _, _, _f_stiff = simulate_wall_contact(mode="stiff", wall_x=float(wall_ui.value))

    _steady_f = float(_f_c[-1])
    _peak_f = float(np.max(_f_c))

    _fig, (_ax1, _ax2) = plt.subplots(1, 2, figsize=(10.5, 3.8))
    _ax1.plot(_t, _x_c, lw=2.2, color="#2563eb", label="End-effector X(t)")
    _ax1.axhline(0.60, ls="--", color="#16a34a", lw=1.4, label="Target (0.60 m)")
    _ax1.axhline(float(wall_ui.value), ls=":", color="#dc2626", lw=1.6, label=f"Wall ({wall_ui.value:.2f} m)")
    _ax1.set_xlabel("Time (s)")
    _ax1.set_ylabel("Position X (m)")
    _ax1.set_title("End-Effector Motion Into Wall")
    _ax1.grid(True, alpha=0.25)
    _ax1.legend(loc="lower right", fontsize=8)

    _ax2.plot(_t, _f_c, lw=2.3, color="#2563eb" if mode_ui.value == "compliant" else "#dc2626", label=f"Active ({mode_ui.value})")
    if mode_ui.value == "compliant":
        _ax2.plot(_t, _f_stiff, lw=1.3, ls="--", color="#dc2626", alpha=0.65, label="Stiff baseline")
    _ax2.axhline(35.0, ls=":", color="#16a34a", lw=1.2, label="Safe threshold (35 N)")
    _ax2.set_xlabel("Time (s)")
    _ax2.set_ylabel("Contact Force (N)")
    _ax2.set_title(f"Steady: {_steady_f:.1f} N  |  Peak Impact: {_peak_f:.1f} N")
    _ax2.grid(True, alpha=0.25)
    _ax2.legend(loc="upper right", fontsize=8)

    plt.tight_layout()
    mo.vstack([_fig])
    return


@app.cell
def _(mo):
    mo.md(r"""
    ## Try this on your own

    1. **Critical damping tuning:** For `m_eff = 1.6 kg` and `stiffness_k = 220 N/m`, compute the critical damping $B_{\text{crit}} = 2 \sqrt{K m_{\text{eff}}}$ and test `damping_b = 5` vs. `B_crit` in `simulate_wall_contact`.
    2. **Joint-torque mapping (`tau = J.T @ F_spring + g(q)`):** Use `task_space_impedance_torques` in the sandbox below to compute the exact `[τ₁, τ₂]` motor torques when a 2-link arm's hand is deflected `5 cm` short of its X target (`pos_err_xy = [0.05, 0.0]`), and verify how steady contact force scales linearly with `K`!

    <details>
    <summary>💡 Hint for Exercise 2</summary>

    At rest (`vel_xy = [0, 0]`), `F_spring = [K * 0.05, 0.0]`. Multiplying `J.T @ F_spring` converts that gentle `11 N` horizontal push into shoulder and elbow torques `[τ₁, τ₂]`, and adding `g_vec` keeps the arm from sagging under its own weight!
    </details>
    """)
    return


@app.cell
def _(np, plt, simulate_wall_contact, task_space_impedance_torques):
    # Exercise sandbox — edit and run!
    # --- Exercise 1: Worked critical damping bounce comparison ---
    _b_crit = 2.0 * np.sqrt(220.0 * 1.6)
    _t_e, _, _f_under = simulate_wall_contact(mode="compliant", wall_x=0.55, stiffness_k=220, damping_b=5.0)
    _, _, _f_crit = simulate_wall_contact(mode="compliant", wall_x=0.55, stiffness_k=220, damping_b=float(_b_crit))
    print(f"[Ex 1] Critical damping B_crit = {_b_crit:.1f} N·s/m | Peak force underdamped: {np.max(_f_under):.1f} N vs critically damped: {np.max(_f_crit):.1f} N")

    # --- Exercise 2: Task-space impedance joint torques tau = J.T @ F_spring + g(q) ---
    _J_demo = np.array([[-0.82, -0.45], [0.91, 0.38]])  # 2x2 planar Jacobian at a bent arm pose
    _g_demo = np.array([14.2, 3.8])                     # Gravity feedforward torques g(q) (N·m)
    _tau_imp, _F_sp = task_space_impedance_torques(_J_demo, pos_err_xy=[0.05, 0.0], vel_xy=[0.0, 0.0], g_vec=_g_demo, K=220.0, B=28.0)
    assert np.isclose(_F_sp[0], 11.0)
    print(f"[Ex 2] Hand spring force F_spring = {_F_sp.round(2)} N -> Motor torques τ = J.T @ F_spring + g(q) = {_tau_imp.round(2)} N·m")

    _fig_ex, _ax_ex = plt.subplots(figsize=(6.5, 3.2))
    _ax_ex.plot(_t_e, _f_under, color="#dc2626", lw=1.8, label="Underdamped (B = 5)")
    _ax_ex.plot(_t_e, _f_crit, color="#16a34a", lw=2.0, label=f"Critically damped (B = {_b_crit:.1f})")
    _ax_ex.set_xlabel("Time (s)")
    _ax_ex.set_ylabel("Contact Force (N)")
    _ax_ex.set_title("Exercise: Damping B Tames Impact Bounce")
    _ax_ex.grid(True, alpha=0.25)
    _ax_ex.legend(fontsize=8)
    _fig_ex
    return


if __name__ == "__main__":
    app.run()
