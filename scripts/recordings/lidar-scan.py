"""Regenerate with Python 3.12 and rerun-sdk==0.47.0. All data is simulated."""
from pathlib import Path
from math import cos, sin, tan, radians, degrees, pi, hypot

import rerun as rr
import rerun.blueprint as bp

name = Path(__file__).stem
output = Path(__file__).resolve().parents[2] / "public" / "recordings"
output.mkdir(exist_ok=True)
blue, orange, green, grey = (55, 146, 255), (246, 140, 43), (27, 185, 135), (140, 151, 168)
rr.init(name)
rr.save(output / (name + ".rrd"), default_blueprint=bp.Blueprint(
    bp.Horizontal(bp.Spatial2DView(origin="/scene", name="Front of the target at 2 m"),
                  bp.TimeSeriesView(origin="/data", name="Nearest beam to centre (cm)")),
    bp.BlueprintPanel(state="collapsed"), bp.SelectionPanel(state="collapsed"),
    bp.TimePanel(state="expanded", timeline="replay", loop_mode="all", playback_speed=1),
))


def frame(t):
    rr.set_time("replay", duration=t)


def line(key, points, color=grey, static=False):
    rr.log("scene/" + key, rr.LineStrips2D([points], colors=[color]), static=static)


def point(key, xy, color):
    rr.log("scene/" + key, rr.Points2D([xy], colors=[color], radii=rr.Radius.ui_points(5)))


configured = set()


def value(key, y, color):
    if key not in configured:
        rr.log("data/" + key, rr.SeriesLines(colors=[color], names=[key]), static=True)
        configured.add(key)
    rr.log("data/" + key, rr.Scalars(y))


line("plane", [(-35, 200), (35, 200)], static=True)
line("target", [(7, 200), (13, 200)], orange, True)
for i in range(101):
    frame(i/10)
    spacing = 10-i*.08
    offsets = [200*tan(radians(j*spacing)) for j in range(-5, 6)]
    for j, x in enumerate(offsets):
        end = min(200, 45/max(abs(x), .01)*200)
        line(f"ray{j}", [(0, 0), (x*end/200, end)], green if abs(x-10)<=3 else blue)
    value("miss", min(abs(x-10) for x in offsets), blue)
    value("half_width", 3, orange)
