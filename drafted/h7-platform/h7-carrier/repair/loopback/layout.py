"""The h7-carrier loopback page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-platform/carrier/loopback.ts`), per channel x (L, then R)
(CR-CARRIER-LOOPBACK-ATTENUATOR): the series resistor (R44, R48; 10.2 k) from VOUTx+ to VINx; the
shunt (R45, R49; 10.2 k) from VINx to VBIAS_x; VBIAS_x from 5V_A_CODEC through the top resistor (R46,
R50; 2 k) and to GND through the bottom resistor (R47, R51; 2 k), with its capacitor (C48, C49; 10 uF)
to GND; and the unused DAC leg VOUTx- to a test pad (TP11, TP12; CR-CARRIER-UNUSED-DAC-LEG). Ports
VOUTL+, VOUTL-, VOUTR+, VOUTR-, VINL, VINR, 5V_A_CODEC and GND; VBIAS_L and VBIAS_R are private.

Two channels side by side, L west and R east, drawn the same, between a 5V_A_CODEC row on top and a
GND row at the bottom, both from their hierarchical labels at the west edge. Per channel, read west to
east: VOUTx-'s label on its own row above the 5V_A_CODEC row, into its pad; VOUTx+'s label on the
signal row, through the series resistor (horizontal) to the VINx node and on to VINx's label; the
shunt hanging from the node to the VBIAS_x row, which runs east past the capacitor and the bottom
resistor (both hanging to GND) to the top resistor, which rises to the 5V_A_CODEC row east of VINx's
label. A drawing choice, not a transcription.

Symbol geometry (the pedal layouts', read from their drafts' lib_symbols): Device:R and Device:C pin 1
150 mil north, pin 2 150 mil south (at rotation 90, pin 1 west and pin 2 east); Connector:TestPoint
pin 1 at its origin, body north.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[5] / "draughting" / "pages"))
from page import above, east, fields  # noqa: E402

Y_LEG = 1700       # each VOUTx- row, above the 5V_A_CODEC row
Y_5V = 2100        # the 5V_A_CODEC row
Y_SIG = 2600       # each channel's signal row: VOUTx+ through the series resistor to VINx
Y_BIAS = 3400      # each VBIAS_x row
Y_GND = 4100       # the GND row
X_WEST = 2100      # the 5V_A_CODEC and GND labels
X_L = 2600         # channel L's VOUTL+ and VOUTL- labels
X_R = 5800         # channel R's VOUTR+ and VOUTR- labels

# Each channel's columns, as offsets from its labels' x.
D_SERIES = 500     # the series resistor's centre
D_NODE = 1000      # the VINx node, and the shunt
D_VIN = 1300       # VINx's label
D_CAP = 1500       # the bias capacitor
D_BOT = 1900       # the bias bottom resistor
D_TOP = 2300       # the bias top resistor

CHANNELS = {
    # x0, series, shunt, top, bottom, cap, pad, VOUTx+, VOUTx-, VINx
    "L": (X_L, "R44", "R45", "R46", "R47", "C48", "TP11", "VOUTL+", "VOUTL-", "VINL"),
    "R": (X_R, "R48", "R49", "R50", "R51", "C49", "TP12", "VOUTR+", "VOUTR-", "VINR"),
}

# ref: (x, y, rotation, mirror)
PARTS = {}
FIELDS = {}
for x0, series, shunt, top, bottom, cap, pad, _, _, _ in CHANNELS.values():
    PARTS[series] = (x0 + D_SERIES, Y_SIG, 90, "none")
    PARTS[shunt] = (x0 + D_NODE, Y_SIG + 350, 0, "none")
    PARTS[top] = (x0 + D_TOP, Y_SIG + 200, 0, "none")
    PARTS[cap] = (x0 + D_CAP, Y_BIAS + 300, 0, "none")
    PARTS[bottom] = (x0 + D_BOT, Y_BIAS + 300, 0, "none")
    PARTS[pad] = (x0 + D_SERIES, Y_LEG, 0, "none")
    FIELDS[series] = above(5.08, 2.54)
    FIELDS[shunt] = east(1.778)
    FIELDS[top] = east(1.778)
    FIELDS[cap] = east(2.794)
    FIELDS[bottom] = east(1.778)
    FIELDS[pad] = fields((1.27, -3.81, "left"), (1.27, -1.27, "left"))

RECT = (25.4, 25.4, 220.98, 109.22)
TITLE = "h7-carrier: loopback"
PWR_FLAGS = 0

# The four DAC-leg ports reach one pin each on this page (the series resistors' pin 1 and the pads),
# so copperhead drafted no wire for them. By copperhead's own family rule
# (`draughting/copperhead/src/kicad/draft/engine.ts`, netColorsOf: two or more nets sharing the prefix
# before the first underscore), none of VOUTL+, VOUTL-, VOUTR+ and VOUTR- has an underscore or shares
# its name with another net here, so each takes the default stroke, as the pedal's codec_sup page's
# one-pin ports do. A drawing choice, not a transcription.
UNDRAWN_STROKES = {
    "VOUTL+": "(stroke (width 0.254) (type default))",
    "VOUTL-": "(stroke (width 0.254) (type default))",
    "VOUTR+": "(stroke (width 0.254) (type default))",
    "VOUTR-": "(stroke (width 0.254) (type default))",
}
