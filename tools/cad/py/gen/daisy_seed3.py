"""STEP model of the Electrosmith Daisy Seed3, from the Seed3 datasheet.

Usage: daisy_seed3.py <out.step>

Frame: origin midway between the two header rows and along the row's centre, Z = 0 at the
board's UNDERSIDE, Z up through the board; header pins go down to Z = -8.4. The long
axis is Y; the USB-C connector is at +Y. Rows at X = +/-7.62, pins at Y = (i - 9.5) * 2.54.

Source: Electrosmith "Daisy Seed3" datasheet (Daisy_Seed3_datasheet.pdf).
EXACT: p.8 Technical Drawing - board 51 x 18, 1.6 thick; 3.25 from the board's top to the
  top of the tallest part (the USB-C connector); USB-C overhangs the board edge by 1.55
  and is 8.34 wide; header pins 8.4 below the board underside. p.9 Landing Pattern - two
  rows 15.24 apart, 20 holes per row at 2.54, first to last 48.26.
APPROXIMATE: the board is centred on the pin rows (end margin 1.37 each, assumed
  symmetric); the USB-C shell is a box 6.25 long inside the board edge (scaled off the
  p.8 drawing; the datasheet does not dimension it) centred across the width; pins are
  0.64 mm square (the standard post size, not stated by the datasheet).
OMITTED: the black header strip between the board and the pins (its thickness is not
  stated: the 8.4 is taken to the board underside), every SMD part other than the USB-C
  shell (all lower than it), the buttons, the mounting/pad holes.
"""
import argparse
import json

import cadquery as cq

BOARD_L, BOARD_W, BOARD_T = 51.0, 18.0, 1.6
TOP_H = 3.25
USB_OVER, USB_W = 1.55, 8.34
USB_INSIDE = 6.25
PIN_BELOW = 8.4
ROW = 15.24
PITCH = 2.54
N = 20
PIN = 0.64

ap = argparse.ArgumentParser()
ap.add_argument("out")
a = ap.parse_args()

model = cq.Workplane("XY").box(BOARD_W, BOARD_L, BOARD_T, centered=(True, True, False))
usb_len = USB_OVER + USB_INSIDE
usb_y0 = BOARD_L / 2 - USB_INSIDE
usb = (
    cq.Workplane("XY")
    .box(USB_W, usb_len, TOP_H, centered=(True, False, False))
    .translate((0, usb_y0, BOARD_T))
)
model = model.union(usb)
for side in (-1, 1):
    for i in range(N):
        y = (i - (N - 1) / 2) * PITCH
        model = model.union(
            cq.Workplane("XY").box(PIN, PIN, PIN_BELOW + BOARD_T, centered=(True, True, False)).translate((side * ROW / 2, y, -PIN_BELOW))
        )

cq.exporters.export(model, a.out)
bb = model.val().BoundingBox()
print(json.dumps({"wrote": a.out, "bbox": [bb.xmin, bb.ymin, bb.zmin, bb.xmax, bb.ymax, bb.zmax]}))
