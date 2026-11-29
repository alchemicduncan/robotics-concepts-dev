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
    # Module 5.2: Probabilistic Belief and Bayes Filtering

    Welcome to the companion Python notebook for **Module 5.2**.

    Before jumping into ellipses or particle clouds, the cleanest way to see **Bayes filtering** in action is on a 1D hallway grid. Watch how the **Predict** step shifts and smears the probability belief over space, and how the **Update** step multiplies by a landmark likelihood to sharpen the peak back up.
    """)
    return


@app.cell
def _(np):
    def make_hallway_grid(length=20.0, dx=0.1):
        """Return 1D grid cell centers and known door landmark locations."""
        x = np.arange(0.0, length, dx)
        doors = np.array([3.5, 9.5, 15.0])
        return x, doors

    def bayes_predict(belief, x, step_dist=1.2, motion_sigma=0.6):
        """Convolve prior belief forward by a noisy motion kernel."""
        dx = x[1] - x[0]
        next_bel = np.zeros_like(belief)
        # Shift & Gaussian smear along hallway
        offsets = np.arange(-int(4 * motion_sigma / dx), int(4 * motion_sigma / dx) + 1) * dx
        kernel = np.exp(-0.5 * (offsets / max(1e-3, motion_sigma)) ** 2)
        kernel /= kernel.sum()

        shift_cells = int(round(step_dist / dx))
        shifted = np.roll(belief, shift_cells)
        shifted[:max(0, shift_cells)] = 0.0
        next_bel = np.convolve(shifted, kernel, mode="same")
        total = next_bel.sum()
        return next_bel / total if total > 0 else belief.copy()

    def bayes_update(belief, x, doors, door_seen=True, sensor_sigma=0.5):
        """Multiply predicted belief by door-sensor likelihood and renormalize."""
        # Likelihood of seeing a door at each x
        dists = np.min(np.abs(x[:, None] - doors[None, :]), axis=1)
        p_door = 0.05 + 0.90 * np.exp(-0.5 * (dists / max(1e-3, sensor_sigma)) ** 2)
        likelihood = p_door if door_seen else (1.0 - p_door)
        posterior = belief * likelihood
        total = posterior.sum()
        return posterior / total if total > 0 else belief.copy(), likelihood

    return bayes_predict, bayes_update, make_hallway_grid


@app.cell
def _(mo):
    step_slider = mo.ui.slider(0, 6, step=1, value=2, label="Filter steps along hallway")
    motion_sig = mo.ui.slider(0.2, 1.5, step=0.1, value=0.6, label="Motion noise σ_u (m)")
    sensor_sig = mo.ui.slider(0.2, 1.5, step=0.1, value=0.5, label="Door sensor σ_z (m)")
    mode_dd = mo.ui.dropdown(["Predict + Update", "Predict Only (blind)"], value="Predict + Update", label="Filter mode")

    mo.vstack([
        mo.hstack([step_slider, mode_dd], justify="start"),
        mo.hstack([motion_sig, sensor_sig], justify="start"),
    ])
    return mode_dd, motion_sig, sensor_sig, step_slider


@app.cell
def _(
    bayes_predict,
    bayes_update,
    make_hallway_grid,
    mo,
    mode_dd,
    motion_sig,
    np,
    plt,
    sensor_sig,
    step_slider,
):
    _x, _doors = make_hallway_grid()
    _bel = np.ones_like(_x) / len(_x)

    # Robot starts at x=2.3m and moves +1.2m per step; triggers door sighting when within 0.45m of a door
    _true_x = 2.3
    _step_dist = 1.2
    _bel_pred = _bel.copy()
    _last_lik = np.ones_like(_x)

    for _s in range(step_slider.value):
        _true_x += _step_dist
        _bel_pred = bayes_predict(_bel, _x, step_dist=_step_dist, motion_sigma=motion_sig.value)
        if mode_dd.value == "Predict + Update":
            _near_door = float(np.min(np.abs(_true_x - _doors))) < 0.75
            _bel, _last_lik = bayes_update(_bel_pred, _x, _doors, door_seen=_near_door, sensor_sigma=sensor_sig.value)
        else:
            _bel = _bel_pred

    _entropy = float(-np.sum(_bel * np.log2(_bel + 1e-12)))

    _fig, _ax = plt.subplots(figsize=(9, 4.0))
    for _d in _doors:
        _ax.axvline(_d, color="#16a34a", ls="--", alpha=0.55, lw=1.5)
    _ax.axvline(_true_x, color="#111827", lw=2.2, label=f"True robot x = {_true_x:.1f} m")

    if step_slider.value > 0:
        _ax.plot(_x, _bel_pred, "--", lw=1.8, color="#f59e0b", label="After Predict bel̄(x)")
    _ax.fill_between(_x, 0, _bel, color="#2563eb", alpha=0.22)
    _ax.plot(_x, _bel, lw=2.4, color="#2563eb", label=f"Belief bel(x) · Entropy = {_entropy:.2f} bits")

    _ax.set_xlim(0, 20)
    _ax.set_xlabel("Hallway position x (m)  [dashed green = doorways]")
    _ax.set_ylabel("Probability mass")
    _ax.set_title(f"1D Grid Bayes Filter after {step_slider.value} step(s)")
    _ax.grid(True, alpha=0.25)
    _ax.legend(loc="upper right", fontsize=8)
    plt.tight_layout()
    mo.vstack([_fig])
    return


@app.cell
def _(mo):
    mo.md(r"""
    ## Try this on your own

    1. **Compare entropy growth vs. shrinkage:** Run 5 steps in `"Predict Only (blind)"` mode vs. `"Predict + Update"` mode in the cell below and print the Shannon entropy $-\sum p \log_2 p$ at each step.
    2. **Ambiguous door sighting:** Start with a uniform belief, skip `bayes_predict`, and call `bayes_update(..., door_seen=True)` once. Notice the belief has **three** equal peaks — one at each doorway! How many steps of motion + sensing does it take to collapse to one peak?
    """)
    return


@app.cell
def _(bayes_predict, bayes_update, make_hallway_grid, np, plt):
    # Exercise sandbox — edit and run this cell!
    _x, _doors = make_hallway_grid()
    _bel_uniform = np.ones_like(_x) / len(_x)
    _bel_after_one_door, _ = bayes_update(_bel_uniform, _x, _doors, door_seen=True, sensor_sigma=0.45)

    _b_blind = _bel_uniform.copy()
    _b_bayes = _bel_uniform.copy()
    _tx = 2.3
    _ent_blind, _ent_bayes = [], []
    for _k in range(6):
        _tx += 1.2
        _b_blind = bayes_predict(_b_blind, _x, 1.2, 0.6)
        _bp = bayes_predict(_b_bayes, _x, 1.2, 0.6)
        _b_bayes, _ = bayes_update(_bp, _x, _doors, door_seen=(np.min(np.abs(_tx - _doors)) < 0.75), sensor_sigma=0.45)
        _ent_blind.append(float(-np.sum(_b_blind * np.log2(_b_blind + 1e-12))))
        _ent_bayes.append(float(-np.sum(_b_bayes * np.log2(_b_bayes + 1e-12))))

    print("Blind entropy over 6 steps:", [round(_e, 2) for _e in _ent_blind])
    print("Bayes entropy over 6 steps:", [round(_e, 2) for _e in _ent_bayes])

    _fig_ex, _ax_ex = plt.subplots(figsize=(7, 3.2))
    _ax_ex.plot(_x, _bel_after_one_door, lw=2, color="#7c3aed")
    _ax_ex.fill_between(_x, 0, _bel_after_one_door, color="#7c3aed", alpha=0.2)
    _ax_ex.set_title("Exercise: Multimodal Belief After Seeing One Doorway")
    _ax_ex.set_xlabel("Hallway x (m)")
    _ax_ex.grid(True, alpha=0.25)
    _fig_ex
    return


if __name__ == "__main__":
    app.run()
