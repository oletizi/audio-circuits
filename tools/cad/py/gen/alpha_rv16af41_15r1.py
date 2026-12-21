"""STEP model of the Alpha RV16AF-41-15R1-B10K potentiometer (Tayda A-2969).

Usage: alpha_rv16af41_15r1.py <out.step>

Frame (KiCad's 3D convention): origin on the shaft axis at the board surface (the plane
the leads narrow at), +Z up the shaft, model +Y = footprint -Y. The terminal row is at
model Y = -16, terminals 1-2-3 at X = -5, 0, +5.

Sources, all Taiwan Alpha Electronic Co. public documents:
  [A] "16mm Rotary Type, Metal Shaft Series" datasheet (alpha-pcb-mount-pot-RV16AF.pdf); a copy
      with the same page numbers: https://static.rapidonline.com/pdf/571098_v1.pdf (Rapid 571098_v1).
  [B] RV16AF-10-15R1 outline drawing SLH-202-079 (Alpha, as hosted by Mouser), p.2.

EXACT (stated by the datasheet):
  [A] p.3, RV16AF-41 outline: seating plane to bushing mounting face 10.7; shaft axis to
      terminal row 16; lead tail 5 beyond the seating plane; lead thickness 0.5; terminal
      pitch 5; can diameter 16.5, 9.1 deep behind the mounting face; bushing M7x0.75, 6.5
      long; anti-rotation tab 7.8 from the axis, 1.2 x 2.8 in section, on the axis's centre
      line at 90 degrees to the terminal row (front view; the mounting hole detail puts its
      Ø3 hole there too).
  [A] p.6, R1 shaft type, order code 15R1: shaft diameter 6.35, length L = 15 from the
      mounting face.
APPROXIMATE (cosmetic or not stated):
  lug width 2.0 and pin width 0.8 (fits the 1.2 hole); the height at which the lugs
  leave the can (3.1 behind the face, scaled off the p.3 side view); the tab's
  protrusion (1.2); the Ø17 frame plate, whose 1.0 thickness is not stated.
OMITTED:
  thread, shaft chamfer C0.5, knurl, the nut and washer (datums only: [B] p.2 gives
  nut 1.8 thick, 10 across flats, washer 0.4 thick, Ø12; drawn for the -10 type, the -41
  sheet shows no hardware), the can's rear embossing, the resistance-element detail.
"""
import argparse
import json

import cadquery as cq

D_MOUNT = 10.7
H_ROW = 16.0
PITCH = 5.0
TAIL = 5.0
LEAD_T = 0.5
BODY_D = 16.5
BODY_DEPTH = 9.1
BUSH_D = 7.0
BUSH_L = 6.5
SHAFT_D = 6.35
SHAFT_L = 15.0
TAB_R = 7.8
TAB_W, TAB_H = 1.2, 2.8

LUG_W = 2.0
PIN_W = 0.8
LUG_Z = D_MOUNT - 3.1
TAB_PROUD = 1.2
FRAME_D = 17.0
FRAME_T = 1.0


def cyl(d, z0, z1):
    return cq.Workplane("XY").workplane(offset=z0).circle(d / 2).extrude(z1 - z0)


def box(x0, x1, y0, y1, z0, z1):
    return cq.Workplane("XY").box(x1 - x0, y1 - y0, z1 - z0, centered=False).translate((x0, y0, z0))


ap = argparse.ArgumentParser()
ap.add_argument("out")
a = ap.parse_args()

model = cyl(BODY_D, D_MOUNT - BODY_DEPTH, D_MOUNT)
model = model.union(cyl(FRAME_D, D_MOUNT - FRAME_T, D_MOUNT))
model = model.union(cyl(BUSH_D, D_MOUNT, D_MOUNT + BUSH_L))
model = model.union(cyl(SHAFT_D, D_MOUNT + BUSH_L, D_MOUNT + SHAFT_L))
model = model.union(box(-TAB_R - TAB_W / 2, -TAB_R + TAB_W / 2, -TAB_H / 2, TAB_H / 2, D_MOUNT, D_MOUNT + TAB_PROUD))
for x in (-PITCH, 0.0, PITCH):
    model = model.union(box(x - LUG_W / 2, x + LUG_W / 2, -H_ROW - LEAD_T / 2, -(BODY_D / 2 - 1.0), LUG_Z - LEAD_T, LUG_Z))
    model = model.union(box(x - LUG_W / 2, x + LUG_W / 2, -H_ROW - LEAD_T / 2, -H_ROW + LEAD_T / 2, 0.0, LUG_Z))
    model = model.union(box(x - PIN_W / 2, x + PIN_W / 2, -H_ROW - LEAD_T / 2, -H_ROW + LEAD_T / 2, -TAIL, 0.0))

cq.exporters.export(model, a.out)
bb = model.val().BoundingBox()
print(json.dumps({"wrote": a.out, "bbox": [bb.xmin, bb.ymin, bb.zmin, bb.xmax, bb.ymax, bb.zmax]}))
