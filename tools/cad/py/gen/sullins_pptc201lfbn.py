"""STEP model of the Sullins PPTC201LFBN-RC: 20-position, 2.54 mm, single-row straight
female header (Digi-Key S7018-ND).

Usage: sullins_pptc201lfbn.py <out.step>

Frame: origin at the centre of the row on the board's top surface, row along X (pin 1
at X = -24.13), Z up. The insulator stands on the board.

Source: Sullins "Female Headers, .100 in contact centers" (Female_Headers.100_DS.pdf), p.1.
EXACT: straight single-row "LFB" body 0.335 in (8.509 mm) high (the table prints 8.50);
  tail 0.126 in (3.20 mm) below the board; single-row width 2.54; 20-position overall
  length 2.020 in (51.30 mm), first-to-last contact 1.900 in (48.26 mm); mating insertion
  depth 0.236 in (6.00 mm).
APPROXIMATE: the tail section (0.75 x 0.40, as labelled on the drawing, orientation
  assumed with the 0.75 across the row); the insulator is a plain box.
OMITTED: the contact receptacles and their entry chamfers, the stand-off ribs, the
  insulator's moulded relief, and the contact depth inside the body (only the insertion
  depth is recorded).
"""
import argparse
import json

import cadquery as cq

N = 20
PITCH = 2.54
HEIGHT = 8.509
WIDTH = 2.54
LENGTH = 51.30
TAIL = 3.20
TAIL_W, TAIL_T = 0.75, 0.40

ap = argparse.ArgumentParser()
ap.add_argument("out")
a = ap.parse_args()

model = cq.Workplane("XY").box(LENGTH, WIDTH, HEIGHT, centered=(True, True, False))
for i in range(N):
    x = (i - (N - 1) / 2) * PITCH
    model = model.union(cq.Workplane("XY").box(TAIL_W, TAIL_T, TAIL, centered=(True, True, False)).translate((x, 0, -TAIL)))

cq.exporters.export(model, a.out)
bb = model.val().BoundingBox()
print(json.dumps({"wrote": a.out, "bbox": [bb.xmin, bb.ymin, bb.zmin, bb.xmax, bb.ymax, bb.zmax]}))
