"""The h7-seed-bench panel page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-bench/blocks/panel.ts`, the box version's with every pot, button and
footswitch moved off the board and wired to a junction; CR-BENCH-OFF-BOARD-PARTS, CR-BENCH-NOT-CARRIED):
- six control positions, per position n: the junction J27-J32 (pads GND, NODE, VREF, BTN), R_PU from
  3V3_PU to POSn_NODE, R_BTN from POSn_BTN to GND, R_POS from POSn_NODE to POSn and C_POS from POSn
  to GND;
- two footswitch inputs, per footswitch f: the junction J33 / J34 (pads SW on FSWf_SW, GND), R101 /
  R103 10.0 k from 3V3_PU, C78 / C79 100 nF to GND, R102 / R104 1.20 k to the port FSWf;
- two LED drivers, per LED k: R105 / R108 from V_LED to LEDk_A; D8 / D9 from LEDk_A to LEDk_K; Q3 / Q4,
  TN0702, drain LEDk_K, source GND, gate LEDk_G; R106 / R109 from the port LEDk to the gate; R107 /
  R110 from the gate to GND (the box version's, placed as it places them, 2000 mil higher).

THE ARRANGEMENT. The positions stand side by side in one row, west to east, each junction turned
270 so its four pads face up (from the west: BTN, VREF, NODE, GND):
- VREF rises from its pad to the VREF_A row across the top of the page, VREF_A's label at its west end.
- NODE rises to the position's node row, which runs east: R_PU rises from it to the 3V3_PU row under
  the VREF_A row; R_POS in the row to POSn's label, pointing east; C_POS hangs from the POSn run to
  the GND row.
- BTN rises a little, turns west and drops through R_BTN to the GND row, west of the junction; GND
  rises a little, turns east and drops to the GND row, east of it.
- The 3V3_PU row crosses each position's VREF riser (six crossings: every position joins VREF_A,
  3V3_PU and GND, and the risers to the top row wall off each position's pull-up from the next).
  It runs west past the VREF_A label and down the page's west edge to the footswitches' 3V3_PU row.
Under the positions, the footswitches at the west, each a row read west to east: R_PU down from the
3V3_PU row onto the FSWf_SW row, C hanging to the footswitches' GND row, the junction (turned 270,
SW and GND facing up) with SW rising into the row and GND turning west round its body down to that
GND row, and R_FSW in the row to FSWf's label, pointing east. GND's label at that GND row's west end;
the row runs east to a riser up to the positions' GND row. The LED drivers at the east, under the
positions' GND row, which their own GND row joins up the east edge.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
h7_seed_bench junctions (Connector_Generic:Conn_01x0N's geometry) every pad 200 west, the first level
with the origin and each next 100 south (turned 270: pads 200 north, the first 100 east of the origin
for four pads and at the origin for two, each next 100 west); Device:LED 1 (K) 150 west, 2 (A) 150
east (at 180, A west); Transistor_FET:Q_NMOS_SGD 2 G 200 west, 3 D 100 east 200 north, 1 S 100 east
200 south; Device:R and Device:C pin 1 150 north, pin 2 150 south (at 90, pin 1 west).
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[4] / "draughting" / "pages"))
from page import above, below, east, fields, west  # noqa: E402

# The positions: (x of the junction's origin, junction, R_PU, R_BTN, R_POS, C_POS, port).
X0 = 1500
DX = 1500
POSITIONS = tuple(
    (X0 + i * DX, j, pu, btn, rpos, cpos, f"POS{i + 1}")
    for i, (j, pu, btn, rpos, cpos) in enumerate((
        ("J27", "R83", "R84", "R85", "C72"),
        ("J28", "R86", "R87", "R88", "C73"),
        ("J29", "R89", "R90", "R91", "C74"),
        ("J30", "R92", "R93", "R94", "C75"),
        ("J31", "R95", "R96", "R97", "C76"),
        ("J32", "R98", "R99", "R100", "C77"),
    ))
)
Y_VREF = 1300        # the VREF_A row
Y_3V3 = 1600         # the 3V3_PU row
Y_NODE = 2200        # each position's node row
Y_PADS = 2500        # the junctions' pad ends
Y_TURN = 2400        # BTN's and GND's short rise, before they turn west and east
Y_J = 2700           # the junctions' origins
Y_GND = 3500         # the positions' GND row
D_BTN = -400         # R_BTN's column, from the junction's origin
D_GND = 300          # GND's drop, from the junction's origin
D_PU = 150           # R_PU's column
D_RPOS = 500         # R_POS's centre
D_CPOS = 800         # C_POS's column
D_POS_LABEL = 1000   # each POSn label
X_VREF_LABEL = 1100  # VREF_A's label
X_PU_W = 800         # the 3V3_PU vertical down the west edge

# The footswitches: (x base, R_PU, C, junction, R_FSW, port).
FSWS = ((1300, "R101", "C78", "J33", "R102", "FSW1"),
        (3500, "R103", "C79", "J34", "R104", "FSW2"))
Y_F3V3 = 3900        # the footswitches' 3V3_PU row
Y_FN = 4200          # the FSWf_SW rows
Y_FPADS = 4400       # the junctions' pad ends
Y_FTURN = 4300       # each junction's GND turns west here
Y_FG = 5000          # the footswitches' GND row
X_GND_LABEL = 900    # GND's label
X_FG_RISE = 5700     # the footswitches' GND row rises here to the positions' GND row

# The LEDs: (x base, R_LED, LED, MOSFET, R_G, R_GPD, port).
LEDS = ((6400, "R105", "D8", "Q3", "R106", "R107", "LED1"),
        (8100, "R108", "D9", "Q4", "R109", "R110", "LED2"))
Y_LV = 3900          # the V_LED row
Y_LR = 4150          # the LED rows
Y_LG = 4350          # the gate rows
Y_LGND = 4650        # the LEDs' GND row
X_VLED_LABEL = 6200  # V_LED's label
X_GND_E = 9900       # the LEDs' GND row rises here to the positions' GND row

PARTS = {}
FIELDS = {}
for x, j, pu, btn, rpos, cpos, _ in POSITIONS:
    PARTS[j] = (x, Y_J, 270, "none")
    PARTS[pu] = (x + D_PU, Y_NODE - 150, 0, "none")
    PARTS[btn] = (x + D_BTN, Y_PADS + 300, 0, "none")
    PARTS[rpos] = (x + D_RPOS, Y_NODE, 90, "none")
    PARTS[cpos] = (x + D_CPOS, Y_NODE + 150, 0, "none")
    FIELDS[j] = below(3.81, 6.35)
    FIELDS[pu] = east(1.778)
    FIELDS[btn] = west(1.778)
    FIELDS[rpos] = below(2.159, 4.445)
    FIELDS[cpos] = east(2.794)
for xf, r_pu, c, j, r_ser, _ in FSWS:
    PARTS[r_pu] = (xf, Y_FN - 150, 0, "none")
    PARTS[c] = (xf + 400, Y_FN + 150, 0, "none")
    PARTS[j] = (xf + 1000, Y_FPADS + 200, 270, "none")
    PARTS[r_ser] = (xf + 1400, Y_FN, 90, "none")
    FIELDS[r_pu] = east(1.778)
    FIELDS[c] = east(2.794)
    FIELDS[j] = below(3.81, 6.35)
    FIELDS[r_ser] = above(4.445, 2.159)
for x0, r_led, led, q, r_g, r_gpd, _ in LEDS:
    PARTS[r_led] = (x0 + 300, Y_LR, 90, "none")
    PARTS[led] = (x0 + 750, Y_LR, 180, "none")
    PARTS[q] = (x0 + 1000, Y_LG, 0, "none")
    PARTS[r_g] = (x0 + 300, Y_LG, 90, "none")
    PARTS[r_gpd] = (x0 + 600, Y_LG + 150, 0, "none")
    FIELDS[r_led] = above(4.445, 2.159)
    FIELDS[led] = above(3.81, 1.778)
    FIELDS[q] = fields((3.81, -1.27, "left"), (3.81, 1.27, "left"))
    FIELDS[r_g] = fields((0, 2.159, None), (0, 4.445, None))
    FIELDS[r_gpd] = east(1.778)
RECT = (15.24, 17.78, 261.62, 137.16)
TITLE = "h7-seed-bench: panel"
PWR_FLAGS = 0
# Four ports reach one pin each on this page (R102's and R104's pin 2, FSW1 and FSW2; R106's and R109's
# pin 1, LED1 and LED2), so copperhead drafted no wire for them and the draft gives them no stroke.
# FSW1 and FSW2 share the prefix of FSW1_SW and FSW2_SW, and LED1 and LED2 that of LED1_A and the other
# LED nets (copperhead's family rule, netColorsOf); each takes its family's stroke as the draft gives it
# (net_strokes.json, generated from the draft before this file is read). A drawing choice, not a
# transcription, as on the box version's page.
STROKES = json.loads((HERE / "net_strokes.json").read_text())
UNDRAWN_STROKES = {"FSW1": STROKES["FSW1_SW"], "FSW2": STROKES["FSW2_SW"], "LED1": STROKES["LED1_G"],
                   "LED2": STROKES["LED2_G"]}
