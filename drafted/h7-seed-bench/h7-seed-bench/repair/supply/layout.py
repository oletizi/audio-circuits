"""The h7-seed-bench supply page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`supply` in `circuits/h7-seed-bench/blocks/codec-path.ts`, the codec path's own 5V_A,
board codec build only): U15 (TPS7A4901) makes 5V_A from VIN_9V, IN and EN on VIN_9V, NC (3) and
DNC (7) no-connects; C58 on VIN_9V; R72 and R73 the feedback divider, C61 from OUT to FB, C60 on
NR/SS, C59 on 5V_A; R74 (0 ohm) from 5V_A to 5V_A_CODEC.

These are the parts of the h7 pedal's ldo_vmid page's LDO section (U4, C25, R19, R20, C28, C27, C26
and R21 there; `drafted/h7-platform/h7-pedal/repair/ldo_vmid/layout.py`), with the same values and
symbols and the same nets but VIN_9V for VIN_A, and without TP5 and the VMID section. So this page
takes that section's placement and wiring: one band between a VIN_9V row on top and a GND row at
the bottom, both from their hierarchical labels at the west edge. C58 across the rows by the labels;
a riser from VIN_9V into U15's IN and EN; U15's OUT east on the 5V_A row, with R72, C61, C59 and R74
on it and 5V_A's label at the east end; R74 down onto the 5V_A_CODEC row and its label under
5V_A's. U15's FB drops and runs east on the FB row under R72 and C61, R73 hanging from it to GND;
C60 hangs from NR/SS to GND and crosses the FB row (one crossing: NR/SS sits between OUT and FB on
the symbol, inside the loop OUT-R72-FB, as on the pedal's page).

Symbol geometry (read from the draft's lib_symbols), at rotation 0: Device:R and Device:C pin 1
150 mil north, pin 2 150 mil south; h7-platform:TPS7A4901DGN IN (8), NC (3), EN (5) 300 mil west at
100 north, 0 and 100 south, OUT (1), NR/SS (6), FB (2) 300 east likewise, DNC (7) 300 north, GND (4)
and PowerPAD (9) both 300 south.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import east, fields  # noqa: E402

Y_VIN = 2400       # the VIN_9V row
Y_5V = 2900        # U15's OUT east: the 5V_A row
Y_FB = 3500        # the FB row under R72 and C61
Y_CODEC = 3500     # R74's foot east to 5V_A_CODEC's label
Y_GND = 4500       # the GND row
X_WEST = 1300      # the VIN_9V and GND labels
X_VTAP = 1950      # VIN_9V's riser into U15's IN and EN
X_FB = 2800        # U15's FB drop
X_OUT = 5500       # the 5V_A and 5V_A_CODEC labels
X_TP = 5300        # the two test pads' branches

# key: (x, y, rotation, mirror)
PARTS = {
    "C58": (1650, 3450, 0, "none"),
    "U15": (2400, 3000, 0, "none"),
    "C60": (2950, 3150, 0, "none"),
    "R72": (3400, 3200, 0, "none"),
    "R73": (3400, 3800, 0, "none"),
    "C61": (3850, 3200, 0, "none"),
    "C59": (4300, 3500, 0, "none"),
    "R74": (5100, 3200, 0, "none"),
    # The bench's test pads (CR-BENCH-TEST-POINTS), Connector:TestPoint (pin 1 at the origin, its
    # circle 130 mil from it): TP27 on 5V_A, rising from the 5V_A row east of R74; TP28 on
    # 5V_A_CODEC, hanging (rotation 180) from R74's foot run.
    "TP27": (X_TP, Y_5V - 200, 0, "none"),
    "TP28": (X_TP, Y_CODEC + 200, 180, "none"),
}

# Offsets in mm, as the pedal's ldo_vmid page sets them for the same parts.
FIELDS = {
    "C58": east(2.794),
    "U15": fields((0, -12.7, None), (0, -10.16, None)),
    "C60": east(2.794),
    "R72": east(1.778),
    "R73": east(1.778),
    "C61": east(2.794),
    "C59": east(2.794),
    "R74": east(1.778),
    "TP27": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP28": fields((1.524, 2.286, "left"), (1.524, 4.572, "left")),
}
# The pedal's rectangle with its east edge brought in to 5V_A_CODEC's label (the VMID section is not here).
RECT = (21.59, 53.34, 172.72, 119.38)
TITLE = "h7-seed-bench: supply"
PWR_FLAGS = 0
# On the box version's page 5V_A_CODEC reached one pin (R74's pin 2) and took a stroke named here. On
# the bench it also reaches TP28, so copperhead drafts it and the draft gives its stroke: none is named.
UNDRAWN_STROKES = {}
