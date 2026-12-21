"""Write a STEP part with round pins for tests.

fixture_part.py <out.step> --seat Z --pin X Y [--pin X Y ...]

Pin positions are in FOOTPRINT coordinates (Y down), so the part lines up with a footprint
whose pads are at those places under the identity transform. The body is 10 x 6 x 4 mm
centred on the pins' centroid with its underside at z = Z; each pin is a 0.8 mm cylinder
from 3 mm below the board up into the body.
"""
import argparse

import cadquery as cq

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--seat", type=float, required=True)
ap.add_argument("--pin", nargs=2, type=float, action="append", required=True)
a = ap.parse_args()

cx = sum(p[0] for p in a.pin) / len(a.pin)
cy = sum(-p[1] for p in a.pin) / len(a.pin)
part = cq.Workplane("XY").box(10, 6, 4, centered=(True, True, False)).translate((cx, cy, a.seat))
for x, y in a.pin:
    pin = cq.Workplane("XY").circle(0.4).extrude(a.seat + 1 + 3).translate((x, -y, -3))
    part = part.union(pin)
cq.exporters.export(part, a.out)
