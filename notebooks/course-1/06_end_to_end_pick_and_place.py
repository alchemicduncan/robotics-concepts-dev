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
    # Module 1.6: End-to-End Pick and Place Loop

    Here we tie all of Course 1 together in one tabletop loop:

    1. **Detect** the block in the `camera` frame.
    2. **Transform** through the **TF** (*Transform*) tree into the robot's `base` frame.
    3. **Solve IK** (*Inverse Kinematics*) for the grasp joint angles.
    4. **Verify with FK** (*Forward Kinematics*) that the gripper lands within `< 1 mm` of the target.
    5. **Compare learned policy frames** when the workbench shifts!

    ### Python & NumPy Decoder
    - **Homogeneous points `[x, y, 1.0]` & list spread `[*vec, 1.0]`:** Appending `1.0` to a 2D point lets a 3×3 **SE(2)** matrix `T` rotate *and* translate the point in one `@` multiply (`T[:2, :2]` rotates, `T[:2, 2]` translates). In Python, `[*_elbow_b, 1.0]` unpacks a 2-element array just like `[...elbowB, 1.0]` in TypeScript!
    - **Chaining `inv_se2(T_world_base) @ T_world_cam`:** Converts coordinates measured in `camera` (`p_cam`) into `world` (`T_world_cam @ p_cam`), and then into the robot's `base` frame (`inv_se2(T_world_base) @ ...`).
    - **`np.arctan2(y, x)`:** Always takes `y` first and `x` second!
    - **Marimo `_variable` cell scope:** Variables starting with `_` (such as `_T_world_cam` inside the plotting cell) exist *only* inside that cell — so our exercise sandbox below builds its own transforms cleanly using `se2` and `inv_se2`.
    """)
    return


@app.cell
def _(np):
    def se2(x, y, theta_rad):
        """Construct a 3x3 SE(2) homogeneous transform matrix."""
        c, s = np.cos(theta_rad), np.sin(theta_rad)
        return np.array([[c, -s, x], [s, c, y], [0.0, 0.0, 1.0]], dtype=float)

    def inv_se2(T):
        """Exact rigid-body inverse of a 3x3 SE(2) transform."""
        R = T[:2, :2]
        t = T[:2, 2]
        out = np.eye(3, dtype=float)
        out[:2, :2] = R.T
        out[:2, 2] = -(R.T @ t)
        return out

    # Friendly aliases matching Module 1.3 naming
    make_se2 = se2
    invert_se2 = inv_se2

    def solve_grasp_ik(bx, by, l1=0.95, l2=0.85):
        """Closed-form elbow-up 2-link IK for a target (bx, by) in the robot base frame."""
        r = np.clip(np.hypot(bx, by), abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3)
        cos2 = np.clip((r**2 - l1**2 - l2**2) / (2 * l1 * l2), -1.0, 1.0)
        t2 = -np.arccos(cos2)
        t1 = np.arctan2(by, bx) - np.arctan2(l2 * np.sin(t2), l1 + l2 * np.cos(t2))
        return t1, t2

    def fk_grasp(t1, t2, l1=0.95, l2=0.85):
        """2-link forward kinematics returning (elbow_xy, tip_xy) in the robot base frame."""
        elbow = np.array([l1 * np.cos(t1), l1 * np.sin(t1)])
        tip = elbow + np.array([l2 * np.cos(t1 + t2), l2 * np.sin(t1 + t2)])
        return elbow, tip

    return fk_grasp, inv_se2, invert_se2, make_se2, se2, solve_grasp_ik


@app.cell
def _(mo):
    block_x = mo.ui.slider(-0.15, 0.35, step=0.02, value=0.18, label="Block X on table (m)")
    table_shift = mo.ui.slider(-0.3, 0.3, step=0.05, value=0.0, label="Shift workbench (m)")
    mo.hstack([block_x, table_shift], justify="start")
    return block_x, table_shift


@app.cell
def _(block_x, fk_grasp, inv_se2, mo, np, plt, se2, solve_grasp_ik, table_shift):
    _T_world_base = se2(-0.75, -0.35, 0.0)
    _T_world_cam = se2(0.25 + table_shift.value, 1.05, -np.pi / 2)
    _p_world_block = np.array([block_x.value + table_shift.value, -0.15, 1.0])

    # Step 1: Camera detects block in its own local frame
    _p_cam = inv_se2(_T_world_cam) @ _p_world_block

    # Step 2: TF lookup from camera -> world -> base
    _T_base_cam = inv_se2(_T_world_base) @ _T_world_cam
    _p_base = _T_base_cam @ _p_cam

    # Step 3 & 4: Solve IK in base frame and verify with FK
    _t1, _t2 = solve_grasp_ik(_p_base[0], _p_base[1])
    _elbow_b, _tip_b = fk_grasp(_t1, _t2)
    _fk_err_mm = np.hypot(_tip_b[0] - _p_base[0], _tip_b[1] - _p_base[1]) * 1000.0
    assert _fk_err_mm < 1.0

    # Transform back to world for plotting
    _base_w = _T_world_base[:2, 2]
    _elbow_w = (_T_world_base @ np.array([*_elbow_b, 1.0]))[:2]
    _tip_w = (_T_world_base @ np.array([*_tip_b, 1.0]))[:2]

    _fig, _ax = plt.subplots(figsize=(6.2, 4.0))
    _ax.plot([-1.0, 1.2], [-0.22, -0.22], lw=6, color="#cbd5e1", label="Tabletop")
    _ax.plot([_base_w[0], _elbow_w[0], _tip_w[0]], [_base_w[1], _elbow_w[1], _tip_w[1]], "-o", lw=3, color="#111827", label="Robot Arm")
    _ax.scatter([_p_world_block[0]], [_p_world_block[1]], marker="s", s=130, color="#f97316", zorder=5, label="Block")
    _ax.scatter([_T_world_cam[0, 2]], [_T_world_cam[1, 2]], marker="v", s=110, color="#2563eb", label="Camera")
    _ax.set_aspect("equal")
    _ax.set_xlim(-1.1, 1.2)
    _ax.set_ylim(-0.6, 1.3)
    _ax.grid(True, alpha=0.25)
    _ax.legend(loc="upper left", fontsize=8)
    _ax.set_title(f"FK Verify Error: {_fk_err_mm:.4f} mm  |  p_cam = ({_p_cam[0]:.2f}, {_p_cam[1]:.2f})")

    _summary = mo.md(
        f"- **Camera frame:** `({_p_cam[0]:.2f}, {_p_cam[1]:.2f}) m` *(stays constant if camera moves with table!)*\n"
        f"- **Base frame:** `({_p_base[0]:.2f}, {_p_base[1]:.2f}) m`\n"
        f"- **Solved joints:** `θ₁ = {np.rad2deg(_t1):.1f}°, θ₂ = {np.rad2deg(_t2):.1f}°`"
    )
    mo.vstack([_fig, _summary])
    return


@app.cell
def _(mo):
    mo.md(r"""
    ## Try this on your own

    1. **Add a pre-grasp lift waypoint:** Compute IK for `(block_x, block_y + 0.25)` first so the arm approaches the block from above instead of sweeping sideways across the table.
    2. **Simulate a camera calibration bug:** Suppose the real overhead camera sits at `make_se2(0.25, 1.05, -np.pi / 2)`, but your robot's calibration file has a `+2 cm` (`0.02 m`) X offset (`_T_world_cam_perturbed`). Tweak `_calib_err_m` or add a `2°` mount tilt in the self-contained sandbox below to see how far the gripper misses the block!

    <details>
    <summary>💡 Hint for Exercise 2</summary>

    1. Measure the block in the *true* camera frame: `_p_cam_meas = invert_se2(_T_world_cam_true) @ _p_world_block`.
    2. Map that measurement into the robot base using the *perturbed* camera transform: `_p_base_est = invert_se2(_T_world_base) @ _T_world_cam_perturbed @ _p_cam_meas`.
    3. Solve IK + FK on `_p_base_est`, transform the resulting tip back to world via `_T_world_base @ [*_tip_b, 1.0]`, and compare against `_p_world_block[:2]`!
    </details>
    """)
    return


@app.cell
def _(fk_grasp, invert_se2, make_se2, np, solve_grasp_ik):
    # Exercise sandbox — edit and run!
    # --- Exercise 1: Worked pre-grasp + grasp waypoint sequence ---
    _pre_grasp_base = (0.93, 0.45)
    _grasp_base = (0.93, 0.20)
    _t_pre = solve_grasp_ik(*_pre_grasp_base)
    _t_grasp = solve_grasp_ik(*_grasp_base)
    print("[Ex 1] Pre-grasp joints (deg):", np.round(np.rad2deg(_t_pre), 1))
    print("[Ex 1] Grasp joints (deg):    ", np.round(np.rad2deg(_t_grasp), 1))
    print("[Ex 1] FK check at grasp:     ", np.round(fk_grasp(*_t_grasp)[1], 4))

    # --- Exercise 2: Self-contained camera calibration bug simulation ---
    _calib_err_m = 0.02       # 2 cm X mount offset — try 0.05 or adding tilt below!
    _calib_tilt_deg = 0.0     # Try 2.0 degrees of uncalibrated camera tilt!
    _T_world_base = make_se2(-0.75, -0.35, 0.0)
    _T_world_cam_true = make_se2(0.25, 1.05, -np.pi / 2)
    _T_world_cam_perturbed = make_se2(
        0.25 + _calib_err_m, 1.05, -np.pi / 2 + np.deg2rad(_calib_tilt_deg)
    )
    _p_world_block = np.array([0.18, -0.15, 1.0])

    # Camera sees the real block, but TF lookup uses the miscalibrated camera pose
    _p_cam_meas = invert_se2(_T_world_cam_true) @ _p_world_block
    _p_base_est = (invert_se2(_T_world_base) @ _T_world_cam_perturbed) @ _p_cam_meas
    _t1_bug, _t2_bug = solve_grasp_ik(_p_base_est[0], _p_base_est[1])
    _, _tip_base_bug = fk_grasp(_t1_bug, _t2_bug)
    _tip_world_bug = (_T_world_base @ np.array([*_tip_base_bug, 1.0]))[:2]
    _miss_mm = float(np.hypot(_tip_world_bug[0] - _p_world_block[0], _tip_world_bug[1] - _p_world_block[1]) * 1000.0)
    print(f"[Ex 2] With +{_calib_err_m*100:.1f} cm shift & {_calib_tilt_deg:.1f}° tilt -> Gripper misses block by {_miss_mm:.1f} mm!")
    assert _miss_mm > 19.0
    return


if __name__ == "__main__":
    app.run()
