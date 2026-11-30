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
    # Module 1.3: Transform Networks (TF Trees)

    Packing 2D translation and rotation (**SE(2)** — the *Special Euclidean group in 2D*, i.e., rigid 2D poses) into a single 3×3 **homogeneous matrix** lets a **TF Tree** (*Transform Tree*, popularized by ROS) store every parent-child relationship and answer: *"Where is frame A expressed inside frame B?"*

    ### Python & NumPy Decoder
    - **Anatomy of a 3×3 homogeneous matrix `T`:**
      ```text
      T = [ cos(θ)  -sin(θ) | x ]   <- T[:2, :2] is the 2x2 rotation block R
          [ sin(θ)   cos(θ) | y ]   <- T[:2, 2]  is the [x, y] position column t
          [   0        0    | 1 ]   <- extra 1 lets matrix multiply (@) add translations!
      ```
    - **`A @ B` & `np.eye(3)`:** Multiplying `T_a_b @ T_b_c` chains coordinate frames end-to-end (`b` cancels out, leaving `T_a_c`). `np.eye(3)` is the 3×3 identity pose (zero shift, zero rotation).
    - **`np.arctan2(y, x)` — `y` comes FIRST, `x` SECOND!** Computes a 4-quadrant-safe `atan(y / x)` in radians. Since column 0 of `T` is `[cos(θ), sin(θ), 0]`, `np.arctan2(T[1, 0], T[0, 0])` recovers `θ`.
    - **`LCA` (*Lowest Common Ancestor*):** In `TFTree.lookup`, `lca` finds the deepest shared parent of two frames — just like finding the closest shared parent `<div>` in the browser DOM or `git merge-base` between two Git branches!
    """)
    return


@app.cell
def _(np):
    def make_se2(x, y, theta_rad):
        """Construct a 3x3 SE(2) homogeneous transform matrix."""
        c, s = np.cos(theta_rad), np.sin(theta_rad)
        return np.array([
            [c, -s, x],
            [s, c, y],
            [0.0, 0.0, 1.0],
        ], dtype=float)

    def invert_se2(T):
        """Exact rigid-body inverse of a 3x3 SE(2) transform (no general matrix inverse needed!)."""
        R = T[:2, :2]  # Upper-left 2x2 rotation matrix
        t = T[:2, 2]   # Upper-right [x, y] translation vector
        inv = np.eye(3, dtype=float)
        inv[:2, :2] = R.T          # Transpose reverses the rotation
        inv[:2, 2] = -(R.T @ t)    # Undo translation, expressed in the rotated frame
        return inv

    class TFTree:
        """Minimal directed transform tree supporting shortest-path chaining & inversion."""

        def __init__(self, root="world"):
            self.root = root
            self.parents = {root: None}
            self.edges = {}  # child -> (parent, T_parent_to_child)

        def add_edge(self, parent, child, T_parent_to_child):
            self.parents[child] = parent
            self.edges[child] = (parent, T_parent_to_child)

        def path_to_root(self, node):
            path = []
            cur = node
            while cur is not None:
                path.append(cur)
                cur = self.parents[cur]
            return list(reversed(path))

        def lookup(self, target_frame, source_frame):
            """Return T_target<-source and a readable list of chained steps."""
            p_tgt = self.path_to_root(target_frame)
            p_src = self.path_to_root(source_frame)
            # Find LCA (Lowest Common Ancestor) index where the two root-paths diverge
            lca = 0
            while (
                lca + 1 < len(p_tgt)
                and lca + 1 < len(p_src)
                and p_tgt[lca + 1] == p_src[lca + 1]
            ):
                lca += 1

            T = np.eye(3, dtype=float)
            steps = []
            # Walk UP from target_frame to LCA using inverted parent->child transforms
            for i in range(len(p_tgt) - 1, lca, -1):
                child = p_tgt[i]
                parent, T_p_c = self.edges[child]
                T = T @ invert_se2(T_p_c)
                steps.append(f"(T_{parent}->{child})^-1")

            # Walk DOWN from LCA to source_frame using forward parent->child transforms
            for i in range(lca, len(p_src) - 1):
                child = p_src[i + 1]
                parent, T_p_c = self.edges[child]
                T = T @ T_p_c
                steps.append(f"T_{parent}->{child}")

            return T, steps

    return TFTree, invert_se2, make_se2


@app.cell
def _(mo):
    _frames = ["world", "base", "shoulder", "wrist", "camera", "table", "mug"]
    source_dd = mo.ui.dropdown(_frames, value="mug", label="Express frame")
    target_dd = mo.ui.dropdown(_frames, value="camera", label="Inside frame")
    shoulder_deg = mo.ui.slider(-20, 110, step=5, value=42, label="Shoulder (deg)")
    wrist_deg = mo.ui.slider(-90, 90, step=5, value=-32, label="Wrist (deg)")

    mo.vstack([
        mo.hstack([source_dd, target_dd], justify="start"),
        mo.hstack([shoulder_deg, wrist_deg], justify="start"),
    ])
    return shoulder_deg, source_dd, target_dd, wrist_deg


@app.cell
def _(TFTree, make_se2, mo, np, plt, shoulder_deg, source_dd, target_dd, wrist_deg):
    _tree = TFTree("world")
    _tree.add_edge("world", "base", make_se2(-0.9, 0.0, 0.0))
    _tree.add_edge("base", "shoulder", make_se2(0.0, 0.25, np.deg2rad(shoulder_deg.value)))
    _tree.add_edge("shoulder", "wrist", make_se2(0.95, 0.0, np.deg2rad(wrist_deg.value)))
    _tree.add_edge("wrist", "camera", make_se2(0.22, 0.14, np.deg2rad(-15.0)))
    _tree.add_edge("world", "table", make_se2(0.95, 0.35, 0.0))
    _tree.add_edge("table", "mug", make_se2(0.25, 0.18, np.deg2rad(18.0)))

    _T_rel, _steps = _tree.lookup(target_dd.value, source_dd.value)
    _dx, _dy = _T_rel[0, 2], _T_rel[1, 2]
    _ang = np.rad2deg(np.arctan2(_T_rel[1, 0], _T_rel[0, 0]))

    # Plot world-frame positions of arm & mug
    _world_pts = {
        _name: _tree.lookup("world", _name)[0][:2, 2]
        for _name in ["base", "shoulder", "wrist", "camera", "table", "mug"]
    }
    _fig, _ax = plt.subplots(figsize=(6.2, 3.8))
    _arm_chain = [_world_pts[k] for k in ["base", "shoulder", "wrist", "camera"]]
    _ax.plot([p[0] for p in _arm_chain], [p[1] for p in _arm_chain], "-o", lw=3, color="#111827")
    _ax.scatter([_world_pts["mug"][0]], [_world_pts["mug"][1]], s=140, marker="s", color="#f97316", label="mug")
    _ax.scatter([_world_pts["camera"][0]], [_world_pts["camera"][1]], s=90, color="#2563eb", label="camera")
    _ax.set_aspect("equal")
    _ax.set_xlim(-1.4, 1.8)
    _ax.set_ylim(-0.3, 1.5)
    _ax.grid(True, alpha=0.25)
    _ax.legend(loc="upper left", fontsize=8)
    _ax.set_title(f"{source_dd.value} in {target_dd.value}: ({_dx:.2f}, {_dy:.2f}) m, {_ang:.1f}°")

    _chain_str = " · ".join(_steps) if _steps else "Identity"
    mo.vstack([
        _fig,
        mo.md(f"**Lookup chain:** `{_chain_str}`"),
    ])
    return


@app.cell
def _(mo):
    mo.md(r"""
    ## Try this on your own

    1. **Add a `gripper_tip` frame:** Attach a new child frame `"gripper_tip"` to `"wrist"` at `(0.28, 0.0, 0.0)` and look up where `"mug"` is in `"gripper_tip"`.
    2. **Check inverse symmetry:** Pick *any* pair of frames `(frame_a, frame_b)` and verify that `tree.lookup(frame_a, frame_b)[0] @ tree.lookup(frame_b, frame_a)[0]` equals the 3×3 identity matrix `np.eye(3)`.

    <details>
    <summary>💡 Hint for Exercise 2</summary>

    Lookup returns a `(T_matrix, steps_list)` tuple, so `[0]` grabs the 3×3 NumPy matrix. Multiply `_T_ab @ _T_ba` and test `np.allclose(_T_ab @ _T_ba, np.eye(3))` — try changing `_frame_a` and `_frame_b` to `"gripper_tip"` and `"table"`!
    </details>
    """)
    return


@app.cell
def _(TFTree, make_se2, np):
    # Exercise sandbox — edit and run!
    _ex_tree = TFTree("world")
    _ex_tree.add_edge("world", "base", make_se2(-0.9, 0.0, 0.0))
    _ex_tree.add_edge("base", "shoulder", make_se2(0.0, 0.25, np.deg2rad(42)))
    _ex_tree.add_edge("shoulder", "wrist", make_se2(0.95, 0.0, np.deg2rad(-32)))
    _ex_tree.add_edge("wrist", "camera", make_se2(0.22, 0.14, np.deg2rad(-15)))
    _ex_tree.add_edge("wrist", "gripper_tip", make_se2(0.28, 0.0, 0.0))
    _ex_tree.add_edge("world", "table", make_se2(0.95, 0.35, 0.0))
    _ex_tree.add_edge("table", "mug", make_se2(0.25, 0.18, np.deg2rad(18)))

    # --- Exercise 1: Worked mug lookup in gripper_tip frame ---
    _T_tip_mug, _tip_steps = _ex_tree.lookup("gripper_tip", "mug")
    print("[Ex 1] Mug in gripper_tip frame (x, y):", np.round(_T_tip_mug[:2, 2], 3), "| chain:", " · ".join(_tip_steps))

    # --- Exercise 2: Inverse symmetry check (try changing these frame names!) ---
    _frame_a, _frame_b = "camera", "mug"
    _T_ab, _ = _ex_tree.lookup(_frame_a, _frame_b)
    _T_ba, _ = _ex_tree.lookup(_frame_b, _frame_a)
    _product = _T_ab @ _T_ba
    assert np.allclose(_product, np.eye(3))
    print(f"[Ex 2] T_{_frame_a}<-{_frame_b} @ T_{_frame_b}<-{_frame_a} == I_3:", np.allclose(_product, np.eye(3)))
    return


if __name__ == "__main__":
    app.run()
