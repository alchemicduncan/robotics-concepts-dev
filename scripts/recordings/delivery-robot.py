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
    bp.Horizontal(bp.Spatial2DView(origin="/scene", name="Looking through the doorway"),
                  bp.TimeSeriesView(origin="/data", name="Distance (cm)")),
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


line("left", [(-65,0),(-35,0)], static=True)
line("right", [(35,0),(65,0)], static=True)
line("centre", [(0,-25),(0,25)], static=True)
for i in range(9):
    frame(i)
    x = -20+30/2**i
    for key, pos, color in [("estimate",x+20,blue),("actual",x,orange)]:
        line(key, [(pos+20*cos(j*pi/32),20*sin(j*pi/32)) for j in range(65)], color)
        point(key+"_centre", (pos,0), color)
    value("reported_error", x+20, blue)
    value("clearance", 15-abs(x), orange)
