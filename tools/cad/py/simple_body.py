"""One-solid companion of a detailed STEP model, for the Onshape export.

Usage: simple_body.py <out.step> <detailed.step> [--offset x y z] [--rotate rx ry rz]

The companion is a single closed box equal to the bounding box of the detailed model
after KiCad's placement convention (rotate about X, Y, Z by the NEGATED angles, then
offset), in model coordinates (Y up, not flipped to footprint Y). A box never lies
inside the model's bounding box, so it is never smaller than the model at any end.

EXACT: the extent at every end (it is the bounding box).
APPROXIMATE: everything between the ends (the whole interior is filled).
OMITTED: every feature of the detailed model: bores, pins, threads, lugs.
"""
import argparse
import json

import cadquery as cq

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("detailed")
ap.add_argument("--offset", nargs=3, type=float, default=[0.0, 0.0, 0.0])
ap.add_argument("--rotate", nargs=3, type=float, default=[0.0, 0.0, 0.0])
a = ap.parse_args()

shape = cq.importers.importStep(a.detailed).val()
origin = cq.Vector(0, 0, 0)
for axis, angle in zip((cq.Vector(1, 0, 0), cq.Vector(0, 1, 0), cq.Vector(0, 0, 1)), a.rotate):
    if angle:
        shape = shape.rotate(origin, axis, -angle)
shape = shape.translate(cq.Vector(*a.offset))
bb = shape.BoundingBox()
box = cq.Workplane("XY").box(bb.xlen, bb.ylen, bb.zlen, centered=False).translate((bb.xmin, bb.ymin, bb.zmin))
cq.exporters.export(box, a.out)
ob = box.val().BoundingBox()
print(json.dumps({"wrote": a.out, "bbox": [ob.xmin, ob.ymin, ob.zmin, ob.xmax, ob.ymax, ob.zmax]}))
