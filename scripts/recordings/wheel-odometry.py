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
    bp.Horizontal(bp.Spatial2DView(origin="/scene", name="Square run viewed from above"),
                  bp.TimeSeriesView(origin="/data", name="Position error (cm)")),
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


line("reference", [(0,0),(200,0),(200,-200),(0,-200),(0,0)], static=True)
actual, estimate = [(0., 0.)], [(0., 0.)]
for i in range(161):
    frame(i/20)
    if i:
        side = (i-1)//40
        for path, distance in [(actual, 4.5 if side==0 else 5), (estimate, 5)]:
            x, y = path[-1]
            path.append((x+distance*cos(side*pi/2), y-distance*sin(side*pi/2)))
    for path, key, color in [(estimate, "encoder", blue), (actual, "actual", orange)]:
        line(key, path+[path[-1]], color)
        point(key+"_now", path[-1], color)
    value("error", hypot(*(a-b for a,b in zip(actual[-1], estimate[-1]))), orange)
