"""The h7-seed-prototype power page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-prototype/blocks/power.ts`): J3 (PJ-057AH, pad 1 the centre pin on GND,
pad 2 the sleeve on VIN_JACK, pad 3 open); D1 (1N5819) from VIN_JACK to VIN_MOD and D2 (1N5819) from
VIN_JACK to VIN_9V; C1 (10 uF) and C2 (100 nF) on VIN_9V; U1 (R-78E3.3-0.5) from VIN_9V to 3V3_PROTO,
with C3 (100 nF) and C4 (10 uF), and the four 0 ohm links R1 to V_COIL, R2 to V_LED, R3 to V_MIDI and
R4 to 3V3_PU; U2 (LM2940CT-12) from VIN_9V to VA_PROTO, with C5 (100 uF), C7 (100 nF), C8 (10 uF) and
R5 (2.2 k minimum load); R6 and R7 (100 k each) divide VA_PROTO to VMID_DIV, C6 (10 uF) at the node,
R8 (10 k) to VMID_BUF_IN; U3 (TLC2272): unit A a follower from VMID_BUF_IN to VMID_PROTO, unit B a
follower of VMID_BUF_IN driving nothing (VMID_SPARE), unit C V+ on VA_PROTO and V- on GND.

One band, read west to east, between a VIN_9V row on top and a GND row along the bottom:
- The entry: J3 at the west, mirrored top to bottom so its sleeve (VIN_JACK) is its top pin. VIN_JACK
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
Connector:Barrel_Jack_Switch pins 300 east, 1 at 100 north, 3 level, 2 at 100 south (mirrored top to
bottom, 1 and 2 swap); Diode:1N5819 1 (K) 150 west, 2 (A) 150 east (at 180, K east); Device:R,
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
X_GND_LABEL = 1100   # GND's label
X_JNODE = 1700       # VIN_JACK's node, up to D1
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

# key: (x, y, rotation, mirror); a multi-unit part's units as <ref>:<unit>
PARTS = {
    "J3": (1200, 2500, 0, "x"),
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
}

# Offsets in mm. Hanging parts' fields east of the body; the links' and R8's centred above their
# rows; the regulators' centred above their bodies; D1's above it and D2's below; J3's below its body;
# U3's supply unit's above the VA_PROTO row, the followers' above their bodies.
FIELDS = {
    "J3": below(5.08, 7.62),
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
    "U3:1": fields((0, -10.16, None), (0, -7.62, None)),
    "U3:2": fields((0, -10.16, None), (0, -7.62, None)),
}
RECT = (22.86, 38.1, 265.43, 132.08)
TITLE = "h7-seed-prototype: power"
PWR_FLAGS = 0
# Six ports reach one pin each on this page (D1's K, VIN_MOD, and the four links' far ends, V_COIL,
# V_LED, V_MIDI and 3V3_PU), so copperhead drafted no wire for them and the draft gives them no
# stroke. VIN_MOD shares its prefix VIN with VIN_9V and VIN_JACK, and V_COIL, V_LED and V_MIDI share
# theirs with nothing drawn (copperhead's family rule, netColorsOf: two or more nets sharing the
# prefix before the first underscore); 3V3_PU shares 3V3 with 3V3_PROTO. Each takes its drafted
# family member's stroke where it has one (net_strokes.json), the default where it has none. A drawing
# choice, not a transcription.
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {
    "VIN_MOD": "(stroke (width 0.254) (type default) (color 30 90 200 1))",
    "V_COIL": DEFAULT_STROKE,
    "V_LED": DEFAULT_STROKE,
    "V_MIDI": DEFAULT_STROKE,
    "3V3_PU": DEFAULT_STROKE,
}
