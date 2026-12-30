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
    bp.Horizontal(bp.Spatial2DView(origin="/scene", name="Turning about the left wheel"),
                  bp.TimeSeriesView(origin="/data", name="Travel along each arc (cm)")),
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


line("scale", [(-5, 0), (45, 0), (45, -25)], static=True)
for i in range(101):
    frame(i/20)
    a = i/200
    right = (40*cos(a), -40*sin(a))
    centre = (right[0]/2, right[1]/2)
    line("axle", [(0, 0), right])
    point("pivot", (0, 0), green)
    for key, radius, color, xy in [("right", 40, orange, right), ("centre", 20, blue, centre)]:
        point(key, xy, color)
        line(key + "_path", [(radius*cos(j/200), -radius*sin(j/200)) for j in range(i+1)] + [xy], color)
        value(key, radius*a, color)
