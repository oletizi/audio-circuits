"""STEP model of the Tayda A-7156 knob: aluminium Davies 1510-style, 19 mm base, 14.6 mm
tall, 6.35 mm bore, set screw.

Usage: tayda_a7156_knob.py <out.step>

Frame: origin on the bore axis at the knob's underside, Z up.

Source: Tayda listing A-7156, as read on 2026-12-18 and recorded in
docs/soundsketch/bom/hand-built-parts.csv (the page refuses automated requests now).
EXACT: base diameter 19; height 14.6; bore 6.35.
APPROXIMATE: the knob is a plain Ø19 cylinder - an envelope, so a fit check against it
  cannot pass a collision the real, narrower upper body would not have; the bore runs the
  full height because its depth is not stated, so a shaft tip reaching past the knob's
  closed top would NOT be detected.
OMITTED: skirt and upper-body profile, flutes, pointer, the set screw and its hole, and
  the set screw's height above the underside (none of them stated by the listing).
"""
import argparse
import json

import cadquery as cq

BASE_D = 19.0
HEIGHT = 14.6
BORE_D = 6.35

ap = argparse.ArgumentParser()
ap.add_argument("out")
a = ap.parse_args()

model = cq.Workplane("XY").circle(BASE_D / 2).circle(BORE_D / 2).extrude(HEIGHT)
cq.exporters.export(model, a.out)
bb = model.val().BoundingBox()
print(json.dumps({"wrote": a.out, "bbox": [bb.xmin, bb.ymin, bb.zmin, bb.xmax, bb.ymax, bb.zmax]}))
