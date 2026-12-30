"""The h7-seed-stack-power board's power page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

COPIED FROM THE BENCH'S (`drafted/h7-seed-bench/h7-seed-bench/repair/power/layout.py`) LESS J22 (h7 Seed
stack plan 2, Task 5). The stack's power block is the bench's without its 9V junction J22: the 9V arrives
through the stack header instead, so VIN_JACK is the block's port `power_VIN_JACK` (D1.2 and D2.2), and
J22's GND pad is gone from GND. What changed from the bench's file, and nothing else:
- J22's PARTS and FIELDS entries are removed.
- power_VIN_JACK's port label stands where J22's +9V pad stood (X_VIN_JACK_LABEL, Y_VIN), pointing west,
  and the net's wires are the bench's VIN_JACK wires from that point.
- GND's label moves from X 1100 to X_GND_LABEL 1400, under the port label: the bench's row ran west to
  1100 past J22's GND drop at 1400, and with that drop gone the run west of 1400 reached nothing but the
  label (300 mil of wire removed).
- TITLE names this board.

The block (`circuits/h7-seed-bench/blocks/power.ts`, the box version's with the DC jack moved off the
board, less J22 on the stack): D1 (1N5819) from VIN_JACK to VIN_MOD and D2 (1N5819) from
VIN_JACK to VIN_9V; C1 (10 uF) and C2 (100 nF) on VIN_9V; U1 (R-78E3.3-0.5) from VIN_9V to 3V3_PROTO,
with C3 (100 nF) and C4 (10 uF), and the four 0 ohm links R1 to V_COIL, R2 to V_LED, R3 to V_MIDI and
R4 to 3V3_PU; U2 (LM2940CT-12) from VIN_9V to VA_PROTO, with C5 (100 uF), C7 (100 nF), C8 (10 uF) and
R5 (2.2 k minimum load); R6 and R7 (100 k each) divide VA_PROTO to VMID_DIV, C6 (10 uF) at the node,
R8 (10 k) to VMID_BUF_IN; U3 (TLC2272): unit A a follower from VMID_BUF_IN to VMID_PROTO, unit B a
follower of VMID_BUF_IN driving nothing (VMID_SPARE), unit C V+ on VA_PROTO and V- on GND. The bench's
thirteen test pads (CR-BENCH-TEST-POINTS): TP1-TP8 on the rails, TP9 on VMID_PROTO, TP10-TP13 ground loops.

One band, read west to east, between a VIN_9V row on top and a GND row along the bottom:
- The entry: power_VIN_JACK's port label at the west, where the bench's J22 +9V pad stood. VIN_JACK
  runs east to a node: up from it and east through D1 to VIN_MOD's label, and straight east through
  D2 onto the VIN_9V row.
- The VIN_9V row: C1 and C2 hang from it to GND; VIN_9V's label on a stub rising from it; a drop
  into U1's IN, and the row on east to a drop into U2's IN.
- The 3V3 section: U1's OUT east on the 3V3_PROTO row past C3 and C4 (hanging to GND) to a bus,
  which runs down the four links' rows; each link east to its rail's label.
- The VA section: U2's OUT east on the VA_PROTO row, VA_PROTO's label on a stub rising from it, past
  C5, C7, C8 and R5 (hanging to GND), U3's supply unit (V+ up to the row, V- down to GND), and R6;
  R6 and R7 stack down to GND with the VMID_DIV node between them, which runs east past C6 (hanging
  to GND) and R8 to the buffer node; the node into unit A's +IN, and down into unit B's +IN.
- Each U3 follower's OUT east to a tap, its loop down, west under the body and up into its -IN;
  VMID_PROTO's label on a stub rising from unit A's tap.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
Connector:TestPoint pin 1 at the origin, its circle 130 mil north; Diode:1N5819 1 (K) 150 west, 2 (A) 150 east (at 180, K east); Device:R,
Device:C and Device:C_Polarized (pin 1 the + terminal) pin 1 150 north, pin 2 150 south (at 90, pin 1
west); Converter_DCDC:R-78E3.3-0.5 and Regulator_Linear:L7812 IN (1) 300 west, OUT (3) 300 east, GND
(2) 300 south; Amplifier_Operational:TLC272 units A and B + 300 west 100 north, - 300 west 100 south,
output 300 east; unit C V+ (8) 100 west 300 north, V- (4) 100 west 300 south. U3's units are keyed
`U3:<unit>` (`draughting/pages/page.py`, `instance_key`).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import above, below, east, fields  # noqa: E402

Y_MOD = 2000         # D1 east to VIN_MOD's label
Y_VIN = 2400         # the VIN_JACK and VIN_9V row
Y_VIN_LABEL = 2200   # VIN_9V's label, on a stub rising from the row
Y_REG = 3000         # the 3V3_PROTO and VA_PROTO rows, the regulators' IN and OUT
Y_VA_LABEL = 2700    # VA_PROTO's label, on a stub rising from its row
Y_LINK = (3000, 3400, 3800, 4200)  # R1 to R4, each link's row
Y_DIV = 3400         # the VMID_DIV node and row
Y_LOOP_A = 3800      # unit A's follower loop
Y_LOOP_B = 4600      # unit B's
Y_VMID_LABEL = 3200  # VMID_PROTO's label, on a stub rising from unit A's tap
Y_GND = 4900         # the GND row
X_GND_LABEL = 1400   # GND's label (the bench's 1100; see the docstring)
X_VIN_JACK_LABEL = 1400  # power_VIN_JACK's port label, where the bench's J22 +9V pad stood (J22 at 1200, pad 200 east)
X_JNODE = 1700      # VIN_JACK's node, up to D1
X_MOD_LABEL = 2400   # VIN_MOD's label
X_VIN_LABEL = 3100   # VIN_9V's label stub
X_U1_DROP = 3300     # VIN_9V's drop into U1's IN
X_BUS = 4900         # the 3V3_PROTO bus down the links' rows
X_LINK_LABEL = 5600  # the rails' labels
X_U2_DROP = 6000     # VIN_9V's drop into U2's IN
X_VA_LABEL = 6850    # VA_PROTO's label stub
X_BUF = 9500         # the VMID_BUF_IN node, down to unit B
X_LOOP_W = 9600      # the follower loops rise here into -IN
X_LOOP_E = 10450     # the follower loops leave the outputs here
X_TP_MOD = 2300      # TP4's branch off D1's run to VIN_MOD
X_TP_VIN = 4300      # TP3's branch off the VIN_9V row
X_TP_3V3 = 4750      # TP8's branch off the 3V3_PROTO row
X_TP_LINK = 5500     # TP5, TP6, TP7 and TP1's branches off the links' runs
D_TP_LINK = 150      # how far each link's pad rises from its run
X_TP_VA = 7150       # TP2's branch off the VA_PROTO row
Y_TP_VMID = 3250     # TP9's branch off VMID_PROTO's label stub
X_TP_GND = (1700, 2100, 2500, 2900)  # the four ground loops under the GND row

# key: (x, y, rotation, mirror); a multi-unit part's units as <ref>:<unit>
PARTS = {
    "D1": (2000, Y_MOD, 180, "none"),
    "D2": (2000, Y_VIN, 180, "none"),
    "C1": (2400, 2700, 0, "none"),
    "C2": (2800, 2700, 0, "none"),
    "U1": (3700, Y_REG, 0, "none"),
    "C3": (4200, 3150, 0, "none"),
    "C4": (4600, 3150, 0, "none"),
    "R1": (5250, Y_LINK[0], 90, "none"),
    "R2": (5250, Y_LINK[1], 90, "none"),
    "R3": (5250, Y_LINK[2], 90, "none"),
    "R4": (5250, Y_LINK[3], 90, "none"),
    "U2": (6400, Y_REG, 0, "none"),
    "C5": (7000, 3150, 0, "none"),
    "C7": (7350, 3150, 0, "none"),
    "C8": (7700, 3150, 0, "none"),
    "R5": (8050, 3150, 0, "none"),
    "U3:3": (8450, 3300, 0, "none"),
    "R6": (8700, 3150, 0, "none"),
    "R7": (8700, 3650, 0, "none"),
    "C6": (9050, 3550, 0, "none"),
    "R8": (9300, Y_DIV, 90, "none"),
    "U3:1": (10050, 3500, 0, "none"),
    "U3:2": (10050, 4300, 0, "none"),
    # The bench's test pads (CR-BENCH-TEST-POINTS), Connector:TestPoint and its ground loops (pin 1 at
    # the origin, the circle 130 mil from it): each rail's pad rises from a branch off its run (VIN_MOD's
    # hangs, rotation 180, clear of the caption);
    # VMID_PROTO's lies west (rotation 90) of its label stub; the four GND loops hang (rotation 180)
    # under the GND row nearest the supply entry.
    "TP4": (X_TP_MOD, Y_MOD + 100, 180, "none"),
    "TP3": (X_TP_VIN, Y_VIN - 200, 0, "none"),
    "TP8": (X_TP_3V3, Y_REG - 200, 0, "none"),
    "TP5": (X_TP_LINK, Y_LINK[0] - D_TP_LINK, 0, "none"),
    "TP6": (X_TP_LINK, Y_LINK[1] - D_TP_LINK, 0, "none"),
    "TP7": (X_TP_LINK, Y_LINK[2] - D_TP_LINK, 0, "none"),
    "TP1": (X_TP_LINK, Y_LINK[3] - D_TP_LINK, 0, "none"),
    "TP2": (X_TP_VA, Y_REG - 200, 0, "none"),
    "TP9": (X_LOOP_E - 150, Y_TP_VMID, 90, "none"),
    "TP10": (X_TP_GND[0], Y_GND + 100, 180, "none"),
    "TP11": (X_TP_GND[1], Y_GND + 100, 180, "none"),
    "TP12": (X_TP_GND[2], Y_GND + 100, 180, "none"),
    "TP13": (X_TP_GND[3], Y_GND + 100, 180, "none"),
}

# Offsets in mm. Hanging parts' fields east of the body; the links' and R8's centred above their
# rows; the regulators' centred above their bodies; D1's above it and D2's below; J3's below its body;
# U3's supply unit's above the VA_PROTO row, the followers' above their bodies.
FIELDS = {
    "D1": above(4.445, 2.413),
    "D2": below(2.794, 5.08),
    "C1": east(2.794),
    "C2": east(2.794),
    "U1": fields((0, -7.62, None), (0, -5.08, None)),
    "C3": east(2.794),
    "C4": east(2.794),
    "R1": above(4.445, 2.159),
    "R2": above(4.445, 2.159),
    "R3": above(4.445, 2.159),
    "R4": above(4.445, 2.159),
    "U2": fields((0, -7.62, None), (0, -5.08, None)),
    "C5": east(2.794),
    "C7": east(2.794),
    "C8": east(2.794),
    "R5": east(1.778),
    "U3:3": fields((-2.54, -15.24, None), (-2.54, -12.7, None)),
    "R6": east(1.778),
    "R7": east(1.778),
    "C6": east(2.794),
    "R8": above(4.445, 2.159),
    # U3A's are higher than the box version's, clear of TP9's fields.
    "U3:1": fields((0, -17.78, None), (0, -15.24, None)),
    "U3:2": fields((0, -10.16, None), (0, -7.62, None)),
    "TP4": fields((1.524, 2.286, "left"), (1.524, 4.572, "left")),
    "TP3": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP8": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP5": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP6": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP7": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP1": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP2": fields((1.524, -4.064, "left"), (1.524, -1.778, "left")),
    "TP9": fields((-3.302, -4.318, None), (-3.302, -2.032, None)),
    "TP10": fields((1.524, 2.286, "left"), (1.524, 4.572, "left")),
    "TP11": fields((1.524, 2.286, "left"), (1.524, 4.572, "left")),
    "TP12": fields((1.524, 2.286, "left"), (1.524, 4.572, "left")),
    "TP13": fields((1.524, 2.286, "left"), (1.524, 4.572, "left")),
}
# The box version's rectangle, its south edge 7.62 mm lower for the ground loops.
RECT = (22.86, 38.1, 265.43, 139.7)
TITLE = "h7-seed-stack-power: power"
PWR_FLAGS = 0
# On the box version's page six ports reached one pin each (VIN_MOD and the four links' far ends) and
# took strokes named here. On the bench each also reaches a test pad, so copperhead drafts it and the
# draft gives its stroke: none is named.
UNDRAWN_STROKES = {}
