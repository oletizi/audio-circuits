"""The h7-seed-bench audio_in page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-bench/blocks/audio-in.ts`), per channel x (left, then right):
- the common input stage: R11 / R20 (R_RF 1.0 k) from FX_IN_x to IN_RF_x; C9 / C14 (C_RF 100 pF) and
  R12 / R21 (R_PD 22 M) from IN_RF_x to GND; C10 / C15 (C_IN 47 nF) to IN_AC_x; R13 / R22 (1.50 M)
  with C11 / C16 (110 pF) across it to node T, IN_T_x; R14 / R23 (1.00 M) from node T to VMID_PROTO,
  C12 / C17 (C_T 160 pF) from node T to GND; U4 (TLC2272) unit A / B a follower from node T to
  IN_COMMON_x;
- the selector J8 / J9 (1 x 3 header): pin 1 SEL_SEED_x, pin 2 IN_COMMON_x, pin 3 CODEC_IN_x, with
  R15 / R24 (1 M) from CODEC_IN_x to VMID_PROTO;
- the Seed level stage, U5 unit A / B inverting about VMID_PROTO: R16 / R25 (R_LIN 22.0 k) from
  SEL_SEED_x to LVL_INV_x, R17 / R26 (R_LF 15.0 k) to LVL_FB_x, the trimmer RV1 / RV2 (10 k) as a
  rheostat from LVL_FB_x to LVL_SENSE_x (wiper and pin 3); U5's OUT through R18 / R27 (R_S 2.2 k) to
  LVL_SENSE_x; C13 / C18 (C_SEED 10 uF) to SEED_AUDIO_IN_x, R19 / R28 (1 M) from there to GND.
U4's and U5's supply units on VA_PROTO and GND, with C19 to C22.

Two channel bands, the left above the right, each the same, read west to east; and the supply under
them. In each band, from the top:
- the VMID row: R14's top (rising from node T) east past R15's top to the level stage's +IN, and on
  east to a vertical down the east side, X_E, which joins the two bands' rows; VMID_PROTO's label at
  the left band's row's west end, pointing west;
- the level row: from the selector's pin 1, up and east through R16 onto LVL_INV_x, into U5's -IN;
  U5's OUT east through R18 onto LVL_SENSE_x, through C13 onto SEED_AUDIO_IN_x, which carries R19
  (hanging to the band's GND row) to its label, pointing east. The feedback runs under U5: from the
  LVL_INV_x node down and east through R17 and the trimmer to the LVL_SENSE_x riser, the wiper up
  onto the riser;
- the main row: FX_IN_x's label at the west, pointing west, R11 onto IN_RF_x (C9 and R12 hanging to
  the GND row), C10 onto IN_AC_x, R13 with C11 on a loop over it onto node T (C12 hanging, R14
  rising), into U4's +IN; U4's OUT east past a tap into the selector's pin 2, the follower loop under
  the body into -IN;
- the codec row: from the selector's pin 3, down and east past R15's foot (R15 rising to the VMID row,
  across the level row: one crossing per band) to CODEC_IN_x's label, pointing east;
- the band's GND row, its drops from C9, R12, C12 and R19.
The selector's pins face west, pin 1 at the top, so the Seed side leaves upward and the codec side
downward. The two bands' GND rows and the supply's GND row are joined by a vertical down the east
edge, X_G, east of the VMID vertical; the left band's GND row crosses the VMID vertical (one
crossing). GND's label at the left band's GND row's west end, pointing west.
- The supply, under the right band: the VA_PROTO row from its label at the west, pointing west, past
  U4's and U5's supply units (V+ up to it) and C19 to C22 hanging to the supply's GND row.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
Amplifier_Operational:TLC272 units A and B + 300 west 100 north, - 300 west 100 south, output 300
east; unit C V+ (8) 100 west 300 north, V- (4) 100 west 300 south; Connector_Generic:Conn_01x03 pins
200 west, 1 at 100 north, 2 level, 3 at 100 south; Device:R_Potentiometer_Trim 1 150 north, 3 150
south, 2 (wiper) 150 east (at 90: 1 west, 3 east, wiper north); Device:R, Device:C and
Device:C_Polarized pin 1 150 north, pin 2 150 south (at 90, pin 1 west; at 180, pin 1 south). The
op-amps' units are keyed `U4:<unit>` and `U5:<unit>` (`draughting/pages/page.py`, `instance_key`).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import above, below, east, fields  # noqa: E402

# One band's rows, relative to its main row Y; the left band's Y is Y_L, the right's Y_L + DY.
Y_L = 2600
DY = 2200
D_VMID = -1100   # the VMID row
D_LVL = -600     # the level row: U5's OUT, R18, C13, SEED_AUDIO_IN_x
D_INV = -500     # SEL_SEED_x and LVL_INV_x, U5's -IN
D_WIPER = -300   # the wiper's run east to the LVL_SENSE_x riser
D_FB = -100      # the feedback row, R17 and the trimmer
D_COMP = -300    # C11's loop over R13
D_LOOP = 400     # U4's follower loop
D_CODEC = 600    # the codec row
D_GND = 800      # the band's GND row
Y_VA = 5900      # the supply's VA_PROTO row
Y_GND_S = 6500   # the supply's GND row
X_FX = 1000      # FX_IN_x's label
X_GND_LABEL = 1000  # GND's label
X_VMID_LABEL = 3400  # VMID_PROTO's label
X_AC = 2650      # the IN_AC_x node, C11's loop
X_T = 3350       # node T, C11's loop
X_LOOP_W = 4000  # U4's follower loop rises here
X_TAP = 4850     # the IN_COMMON_x tap
X_SEL = 5000     # the selector's pins 1 and 3 turn here
X_R15 = 5950     # R15's column
X_INV = 6150     # the LVL_INV_x node, down to the feedback row
X_VMID_IN = 6300 # the VMID row's drop into U5's +IN
X_SENSE = 7600   # the LVL_SENSE_x riser
X_SEED = 8300    # the SEED_AUDIO_IN_x node, R19
X_SEED_LABEL = 8550  # SEED_AUDIO_IN_x's label
X_CODEC_LABEL = 6300  # CODEC_IN_x's label
X_E = 9500       # the VMID vertical
X_G = 9700       # the GND vertical
X_VA_LABEL = 5700  # VA_PROTO's label

PARTS = {}
FIELDS = {}
# (main row, R_RF, C_RF, R_PD, C_IN, C1, R1, C_T, R2, follower unit, selector, R_CBIAS, R_LIN, R_LF, trimmer,
#  level unit, R_S, C_SEED, R_BLEED)
BANDS = (
    (Y_L, "R11", "C9", "R12", "C10", "C11", "R13", "C12", "R14", "U4:1", "J8", "R15", "R16", "R17", "RV1",
     "U5:1", "R18", "C13", "R19"),
    (Y_L + DY, "R20", "C14", "R21", "C15", "C16", "R22", "C17", "R23", "U4:2", "J9", "R24", "R25", "R26", "RV2",
     "U5:2", "R27", "C18", "R28"),
)
for (y, r_rf, c_rf, r_pd, c_in, c_1, r_1, c_t, r_2, u_in, sel, r_cb, r_lin, r_lf, rv, u_lvl, r_s, c_seed,
     r_bleed) in BANDS:
    PARTS[r_rf] = (1350, y, 90, "none")
    PARTS[c_rf] = (1700, y + 150, 0, "none")
    PARTS[r_pd] = (2000, y + 150, 0, "none")
    PARTS[c_in] = (2350, y, 90, "none")
    PARTS[r_1] = (3000, y, 90, "none")
    PARTS[c_1] = (3000, y + D_COMP, 90, "none")
    PARTS[c_t] = (3550, y + 150, 0, "none")
    PARTS[r_2] = (3800, y - 150, 180, "none")
    PARTS[u_in] = (4400, y + 100, 0, "none")
    PARTS[sel] = (5400, y + 100, 0, "none")
    PARTS[r_cb] = (X_R15, y + 350, 180, "none")
    PARTS[r_lin] = (5650, y + D_INV, 90, "none")
    PARTS[r_lf] = (6450, y + D_FB, 90, "none")
    PARTS[rv] = (6950, y + D_FB, 90, "none")
    PARTS[u_lvl] = (6700, y + D_LVL, 0, "none")
    PARTS[r_s] = (7300, y + D_LVL, 90, "none")
    PARTS[c_seed] = (7950, y + D_LVL, 90, "none")
    PARTS[r_bleed] = (X_SEED, y + D_LVL + 150, 0, "none")
    # Offsets in mm. Horizontal parts' fields above them, R13's below (C11's loop is over it); the
    # hanging parts' east of their bodies; R14's (rising) east; the trimmer's below it; the op-amp
    # units' above their bodies; the selector's above its body.
    FIELDS[r_rf] = above(4.445, 2.159)
    FIELDS[c_rf] = east(2.794)
    FIELDS[r_pd] = east(1.778)
    FIELDS[c_in] = above(5.334, 3.048)
    FIELDS[r_1] = below(2.159, 4.445)
    FIELDS[c_1] = above(5.334, 3.048)
    FIELDS[c_t] = east(2.794)
    FIELDS[r_2] = east(1.778)
    FIELDS[u_in] = fields((0, -10.16, None), (0, -7.62, None))
    FIELDS[sel] = above(8.89, 6.35)
    FIELDS[r_cb] = east(1.778)
    FIELDS[r_lin] = above(4.445, 2.159)
    FIELDS[r_lf] = above(4.445, 2.159)
    FIELDS[rv] = below(3.81, 6.35)
    FIELDS[u_lvl] = fields((0, -10.16, None), (0, -7.62, None))
    FIELDS[r_s] = above(4.445, 2.159)
    FIELDS[c_seed] = above(5.334, 3.048)
    FIELDS[r_bleed] = east(1.778)
# The bench's test pads on the four stage outputs (CR-BENCH-TEST-POINTS), Connector:TestPoint (pin 1 at
# the origin, its circle 130 mil from it). On each follower's output, IN_COMMON_x, the pad hangs
# (rotation 180) from the follower loop's row under U4's body; on each level stage's output,
# LVL_OUT_x, it rises from the run between U5's OUT and R_S. Fields east of each circle.
X_TP_IN = 4400
X_TP_LVL = 7050
TEST_PADS = {"L": ("TP16", "TP18"), "R": ("TP17", "TP19")}
for band, (tp_in, tp_lvl) in enumerate(TEST_PADS.values()):
    PARTS[tp_in] = (X_TP_IN, Y_L + band * DY + D_LOOP + 100, 180, "none")
    FIELDS[tp_in] = fields((1.524, 2.286, "left"), (1.524, 4.572, "left"))
    PARTS[tp_lvl] = (X_TP_LVL, Y_L + band * DY + D_LVL - 200, 0, "none")
    FIELDS[tp_lvl] = fields((1.524, -5.08, "left"), (1.524, -2.794, "left"))
PARTS["U4:3"] = (6200, Y_VA + 300, 0, "none")
PARTS["U5:3"] = (7100, Y_VA + 300, 0, "none")
for ref, x in (("C19", 7900), ("C20", 8300), ("C21", 8700), ("C22", 9100)):
    PARTS[ref] = (x, Y_VA + 300, 0, "none")
    FIELDS[ref] = east(2.794)
FIELDS["U4:3"] = fields((2.54, -1.27, "left"), (2.54, 1.27, "left"))
FIELDS["U5:3"] = fields((2.54, -1.27, "left"), (2.54, 1.27, "left"))
RECT = (15.24, 27.94, 251.46, 170.18)
TITLE = "h7-seed-bench: audio_in"
PWR_FLAGS = 0
# Two ports reach one pin each on this page (R11's and R20's pin 1, FX_IN_L and FX_IN_R), so
# copperhead drafted no wire for them and the draft gives them no stroke. FX_IN_L and FX_IN_R are a
# family (netColorsOf: two or more nets sharing the prefix before the first underscore) with no
# drafted member, so each takes the default. A drawing choice, not a transcription.
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {"FX_IN_L": DEFAULT_STROKE, "FX_IN_R": DEFAULT_STROKE}
