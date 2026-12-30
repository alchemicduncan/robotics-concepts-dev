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
    bp.Horizontal(bp.Spatial2DView(origin="/scene", name="Tape and lateral position"),
                  bp.TimeSeriesView(origin="/data", name="Offset (cm)")),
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


line("tape", [(0, 0), (100, 0)], static=True)
line("extent", [(0, -12), (0, 12)], static=True)
for kd, key, color in [(4, "PID", blue), (0, "PI", orange)]:
    x, speed, total = 10., 0., 0.
    path = [(0, -x)]
    for i in range(1001):
        if i % 5 == 0:
            frame(i/100)
            path.append((i/10, -x))
            line(key, path, color)
            point(key + "_now", path[-1], color)
            value(key, x, color)
        total += x*.01
        speed += (3-12*x-2*total-kd*speed)*.01
        x += speed*.01
