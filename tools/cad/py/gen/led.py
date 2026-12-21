"""STEP model of a round red diffused through-hole LED: 5 mm (Tayda A-7956) or 3 mm (Tayda A-261).

Usage: led.py <out.step> --size 5|3

Tayda's own drawings could not be read (taydaelectronics.com refuses automated requests),
so the outline is the public datasheet of a red diffused LED of the same package class,
and the model says so rather than claiming to be Tayda's part:
  5 mm: Kingbright WP7113ID, "Package Dimensions" p.1.
  3 mm: Kingbright WP710A10ID, "Package Dimensions" p.1.
Tolerance on every figure is +/-0.25 mm (their note 2).

Frame: origin on the lens axis, Z = 0 at the flange's underside, Z up through the dome.
Leads run along Y at +/-1.27: cathode (the shorter lead) at +Y, anode at -Y.

EXACT (that datasheet): 5 mm - lens Ø5.0, flange Ø5.9, flange 1.0 thick, 8.6 from the
  flange underside to the dome tip, leads 0.5 square on 2.54 pitch, 27 min long, cathode
  1.5 shorter. 3 mm - lens Ø2.9, flange Ø3.2, flange 1.0 thick, 5.4 from the flange
  underside to the tip, leads 0.5 square on 2.54 pitch, 27 min long.
APPROXIMATE: the dome is a hemisphere on a cylinder; the Tayda part is listed as a flat
  top, which is shorter, so this model is the taller of the two; the 3 mm cathode lead is also
  drawn 1.5 shorter than the anode.
OMITTED: the cathode flat on the flange (so a 3 mm flange stays a 3.2 mm round, wide enough
  to count as the seat), the 0.7 mm stand-off ribs under the flange, the lead kink, the die and the
  reflector cup.
"""
import argparse
import json

import cadquery as cq

SPECS = {
    # lens dia, flange dia, flange thickness, height flange underside -> tip
    "5": (5.0, 5.9, 1.0, 8.6),
    "3": (2.9, 3.2, 1.0, 5.4),
}
PITCH = 2.54
LEAD = 0.5
ANODE_LEN = 27.0
CATHODE_LEN = ANODE_LEN - 1.5

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--size", required=True, choices=sorted(SPECS))
a = ap.parse_args()
lens_d, flange_d, flange_t, height = SPECS[a.size]

r = lens_d / 2
flange = cq.Workplane("XY").circle(flange_d / 2).extrude(flange_t)
body = cq.Workplane("XY").workplane(offset=flange_t).circle(r).extrude(height - flange_t - r)
dome = cq.Workplane("XY").add(cq.Solid.makeSphere(r, cq.Vector(0, 0, height - r), angleDegrees1=0, angleDegrees2=90))
model = flange.union(body).union(dome)
cathode = cq.Workplane("XY").box(LEAD, LEAD, CATHODE_LEN, centered=(True, True, False)).translate((0, PITCH / 2, -CATHODE_LEN))
anode = cq.Workplane("XY").box(LEAD, LEAD, ANODE_LEN, centered=(True, True, False)).translate((0, -PITCH / 2, -ANODE_LEN))
model = model.union(cathode).union(anode)

cq.exporters.export(model, a.out)
bb = model.val().BoundingBox()
print(json.dumps({"wrote": a.out, "bbox": [bb.xmin, bb.ymin, bb.zmin, bb.xmax, bb.ymax, bb.zmax]}))
