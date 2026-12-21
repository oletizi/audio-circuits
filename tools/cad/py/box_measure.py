"""Measure an open-topped die-cast box from its STEP and print JSON: box_measure.py <model.step>.

The first solid in the file must be the box (not its lid), opening toward +Y with its floor
at the lowest Y, long axis X, short axis Z - the orientation Hammond's 1590 models use; the
script refuses a file that is not shaped that way rather than measuring something else.

Output (mm, degrees):
  outer        [x, y, z] bounding-box size of the box
  wall         wall thickness, horizontal, at mid height, along X and along Z
  floor        floor thickness at the centre
  draft_deg    wall draft, from the change of the outer face with height
  inner_floor  [length, width] of the cavity where the floor starts
  depth        cavity depth, floor top to the rim plane (the box's top)
  inner_radius, outer_radius  corner radii (perpendicular to each corner's drafted axis)
"""
import json
import math
import sys

import cadquery as cq
from OCP.BRepAdaptor import BRepAdaptor_Surface
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common

step = cq.importers.importStep(sys.argv[1])
solids = step.solids().vals()
if not solids:
    raise SystemExit("no solid in the STEP file")
box = solids[0]
bb = box.BoundingBox()
if not (bb.xlen > bb.zlen and abs(bb.ymax) < 0.01):
    raise SystemExit(f"first solid is not a box opening toward +Y at y=0 with X the long axis (bbox {bb.xmin:.2f}..{bb.xmax:.2f}, {bb.ymin:.2f}..{bb.ymax:.2f}, {bb.zmin:.2f}..{bb.zmax:.2f}); box_measure.py does not guess an orientation")


def material(p0, p1):
    """Intervals (start, end) along the line p0-p1 that are inside the solid."""
    edge = cq.Edge.makeLine(cq.Vector(*p0), cq.Vector(*p1))
    common = BRepAlgoAPI_Common(box.wrapped, edge.wrapped)
    common.Build()
    out = []
    for e in cq.Shape.cast(common.Shape()).Edges():
        a, b = e.startPoint(), e.endPoint()
        out.append((a.toTuple(), b.toTuple()))
    return out


def x_walls(y):
    segs = material((-80, y, 0), (80, y, 0))
    xs = sorted([s[0][0] for s in segs] + [s[1][0] for s in segs])
    if len(xs) != 4:
        raise SystemExit(f"expected two wall intervals along X at y={y}, found {len(segs)}")
    return xs  # outer-, inner-, inner+, outer+


def z_walls(y):
    segs = material((0, y, -50), (0, y, 50))
    zs = sorted([s[0][2] for s in segs] + [s[1][2] for s in segs])
    if len(zs) != 4:
        raise SystemExit(f"expected two wall intervals along Z at y={y}, found {len(segs)}")
    return zs


ya, yb = -10.0, -30.0
xa, xb = x_walls(ya), x_walls(yb)
za = z_walls(ya)
wall_x = xa[1] - xa[0]
wall_z = za[1] - za[0]
draft = math.degrees(math.atan(abs((xa[3] - xb[3]) / (ya - yb))))

floor_seg = material((0, bb.ymin - 5, 0), (0, 5, 0))
if len(floor_seg) != 1:
    raise SystemExit("expected one floor interval along Y at the centre")
floor_top = max(floor_seg[0][0][1], floor_seg[0][1][1])
floor = floor_top - bb.ymin

# Inner half-extent at the floor: extrapolate along the drafted inner face.
t = math.tan(math.radians(draft))
inner_x = xa[2] - (ya - floor_top) * t
inner_z = za[2] - (ya - floor_top) * t

inner_r = outer_r = None
for f in box.Faces():
    if f.geomType() != "CYLINDER":
        continue
    cyl = BRepAdaptor_Surface(f.wrapped).Cylinder()
    d = cyl.Axis().Direction()
    if abs(d.Y()) < 0.9 or cyl.Radius() < 3:
        continue
    c = f.Center()
    n = f.normalAt(c)
    toward_inside = -(c.x * n.x + c.z * n.z) > 0
    if toward_inside:
        inner_r = cyl.Radius()
    else:
        outer_r = cyl.Radius()
if inner_r is None or outer_r is None:
    raise SystemExit("could not find the inner and outer corner radii")

print(json.dumps({
    "outer": [bb.xlen, bb.ylen, bb.zlen],
    "wall": {"x": wall_x, "z": wall_z},
    "floor": floor,
    "draft_deg": draft,
    "inner_floor": [2 * inner_x, 2 * inner_z],
    "depth": -floor_top,
    "inner_radius": inner_r,
    "outer_radius": outer_r,
}))
