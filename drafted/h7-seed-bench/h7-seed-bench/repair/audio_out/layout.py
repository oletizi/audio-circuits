"""The h7-seed-bench audio_out page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-bench/blocks/audio-out.ts`), per channel x (left, then right):
- the Seed level stage, U6 unit A / B inverting about VMID_PROTO: from SEED_AUDIO_OUT_x, C23 / C27
  (C_SO 10 uF) to OLVL_IN_x, with R29 / R37 (1 M) from SEED_AUDIO_OUT_x to GND; R30 / R38 (R_OLIN
  20.0 k) to OLVL_INV_x, U6's -IN; R31 / R39 (R_OLF 36.0 k) to OLVL_FB_x, the trimmer RV3 / RV4 (20 k)
  as a rheostat to SEL_OUT_SEED_x, U6's OUT;
- the selector J10 / J11 (1 x 3 header): pin 1 SEL_OUT_SEED_x, pin 2 OUT_COMMON_x, pin 3 CODEC_OUT_x;
  R32 / R40 (1 M) from CODEC_OUT_x to VMID_PROTO, R33 / R41 (1 M) from OUT_COMMON_x to VMID_PROTO;
- the common output stage: C24 / C28 (C_OIN 10 uF) from OUT_COMMON_x to OCOM_IN_x, U7 unit A / B's
  +IN, with R34 / R42 (R_OCBIAS 100 k) to VBIAS_OUT; U7 a follower onto OUT_OA_x; R35 / R43 (R_S
  100) to OUT_S_x; C25 / C29 (C_O 220 pF) to GND; C26 / C30 (C_DC 22 uF, + toward the op-amp) to
  FX_OUT_x; R36 / R44 (R_B 100 k) to GND.
Shared: R45 (33 k) from VA_PROTO to VBIAS_OUT, R46 (24 k) and C35 (10 uF) from VBIAS_OUT to GND; U6's
and U7's supply units on VA_PROTO and GND with C31 to C34.

Two channel bands, the left above the right, each read west to east, then the supply along the
bottom. In each band:
- the VMID row on top, from U6's +IN drop east past R32's and R33's tops to the VMID vertical X_VM on
  the east side, which joins the two bands' rows; VMID_PROTO's label at the left band's row's west end;
- the level row: SEED_AUDIO_OUT_x's label at the west, pointing west, R29 hanging to the band's GND
  row, C23 and R30 onto the OLVL_INV_x node into U6's -IN; the feedback under U6 through R31 and the
  trimmer to the SEL_OUT_SEED_x riser east of U6's OUT, the wiper onto the riser;
- the selector turned 90, its pins facing south, pin 1 west, pin 2 in the middle, pin 3 east: U6's
  OUT runs east and up into pin 1; pin 3 down and east onto CODEC_OUT_x, R32 rising from it to the VMID
  row, to CODEC_OUT_x's label, pointing east; pin 2 straight down to the common row, with R33 east
  from a tap on it and rising to the VMID row across the CODEC_OUT_x row (one crossing per band);
- the common row: C24 onto OCOM_IN_x into U7's +IN, R34 rising from that node to the band's VBIAS row;
  U7's OUT east past the follower tap (its loop under the body into -IN) through R35 onto OUT_S_x (C25
  hanging), C26 onto FX_OUT_x (R36 hanging) to FX_OUT_x's label, pointing east;
- the VBIAS row between the R33 row and U7, from R34's top east to the VBIAS vertical X_VB;
- the band's GND row at the bottom, to the GND vertical X_G at the east edge.
R46 and C35 hang from the right band's VBIAS row to its GND row east of FX_OUT_R's label; R45 rises
from the VA_PROTO row along the bottom to the right band's VBIAS row, across that band's GND row. The
VMID vertical crosses the left band's VBIAS and GND rows, the VBIAS vertical the left band's GND row.
The supply along the bottom: the VA_PROTO row from its label at the west past U6's and U7's supply
units and C31 to C34, east to R45; their GND row east to X_G.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
Amplifier_Operational:TLC272 units A and B + 300 west 100 north, - 300 west 100 south, output 300
east; unit C V+ (8) 100 west 300 north, V- (4) 100 west 300 south; Connector_Generic:Conn_01x03 pins
200 west, 1 at 100 north, 2 level, 3 at 100 south (at 90, the pins face south: 1 at 100 west, 2
level, 3 at 100 east, 200 south of the origin); Device:R_Potentiometer_Trim 1 150 north, 3 150 south,
2 (wiper) 150 east (at 90: 1 west, 3 east, wiper north); Device:R, Device:C and Device:C_Polarized pin
1 150 north, pin 2 150 south (at 90, pin 1 west; at 180, pin 1 south).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import above, below, east, fields  # noqa: E402

Y_L = 2300       # the left band's level row; the right band's is Y_L + DY
DY = 2300
D_VMID = -900    # the VMID row
D_OUT = -100     # U6's OUT, east and up into the selector's pin 1
D_PIN = -300     # the selector's pin ends
D_CODEC = -200   # the CODEC_OUT_x row
D_WIPER = 200    # the wiper's run east to the SEL_OUT_SEED_x riser
D_FB = 400       # the feedback row
D_R33 = 200      # R33's row, east from the tap on pin 2's drop
D_VBIAS = 300    # the VBIAS row
D_COM = 600      # the common row: C24, OCOM_IN_x, U7's +IN
D_LOOP = 1000    # U7's follower loop
D_GND = 1300     # the band's GND row
Y_VA = 6150      # the supply's VA_PROTO row
Y_GND_S = 6750   # the supply's GND row
X_SEED = 1000    # SEED_AUDIO_OUT_x's label
X_INV = 3100     # the OLVL_INV_x node, down to the feedback row
X_VMID_IN = 3400 # the VMID row's drop into U6's +IN
X_VMID_LABEL = 3200  # VMID_PROTO's label
X_SO = 4350      # the SEL_OUT_SEED_x riser
X_HDR = 5000     # the selector's origin, and pin 2's drop
X_CODEC = 5500   # R32's column on the CODEC_OUT_x row
X_R33 = 5800     # R33's far end rises here to the VMID row
X_CODEC_LABEL = 6200  # CODEC_OUT_x's label
X_OCOM = 6000    # the OCOM_IN_x node, R34
X_LOOP_W = 6200  # U7's follower loop rises here into -IN
X_TAP = 7050     # the OUT_OA_x tap
X_FX_LABEL = 8600  # FX_OUT_x's label
X_R45 = 9800     # R45's column
X_VM = 10000     # the VMID vertical
X_VB = 10150     # the VBIAS vertical
X_G = 10300      # the GND vertical
X_GND_LABEL = 1200  # GND's label
X_VA_LABEL = 1300   # VA_PROTO's label

PARTS = {}
FIELDS = {}
# (level row, R_SO_BLEED, C_SO, R_OLIN, R_OLF, trimmer, level unit, selector, R_COBIAS, R_OBIAS, C_OIN,
#  R_OCBIAS, common unit, R_S, C_O, C_DC, R_B)
BANDS = (
    (Y_L, "R29", "C23", "R30", "R31", "RV3", "U6:1", "J10", "R32", "R33", "C24", "R34", "U7:1", "R35", "C25",
     "C26", "R36"),
    (Y_L + DY, "R37", "C27", "R38", "R39", "RV4", "U6:2", "J11", "R40", "R41", "C28", "R42", "U7:2", "R43",
     "C29", "C30", "R44"),
)
for (y, r_bl, c_so, r_olin, r_olf, rv, u_lvl, sel, r_cob, r_ob, c_oin, r_ocb, u_com, r_s, c_o, c_dc,
     r_b) in BANDS:
    yc = y + D_COM
    PARTS[r_bl] = (1400, y + 150, 0, "none")
    PARTS[c_so] = (1900, y, 90, "none")
    PARTS[r_olin] = (2600, y, 90, "none")
    PARTS[r_olf] = (3400, y + D_FB, 90, "none")
    PARTS[rv] = (3900, y + D_FB, 90, "none")
    PARTS[u_lvl] = (3800, y + D_OUT, 0, "none")
    PARTS[sel] = (X_HDR, y + D_PIN - 200, 90, "none")
    PARTS[r_cob] = (X_CODEC, y - 450, 180, "none")
    PARTS[r_ob] = (5350, y + D_R33, 90, "none")
    PARTS[c_oin] = (5650, yc, 90, "none")
    PARTS[r_ocb] = (X_OCOM, yc - 150, 180, "none")
    PARTS[u_com] = (6600, yc + 100, 0, "none")
    PARTS[r_s] = (7350, yc + 100, 90, "none")
    PARTS[c_o] = (7650, yc + 250, 0, "none")
    PARTS[c_dc] = (8000, yc + 100, 90, "none")
    PARTS[r_b] = (8350, yc + 250, 0, "none")
    # Offsets in mm: horizontal parts' fields above them; hanging and rising parts' east of their
    # bodies; the trimmer's below it; U6's above its body; the selector's west of its body; U7's above
    # its OUT, east of the body, under the VBIAS row.
    FIELDS[r_bl] = east(1.778)
    FIELDS[c_so] = above(5.334, 3.048)
    FIELDS[r_olin] = above(4.445, 2.159)
    FIELDS[r_olf] = above(4.445, 2.159)
    FIELDS[rv] = below(3.81, 6.35)
    FIELDS[u_lvl] = fields((0, -10.16, None), (0, -7.62, None))
    FIELDS[sel] = fields((-5.08, -1.27, "right"), (-5.08, 1.27, "right"))
    FIELDS[r_cob] = east(1.778)
    FIELDS[r_ob] = above(4.445, 2.159)
    FIELDS[c_oin] = above(5.334, 3.048)
    FIELDS[r_ocb] = east(1.778)
    FIELDS[u_com] = fields((2.54, -7.62, "left"), (2.54, -5.08, "left"))
    FIELDS[r_s] = above(4.445, 2.159)
    FIELDS[c_o] = east(2.794)
    FIELDS[c_dc] = above(5.334, 3.048)
    FIELDS[r_b] = east(1.778)
# The bench's test pads on the four stage outputs (CR-BENCH-TEST-POINTS), Connector:TestPoint (pin 1 at
# the origin, its circle 130 mil from it). On each level stage's output, SEL_OUT_SEED_x, the pad lies
# east (rotation 270) of the riser on a short branch between U6's OUT row and the wiper's run, its
# fields over and under its circle; on each common stage's output, OUT_OA_x, it hangs (rotation 180)
# from the run between the OUT tap and R_S, its fields east of the circle.
D_TP_SO = 50      # the SEL_OUT_SEED_x pad's branch off the riser
X_TP_SO = X_SO + 150
X_TP_OA = 7150
TEST_PADS = {"L": ("TP20", "TP22"), "R": ("TP21", "TP23")}
for band, (tp_so, tp_oa) in enumerate(TEST_PADS.values()):
    PARTS[tp_so] = (X_TP_SO, Y_L + band * DY + D_TP_SO, 270, "none")
    FIELDS[tp_so] = fields((3.302, -2.286, None), (3.302, 2.286, None))
    PARTS[tp_oa] = (X_TP_OA, Y_L + band * DY + D_COM + 300, 180, "none")
    FIELDS[tp_oa] = fields((1.524, 2.286, "left"), (1.524, 4.572, "left"))
# The shared bias divider, on the right band's VBIAS row, and R45 rising from the VA_PROTO row.
Y_VB_R = Y_L + DY + D_VBIAS
PARTS["R46"] = (9300, Y_VB_R + 150, 0, "none")
PARTS["C35"] = (9550, Y_VB_R + 150, 0, "none")
PARTS["R45"] = (X_R45, Y_VA - 150, 180, "none")
FIELDS["R46"] = east(1.778)
FIELDS["C35"] = east(2.794)
FIELDS["R45"] = east(1.778)
# The supply along the bottom.
PARTS["U6:3"] = (1800, Y_VA + 300, 0, "none")
PARTS["U7:3"] = (2700, Y_VA + 300, 0, "none")
FIELDS["U6:3"] = fields((2.54, -1.27, "left"), (2.54, 1.27, "left"))
FIELDS["U7:3"] = fields((2.54, -1.27, "left"), (2.54, 1.27, "left"))
for ref, x in (("C31", 3600), ("C32", 4000), ("C33", 4400), ("C34", 4800)):
    PARTS[ref] = (x, Y_VA + 300, 0, "none")
    FIELDS[ref] = east(2.794)
RECT = (17.78, 27.94, 265.43, 175.26)
TITLE = "h7-seed-bench: audio_out"
PWR_FLAGS = 0
# Every port of this block reaches two or more pins, so copperhead drafted a wire for each; the draft's
# strokes are kept (net_strokes.json). No undrawn net.
UNDRAWN_STROKES = {}
