"""One solid per body of an assembly STEP, for the Onshape export.

Usage: simple_assembly.py <assembly.step> <out.step>

Every named body of the assembly that is already one solid is kept as it is. A body of more
than one solid becomes one closed box equal to its bounding box in the assembly's frame, the
rule tools/cad/simple.ts applies to each model's companion (a box is never smaller than the
body at any end; everything between the ends is filled). Prints {step, boxed:[names]} so the
caller can say which bodies lost their detail.
"""
import json
import sys

import cadquery as cq

from xcaf import components

src, out = sys.argv[1], sys.argv[2]
assy = cq.Assembly(name="soundsketch-125B-simple")
boxed = []
for name, shape in components(src):
    s = cq.Shape.cast(shape)
    solids = s.Solids()
    if len(solids) == 1:
        assy.add(solids[0], name=name)
        continue
    if len(solids) == 0:
        raise SystemExit(f"{src}: body {name} has no solid, so it has no one-solid form")
    bb = s.BoundingBox()
    box = cq.Workplane("XY").box(bb.xlen, bb.ylen, bb.zlen, centered=False).translate((bb.xmin, bb.ymin, bb.zmin)).val()
    assy.add(box, name=name)
    boxed.append(name)
assy.export(out)
print(json.dumps({"step": out, "boxed": boxed}))
