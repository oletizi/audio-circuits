"""The h7-seed-bench diff page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`diff` in `circuits/h7-seed-bench/blocks/codec-path.ts`, board codec build only; out.ts's
ids and wiring, analog.md section 7.1), per channel (left, then right): C62 and C66 (C_A+ 10 uF) from
VOUTx+ to OUT_AP_x, R75 and R79 (R_D1 20 k) to OUT_INV_x, U16's -IN; C63 and C67 (C_A- 10 uF) from
VOUTx- to OUT_AM_x, R76 and R80 (R_D2 20 k) to OUT_NI_x, U16's +IN; R77 and R81 (R_FO 19.1 k) with
C64 and C68 (C_FO 47 pF) from OUT_INV_x to CODEC_OUT_x, U16's OUT; R78 and R82 (R_GO 19.1 k) with C65
and C69 (C_GO 47 pF) from OUT_NI_x to VMID_PROTO. U16 (OPA1688, three units): unit A the left stage,
unit B the right; unit C V+ on VA_PROTO and V- on GND, with C70 and C71 (100 nF and 10 uF).

These are the h7 pedal's out page's difference-amplifier parts (`drafted/h7-platform/h7-pedal/repair/
out/layout.py`), with the same symbols and values, so the two bands take that page's placement for
them. What differs: the stage's output is the port CODEC_OUT_x and ends at its label east of the
feedback tap (no R_S, C_OUT, C_DC, R_B or pads on this block); the two bands' R_GO and C_GO return to
ONE net, VMID_PROTO, so the upper band's VMID row runs east to a vertical, X_VMID_E, down to the
lower band's VMID row, VMID_PROTO's label at the upper row's west end; and U16's supply unit, on
VA_PROTO and GND, stands east of that vertical between its own two rows, each with its label at the
east end.

Two bands, the left channel above the right, each read west to east:
- Into U16's +IN, the upper leg: VOUTx-'s label at the west, pointing west, C_A- and R_D2 onto the
  OUT_NI_x row, from which R_GO and C_GO rise side by side to the VMID row over it.
- Into U16's -IN, the lower leg: VOUTx+'s label, C_A+ and R_D1 onto the OUT_INV_x node; from the node
  the feedback goes down and east under U16 through R_FO, with C_FO on a second loop below it, to the
  tap east of U16's OUT, and on east to CODEC_OUT_x's label, pointing east.

The legs follow AIO-15 as the model has it: VOUTx+ to the inverting input, VOUTx- to the
non-inverting. U16's units stay at rotation 0, unmirrored (`page.place_ops`).

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
h7-platform:OPA1688xD units A and B +IN 300 west 100 north, -IN 300 west 100 south, OUT 300 east,
unit C V+ (8) 300 north and V- (4) 300 south; Device:R and Device:C pin 1 150 north, pin 2 150 south
(at 90, pin 1 west; at 180, pin 1 south).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import east, fields  # noqa: E402

# One band's rows; the right channel's band is DY lower.
DY = 2000
Y_VM = 1800          # the VMID row
Y_NI = 2300          # the OUT_NI_L row, U16A's +IN; also the VA_PROTO row
Y_OUT = 2400         # U16A's OUT and CODEC_OUT_L
Y_INV = 2500         # the OUT_INV_L row, U16A's -IN
Y_FO = 2800          # R_FO's loop
Y_FO2 = 3100         # C_FO's loop
Y_GND = 2900         # the supply unit's GND row
X_LABEL_VOUT = 1300  # the VOUT labels
X_LABEL_VMID = 2400  # VMID_PROTO's label
X_INV = 2650         # the OUT_INV_x node's tap into the feedback loops
X_OA = 4500          # the CODEC_OUT_x tap
X_LABEL_OUT = 4800   # CODEC_OUT_L's and CODEC_OUT_R's labels
X_VMID_E = 5900      # the vertical joining the two bands' VMID rows
X_LABEL_SUP = 7900   # VA_PROTO's and GND's labels

PARTS = {}
FIELDS = {}
# (band offset, C_A+, C_A-, R_D1, R_D2, R_FO, C_FO, R_GO, C_GO, unit)
BANDS = (
    (0, "C62", "C63", "R75", "R76", "R77", "C64", "R78", "C65", "U16:1"),
    (DY, "C66", "C67", "R79", "R80", "R81", "C68", "R82", "C69", "U16:2"),
)
for dy, c_ap, c_am, r_d1, r_d2, r_fo, c_fo, r_go, c_go, unit in BANDS:
    PARTS[c_am] = (1650, Y_NI + dy, 90, "none")
    PARTS[r_d2] = (2300, Y_NI + dy, 90, "none")
    PARTS[c_ap] = (1950, Y_INV + dy, 90, "none")
    PARTS[r_d1] = (2400, Y_INV + dy, 90, "none")
    PARTS[r_go] = (2800, 2150 + dy, 180, "none")
    PARTS[c_go] = (3300, 2150 + dy, 180, "none")
    PARTS[unit] = (4000, Y_OUT + dy, 0, "none")
    PARTS[r_fo] = (3400, Y_FO + dy, 90, "none")
    PARTS[c_fo] = (3400, Y_FO2 + dy, 90, "none")
    # Offsets in mm, as the pedal's out page sets them for the same parts.
    FIELDS[c_am] = fields((0, -5.334, None), (0, -3.048, None))
    FIELDS[r_d2] = fields((0, -4.445, None), (0, -2.159, None))
    FIELDS[c_ap] = fields((0, 3.048, None), (0, 5.334, None))
    FIELDS[r_d1] = fields((0, 2.159, None), (0, 4.445, None))
    FIELDS[r_go] = east(1.778)
    FIELDS[c_go] = east(2.794)
    FIELDS[unit] = fields((0, -10.16, None), (0, -7.62, None))
    FIELDS[r_fo] = fields((0, -4.445, None), (0, -2.159, None))
    FIELDS[c_fo] = fields((0, 3.048, None), (0, 5.334, None))
# The bench's test pads on the two stage outputs (CR-BENCH-TEST-POINTS): TP29 on CODEC_OUT_L, TP30 on
# CODEC_OUT_R, each standing on a branch rising from its output run between the feedback tap and the
# label (Connector:TestPoint at rotation 0: pin 1 at the origin, its circle 130 mil above it), with
# its fields east of the circle.
X_TP = 4650
TEST_PADS = {"L": "TP29", "R": "TP30"}
for band, (suffix, tp) in enumerate(TEST_PADS.items()):
    PARTS[tp] = (X_TP, Y_OUT + band * DY - 200, 0, "none")
    FIELDS[tp] = fields((1.524, -4.064, "left"), (1.524, -1.778, "left"))
PARTS["U16:3"] = (6700, 2600, 0, "none")
PARTS["C70"] = (7100, 2600, 0, "none")
PARTS["C71"] = (7500, 2600, 0, "none")
FIELDS["U16:3"] = fields((-3.81, -1.27, "right"), (-3.81, 1.27, "right"))
FIELDS["C70"] = east(2.794)
FIELDS["C71"] = east(2.794)
RECT = (17.78, 38.1, 223.52, 137.16)
TITLE = "h7-seed-bench: diff"
PWR_FLAGS = 0
# Four ports reach one pin each on this page (C62's, C63's, C66's and C67's pin 1), so copperhead
# drafted no wire for them and the draft gives them no stroke. Their names have no underscore, so by
# copperhead's own family rule (netColorsOf) each is a family of one, drawn in the default stroke, as
# on the pedal's out page. A drawing choice, not a transcription.
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {"VOUTL+": DEFAULT_STROKE, "VOUTL-": DEFAULT_STROKE, "VOUTR+": DEFAULT_STROKE,
                   "VOUTR-": DEFAULT_STROKE}
