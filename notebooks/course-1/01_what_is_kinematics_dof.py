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
    # Module 1.1: What is a Robot, and What is Kinematics?

    Welcome to the companion Python notebook for **Module 1.1**.

    In the browser sandbox on Robotics Concepts, you saw how locking or unlocking **revolute** (hinge) and **prismatic** (slider) joints changes a robot's **Degrees of Freedom (DOF)** — the number of independent ways it can move — and reshapes its reachable workspace via **Forward Kinematics (FK)**. Here, you can read the underlying geometry code, tweak it, and run your own experiments.

    ### Python & NumPy Decoder (for Python / TypeScript developers)
    - **Marimo's `_variable` rule:** Variables starting with `_` (like `_fig` or `_pts`) are **local to that single cell** in marimo — just like `const` inside a `{ ... }` block scope in TypeScript/JavaScript. Shared functions and UI sliders have normal names and are exported at the end of a cell with `return ...`.
    - **`np.deg2rad(deg)`:** `np.cos` and `np.sin` expect **radians** (`180° = π rad`), so we convert degrees first.
    - **`{**joint, "value": v0}`:** Python dictionary spread — works just like `{ ...joint, value: v0 }` in TypeScript to clone a dict while overriding one key.
    - **`np.linspace(start, stop, N)` & `_cloud[:, 0]`:** `linspace` creates `N` evenly spaced numbers from `start` to `stop` (inclusive). On a 2D NumPy array of `(x, y)` rows, `_cloud[:, 0]` slices *"all rows (`:`), column `0`"* (all X coordinates), and `_cloud[:, 1]` slices all Y coordinates.
    """)
    return


@app.cell
def _(np):
    def forward_chain(joints, link_length=0.72):
        """Compute (x, y, heading_rad) positions along a 2D chain of revolute/prismatic joints."""
        # Start at the robot base origin (0, 0) pointing along +X (0 radians)
        x, y, angle = 0.0, 0.0, 0.0
        pts = [(x, y, angle)]
        for joint in joints:
            kind = joint["kind"]
            val = float(joint["value"])
            if kind == "revolute":
                # Hinge joint: add joint angle (converted to radians), then step forward by link_length
                angle += np.deg2rad(val)
                x += link_length * np.cos(angle)
                y += link_length * np.sin(angle)
            elif kind == "prismatic":
                # Slider joint: heading stays fixed, extend straight along current angle by `val` meters
                x += val * np.cos(angle)
                y += val * np.sin(angle)
            else:
                raise ValueError(f"Unknown joint kind: {kind}")
            pts.append((x, y, angle))
        return pts

    def sample_reachable_cloud(joints, samples_per_dof=21, link_length=0.72):
        """Sample a grid of unlocked joint values to visualize the reachable workspace cloud."""
        grids = []
        for j in joints:
            if j.get("locked", False):
                # Locked joint contributes 0 DOF: freeze it at its single current value
                grids.append([float(j["value"])])
            elif j["kind"] == "revolute":
                grids.append(np.linspace(-145.0, 145.0, samples_per_dof))
            else:
                grids.append(np.linspace(0.3, 1.35, samples_per_dof))

        cloud = []
        if len(joints) == 2:
            for v0 in grids[0]:
                for v1 in grids[1]:
                    _j = [
                        {**joints[0], "value": v0},
                        {**joints[1], "value": v1},
                    ]
                    # [-1] grabs the end-effector tip tuple (x, y, angle); [:2] keeps just (x, y)
                    cloud.append(forward_chain(_j, link_length)[-1][:2])
        elif len(joints) == 3:
            for v0 in grids[0]:
                for v1 in grids[1]:
                    for v2 in grids[2]:
                        _j = [
                            {**joints[0], "value": v0},
                            {**joints[1], "value": v1},
                            {**joints[2], "value": v2},
                        ]
                        cloud.append(forward_chain(_j, link_length)[-1][:2])
        return np.array(cloud)

    return forward_chain, sample_reachable_cloud


@app.cell
def _(mo):
    j1_kind = mo.ui.dropdown(["revolute", "prismatic"], value="revolute", label="Joint 1 type")
    j1_locked = mo.ui.checkbox(value=False, label="Lock Joint 1")
    j1_val = mo.ui.slider(-145, 145, step=5, value=30, label="Joint 1 angle (deg)")

    j2_locked = mo.ui.checkbox(value=False, label="Lock Joint 2")
    j2_val = mo.ui.slider(-145, 145, step=5, value=-45, label="Joint 2 angle (deg)")

    mo.vstack([
        mo.hstack([j1_kind, j1_locked, j1_val], justify="start"),
        mo.hstack([j2_locked, j2_val], justify="start"),
    ])
    return j1_kind, j1_locked, j1_val, j2_locked, j2_val


@app.cell
def _(
    forward_chain,
    j1_kind,
    j1_locked,
    j1_val,
    j2_locked,
    j2_val,
    mo,
    plt,
    sample_reachable_cloud,
):
    _j1_value = float(j1_val.value) if j1_kind.value == "revolute" else 0.85
    _joints = [
        {"kind": j1_kind.value, "locked": j1_locked.value, "value": _j1_value},
        {"kind": "revolute", "locked": j2_locked.value, "value": float(j2_val.value)},
    ]
    _active_dof = sum(1 for _j in _joints if not _j["locked"])
    _pts = forward_chain(_joints)
    _cloud = sample_reachable_cloud(_joints, samples_per_dof=25 if _active_dof == 2 else 45)

    _fig, _ax = plt.subplots(figsize=(6, 5))
    _ax.scatter(_cloud[:, 0], _cloud[:, 1], s=10, alpha=0.35, color="#2563eb", label="Reachable points")
    _xs = [p[0] for p in _pts]
    _ys = [p[1] for p in _pts]
    _ax.plot(_xs, _ys, "-o", lw=3, ms=8, color="#111827", label="Arm links")
    _ax.scatter([_xs[-1]], [_ys[-1]], s=90, color="#2563eb", zorder=5, label="End-effector")
    _ax.set_aspect("equal")
    _ax.set_xlim(-1.8, 1.8)
    _ax.set_ylim(-1.8, 1.8)
    _ax.grid(True, alpha=0.25)
    _ax.legend(loc="upper left", fontsize=8)
    _ax.set_title(f"Active DOF: {_active_dof} / {len(_joints)}  |  Tip = ({_xs[-1]:.2f}, {_ys[-1]:.2f}) m")

    mo.vstack([_fig])
    return


@app.cell
def _(mo):
    mo.md(r"""
    ## Try this on your own

    1. **Add a 3rd revolute link:** Edit the cell below to pass 3 joints into `sample_reachable_cloud(..., samples_per_dof=10)` and plot the resulting cloud. Does the outer radius grow to `3 * link_length`?
    2. **Prismatic straight-line workspace:** Lock Joint 2 (`"locked": True`) and make Joint 1 `"prismatic"`. Compute the Euclidean distance between the first and last sampled tip positions and compare it to the slider stroke (`1.35 - 0.30 = 1.05 m`).

    <details>
    <summary>💡 Hint for Exercise 2</summary>

    Build a 2-joint list where Joint 1 has `{"kind": "prismatic", "locked": False, "value": 0.8}` and Joint 2 has `{"kind": "revolute", "locked": True, "value": -45}`. Because `sample_reachable_cloud` sweeps unlocked prismatic joints from `0.30 m` to `1.35 m` in order, `_line_cloud[0]` and `_line_cloud[-1]` are the two endpoints, and `np.linalg.norm(_line_cloud[-1] - _line_cloud[0])` measures the straight-line travel!
    </details>
    """)
    return


@app.cell
def _(forward_chain, np, plt, sample_reachable_cloud):
    # Exercise sandbox — edit and run!
    # --- Exercise 1: Worked 3-link reachable cloud ---
    _three_link_joints = [
        {"kind": "revolute", "locked": False, "value": 25},
        {"kind": "revolute", "locked": False, "value": 35},
        {"kind": "revolute", "locked": False, "value": -50},
    ]
    _cloud3 = sample_reachable_cloud(_three_link_joints, samples_per_dof=10, link_length=0.55)
    _pts3 = forward_chain(_three_link_joints, link_length=0.55)
    _max_radius = float(np.max(np.hypot(_cloud3[:, 0], _cloud3[:, 1])))
    print(f"[Ex 1] Sampled {len(_cloud3)} 3-link poses; tip at ({_pts3[-1][0]:.2f}, {_pts3[-1][1]:.2f}) m | max radius = {_max_radius:.2f} m")

    # --- Exercise 2: Prismatic straight-line workspace (tweak the locked angle!) ---
    _locked_elbow_deg = -45.0  # Try changing this angle — does the stroke length change?
    _prismatic_joints = [
        {"kind": "prismatic", "locked": False, "value": 0.80},
        {"kind": "revolute", "locked": True, "value": _locked_elbow_deg},
    ]
    _line_cloud = sample_reachable_cloud(_prismatic_joints, samples_per_dof=25)
    _stroke_len = float(np.linalg.norm(_line_cloud[-1] - _line_cloud[0]))
    print(f"[Ex 2] 1-DOF prismatic stroke distance: {_stroke_len:.3f} m (expected 1.35 - 0.30 = 1.050 m)")
    assert np.isclose(_stroke_len, 1.05, atol=1e-6)

    _fig_ex, _ax_ex = plt.subplots(figsize=(5, 4))
    _ax_ex.scatter(_cloud3[:, 0], _cloud3[:, 1], s=4, alpha=0.25, color="#059669", label="3-link cloud")
    _ax_ex.plot(_line_cloud[:, 0], _line_cloud[:, 1], "-", lw=3, color="#2563eb", label="Ex 2 prismatic line")
    _ax_ex.plot([p[0] for p in _pts3], [p[1] for p in _pts3], "-o", lw=2.5, color="#111827", label="3-link arm")
    _ax_ex.set_aspect("equal")
    _ax_ex.set_title("Exercise: 3-Link Cloud & 1-DOF Prismatic Line")
    _ax_ex.legend(loc="upper left", fontsize=7.5)
    _ax_ex.grid(True, alpha=0.25)
    _fig_ex
    return


if __name__ == "__main__":
    app.run()
