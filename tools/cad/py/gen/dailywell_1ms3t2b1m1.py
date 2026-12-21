"""STEP model of the Dailywell 1MS3T2B1M1QES mini toggle (Tayda A-3670): SPDT ON-OFF-ON,
T2 short lever, B1 threaded bushing, M1 solder lugs.

Usage: dailywell_1ms3t2b1m1.py <out.step>

Frame: origin on the bushing axis, Z up the bushing, Z = 0 at the outer face of the
epoxy seal (the plane the lugs leave), lugs down to Z = -3.96. The lug row runs along X,
lug 2 on the axis, model +Y = footprint -Y. Each lug blade's 2.03 width runs ACROSS the row
(along Y) and its thickness along it (p.3 bottom view), as the footprint's oval slots expect
(1.0 along the row, 2.3 across).

Source: Dailywell "1M Series Miniature Toggle Switches" (Dailywell_10082019_1M Series.pdf).
EXACT (p.3, SPDT outline): body 12.70 x 6.86; body 8.89 deep (epoxy seal excluded);
  bushing 8.89 high, thread 1/4-40 UNS-2A (6.35 major); epoxy seal 0.76; lug pitch 4.70;
  lug width 2.03 (across the row, bottom view); lugs project 3.96 beyond the epoxy seal.
  p.1 order table and p.5 actuator options: T2 lever 5.08 high above the bushing top,
  Ø2.67 (.105 in). p.10: 1/4 nut 1.57 thick, 7.92 across flats; lockwasher 0.46 thick.
APPROXIMATE: lug thickness (0.5, not stated); the lever is drawn straight up (the
  drawing shows it swung off-centre); the epoxy seal is a slab over the whole rear face
  (the drawing shows it only round the lugs); lug hole omitted.
OMITTED: the keyway flat on the bushing, thread, the nut and lockwasher (datums only), the
  terminal solder holes, the body's moulded notches.
"""
import argparse
import json

import cadquery as cq

BODY_X, BODY_Y, BODY_H = 12.70, 6.86, 8.89
EPOXY = 0.76
BUSH_D, BUSH_H = 6.35, 8.89
LEVER_D, LEVER_H = 2.67, 5.08
PITCH = 4.70
LUG_W, LUG_LEN = 2.03, 3.96
LUG_T = 0.5

ap = argparse.ArgumentParser()
ap.add_argument("out")
a = ap.parse_args()

top_body = EPOXY + BODY_H
top_bush = top_body + BUSH_H
model = cq.Workplane("XY").box(BODY_X, BODY_Y, EPOXY, centered=(True, True, False))
model = model.union(cq.Workplane("XY").workplane(offset=EPOXY).rect(BODY_X, BODY_Y).extrude(BODY_H))
model = model.union(cq.Workplane("XY").workplane(offset=top_body).circle(BUSH_D / 2).extrude(BUSH_H))
model = model.union(cq.Workplane("XY").workplane(offset=top_bush).circle(LEVER_D / 2).extrude(LEVER_H))
for x in (-PITCH, 0.0, PITCH):
    model = model.union(
        cq.Workplane("XY").box(LUG_T, LUG_W, LUG_LEN, centered=(True, True, False)).translate((x, 0, -LUG_LEN))
    )

cq.exporters.export(model, a.out)
bb = model.val().BoundingBox()
print(json.dumps({"wrote": a.out, "bbox": [bb.xmin, bb.ymin, bb.zmin, bb.xmax, bb.ymax, bb.zmax]}))
