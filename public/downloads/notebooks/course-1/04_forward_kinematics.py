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
    # Module 1.4: Forward Kinematics

    **Forward Kinematics (FK)** answers: *given joint angles, where is the end-effector?* Below we compute it **two ways** — right-triangle trigonometry and chained 3×3 **SE(2)** (*2D Special Euclidean*) homogeneous transforms — and verify they produce the exact same pose.

    ### Python & NumPy Decoder
    - **Reading a 3×3 pose matrix `T`:**
      ```text
      T = [ cos(φ)  -sin(φ) | x ]   <- T[:2, :2] is 2x2 rotation; φ = np.arctan2(T[1, 0], T[0, 0])
          [ sin(φ)   cos(φ) | y ]   <- T[:2, 2]  is the [x, y] position of that joint/tip!
          [   0        0    | 1 ]
      ```
    - **Chaining with `@`:** Inside `fk_chain_se2`, `T = T @ se2(0, 0, θ) @ se2(L, 0, 0)` reads left-to-right in the moving link's frame: *"rotate locally by `θ`, then walk forward `L` meters along the link's X axis."*
    - **`.copy()`:** `T[:2, 2]` is a live view into `T` (like an array reference in JS/TS), so `.copy()` snapshots the `[x, y]` coordinates at that joint.
    - **`zip(angles_deg, lengths)`:** Pairs up elements `(angle_0, len_0), (angle_1, len_1), ...` so one `for` loop handles an arm with *any* number of links!
    """)
    return


@app.cell
def _(np):
    def fk_2link_trig(theta1_deg, theta2_deg, l1=1.1, l2=0.85):
        """Closed-form planar 2-link FK using cumulative angles and right triangles."""
        r1 = np.deg2rad(theta1_deg)
        # Elbow angle theta2 is measured relative to link 1, so link 2's room angle is theta1 + theta2
        r12 = np.deg2rad(theta1_deg + theta2_deg)
        elbow = np.array([l1 * np.cos(r1), l1 * np.sin(r1)])
        tip = elbow + np.array([l2 * np.cos(r12), l2 * np.sin(r12)])
        return elbow, tip, r12

    def se2(x, y, theta_rad):
        """Build a 3x3 SE(2) homogeneous matrix from (x, y) shift and heading theta_rad."""
        c, s = np.cos(theta_rad), np.sin(theta_rad)
        return np.array([[c, -s, x], [s, c, y], [0.0, 0.0, 1.0]], dtype=float)

    def fk_chain_se2(angles_deg, lengths):
        """Chain SE(2) transforms from base to tool for any N-link planar arm."""
        T = np.eye(3, dtype=float)
        positions = [T[:2, 2].copy()]
        for ang_deg, length in zip(angles_deg, lengths):
            # Rotate by joint angle, then translate along the link's local +X axis
            T = T @ se2(0.0, 0.0, np.deg2rad(ang_deg)) @ se2(length, 0.0, 0.0)
            positions.append(T[:2, 2].copy())
        return np.array(positions), T

    return fk_2link_trig, fk_chain_se2


@app.cell
def _(mo):
    t1 = mo.ui.slider(-180, 180, step=2, value=34, label="θ₁ (deg)")
    t2 = mo.ui.slider(-165, 165, step=2, value=-48, label="θ₂ (deg)")
    t3 = mo.ui.slider(-165, 165, step=2, value=28, label="θ₃ (deg, 3-link)")
    use_3_link = mo.ui.checkbox(value=False, label="Enable 3rd link")
    show_triangles = mo.ui.checkbox(value=True, label="Show right-triangle legs")

    mo.vstack([
        mo.hstack([t1, t2, t3], justify="start"),
        mo.hstack([use_3_link, show_triangles], justify="start"),
    ])
    return show_triangles, t1, t2, t3, use_3_link


@app.cell
def _(
    fk_2link_trig,
    fk_chain_se2,
    mo,
    np,
    plt,
    show_triangles,
    t1,
    t2,
    t3,
    use_3_link,
):
    _l1, _l2, _l3 = 1.1, 0.85, 0.55
    _angles = [t1.value, t2.value, t3.value] if use_3_link.value else [t1.value, t2.value]
    _lengths = [_l1, _l2, _l3] if use_3_link.value else [_l1, _l2]

    _pts, _T = fk_chain_se2(_angles, _lengths)
    if not use_3_link.value:
        _, _trig_tip, _ = fk_2link_trig(t1.value, t2.value, _l1, _l2)
        assert np.allclose(_pts[-1], _trig_tip, atol=1e-9)

    _fig, _ax = plt.subplots(figsize=(6, 5))
    _reach = sum(_lengths)
    _circle = plt.Circle((0, 0), _reach, color="#2563eb", fill=False, ls="--", alpha=0.45)
    _ax.add_patch(_circle)

    if show_triangles.value:
        for _i in range(len(_pts) - 1):
            _p0, _p1 = _pts[_i], _pts[_i + 1]
            _ax.plot([_p0[0], _p1[0]], [_p0[1], _p0[1]], "--", color="#dc2626", lw=1.4)
            _ax.plot([_p1[0], _p1[0]], [_p0[1], _p1[1]], "--", color="#16a34a", lw=1.4)

    _ax.plot(_pts[:, 0], _pts[:, 1], "-o", lw=3, ms=8, color="#111827")
    _ax.scatter([_pts[-1, 0]], [_pts[-1, 1]], s=95, color="#2563eb", zorder=5)
    _ax.set_aspect("equal")
    _ax.set_xlim(-_reach - 0.3, _reach + 0.3)
    _ax.set_ylim(-_reach - 0.3, _reach + 0.3)
    _ax.grid(True, alpha=0.25)
    _ax.set_title(f"Tip = ({_pts[-1, 0]:.2f}, {_pts[-1, 1]:.2f}) m  |  φ = {sum(_angles)}°")

    mo.vstack([_fig])
    return


@app.cell
def _(mo):
    mo.md(r"""
    ## Try this on your own

    1. **Joint-limited workspace:** Sweep `theta1` and `theta2` across `[-90°, 90°]` instead of `[-180°, 180°]` and plot the reachable workspace shape.
    2. **4-link arm:** Call `fk_chain_se2([20, 30, -40, 25], [0.8, 0.7, 0.5, 0.4])`, inspect the 3×3 matrix `T`, and verify that `np.rad2deg(np.arctan2(T[1, 0], T[0, 0]))` equals the sum of all four joint angles!

    <details>
    <summary>💡 Hint for Exercise 2</summary>

    Unpack `_pts4, _T4 = fk_chain_se2(_angles4, _lengths4)`. The tip `(x, y)` sits in `_T4[:2, 2]`, and the global tool heading (in degrees) is `np.rad2deg(np.arctan2(_T4[1, 0], _T4[0, 0]))` — remember `arctan2` takes `y` (`_T4[1, 0]`) first and `x` (`_T4[0, 0]`) second!
    </details>
    """)
    return


@app.cell
def _(fk_chain_se2, np, plt):
    # Exercise sandbox — edit and run!
    # --- Exercise 1: Worked joint-limited workspace ---
    _swept = []
    for _a1 in np.linspace(-90, 90, 25):
        for _a2 in np.linspace(-90, 90, 25):
            _p, _ = fk_chain_se2([_a1, _a2], [1.1, 0.85])
            _swept.append(_p[-1])
    _swept = np.array(_swept)

    # --- Exercise 2: 4-link arm pose inspection (tweak angles or add a 5th link!) ---
    _angles4 = [20.0, 30.0, -40.0, 25.0]
    _lengths4 = [0.8, 0.7, 0.5, 0.4]
    _pts4, _T4 = fk_chain_se2(_angles4, _lengths4)
    _heading4_deg = float(np.rad2deg(np.arctan2(_T4[1, 0], _T4[0, 0])))
    assert np.isclose(_heading4_deg, sum(_angles4))
    print("[Ex 2] 4-link T_ee =\n", np.round(_T4, 3))
    print(f"[Ex 2] Tip (x, y) = ({_T4[0, 2]:.3f}, {_T4[1, 2]:.3f}) m | Heading = {_heading4_deg:.1f}° (sum of angles = {sum(_angles4):.1f}°)")

    _fig_ws, _ax_ws = plt.subplots(figsize=(5.5, 4.2))
    _ax_ws.scatter(_swept[:, 0], _swept[:, 1], s=8, alpha=0.35, color="#2563eb", label="2-link [-90°, 90°] cloud")
    _ax_ws.plot(_pts4[:, 0], _pts4[:, 1], "-o", lw=2.5, color="#111827", label="Ex 2: 4-link arm")
    _ax_ws.set_aspect("equal")
    _ax_ws.grid(True, alpha=0.25)
    _ax_ws.legend(loc="upper left", fontsize=8)
    _ax_ws.set_title("Exercise: Joint-Limited Cloud & 4-Link Arm")
    _fig_ws
    return


if __name__ == "__main__":
    app.run()
