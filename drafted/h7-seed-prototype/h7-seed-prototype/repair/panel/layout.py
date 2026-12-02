"""The h7-seed-prototype panel page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-prototype/blocks/panel.ts`): the six control positions (per position n:
the pot RV, R_PU from 3V3_PU, the button SW, R_BTN, R_POS to POSn and C_POS); the two footswitch
inputs (per footswitch f: the main-board header J12 / J14 and the hung board's header J13 / J15, pin
1 FSWf_SW and pin 2 GND; the tact switch SW7 / SW8 from FSWf_SW to GND; R101 / R103 10.0 k from
3V3_PU; C78 / C79 100 nF to GND; R102 / R104 1.20 k to the port FSWf); and the two LEDs (per LED k:
R105 / R108 from V_LED to LEDk_A; D8 / D9 from LEDk_A to LEDk_K; Q3 / Q4, TN0702, drain LEDk_K, source
GND, gate LEDk_G; R106 / R109 from the port LEDk to the gate; R107 / R110 from the gate to GND).

THE ARRANGEMENT:
- The six positions as two stacks of three, positions 1-3 west and 4-6 east, each stack the h7
  pedal's controls page arrangement (`../tools/positions.py`, which says how and records its one
  crossing per stack). The stacks' VREF_A buses are joined by a row over both, VREF_A's label at its
  west end, pointing west; their 3V3_PU buses by a row at position 1's 3V3_PU stub, across the east
  stack's VREF_A bus (one crossing), 3V3_PU's label at the east stack's bus top, pointing east; their
  bottom GND rows by a row between them.
- Under the west stack, the two footswitch inputs side by side, each a row read west to east: R_PU
  down from the 3V3_PU row (the west stack's 3V3_PU bus carried down to it, across that stack's
  bottom GND row: one crossing) onto the FSWf_SW row, C hanging, the tact switch hanging, the two
  headers hanging (each turned so its pins face up, pin 2's GND going round its body), R_FSW in the
  row to FSWf's label, pointing east; their GND row under them, joined up the west edge to the west
  stack's bottom GND row, GND's label at its west end, pointing west.
- Under the east stack, the two LED drivers side by side: the V_LED row over both, its label at the
  west end, pointing west; per LED a drop from it onto the LED row through R_LED and the LED
  (anode west) to the MOSFET's drain; the port LEDk's label at the west of the gate row, pointing
  west, through R_G to the gate node, R_GPD hanging from it to the LED GND row, into the gate; the
  source down to that row, which runs east to a vertical up to the east stack's bottom GND row.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
see `../tools/positions.py` for the positions' parts; Connector_Generic:Conn_01x02 pin 1 200 west,
pin 2 200 west 100 south (at 270 the pins face north: pin 1 at the origin's x, pin 2 100 west, both
200 north); Switch:SW_Push pin 1 200 west, pin 2 200 east (at 270, pin 1 north); Device:LED 1 (K) 150
west, 2 (A) 150 east (at 180, A west); Transistor_FET:Q_NMOS_SGD 2 G 200 west, 3 D 100 east 200 north,
1 S 100 east 200 south; Device:R and Device:C pin 1 150 north, pin 2 150 south (at 90, pin 1 west).
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[4] / "draughting" / "pages"))
sys.path.insert(0, str(HERE.parent / "tools"))
import positions  # noqa: E402
from page import above, east, fields  # noqa: E402

DX_EAST = 4100       # the east stack's x offset
PORTS_W = ("POS1", "POS2", "POS3")
PORTS_E = ("POS4", "POS5", "POS6")
POS_W = (
    {"pot": "RV5", "pu": "R83", "sw": "SW1", "rbtn": "R84", "rpos": "R85", "cpos": "C72"},
    {"pot": "RV6", "pu": "R86", "sw": "SW2", "rbtn": "R87", "rpos": "R88", "cpos": "C73"},
    {"pot": "RV7", "pu": "R89", "sw": "SW3", "rbtn": "R90", "rpos": "R91", "cpos": "C74"},
)
POS_E = (
    {"pot": "RV8", "pu": "R92", "sw": "SW4", "rbtn": "R93", "rpos": "R94", "cpos": "C75"},
    {"pot": "RV9", "pu": "R95", "sw": "SW5", "rbtn": "R96", "rpos": "R97", "cpos": "C76"},
    {"pot": "RV10", "pu": "R98", "sw": "SW6", "rbtn": "R99", "rpos": "R100", "cpos": "C77"},
)
Y_VREF_LINK = 1100   # the row joining the stacks' VREF_A buses
X_VREF_LABEL = 1700  # VREF_A's label
X_PU_LABEL = 9700    # 3V3_PU's label
# The footswitches: (x base, R_PU, C, tact switch, main header, hung header, R_FSW, port).
FSWS = ((1300, "R101", "C78", "SW7", "J12", "J13", "R102", "FSW1"),
        (4100, "R103", "C79", "SW8", "J14", "J15", "R104", "FSW2"))
Y_F3V3 = 6100        # the footswitches' 3V3_PU row
Y_FN = 6700          # the FSWf_SW rows
Y_FJ = 6800          # the headers' pin ends
Y_FG = 7300          # the footswitches' GND row
X_GW = 1100          # the west GND vertical
X_GND_LABEL = 900    # GND's label
# The LEDs: (x base, R_LED, LED, MOSFET, R_G, R_GPD, port).
LEDS = ((6400, "R105", "D8", "Q3", "R106", "R107", "LED1"),
        (8100, "R108", "D9", "Q4", "R109", "R110", "LED2"))
Y_LV = 5900          # the V_LED row
Y_LR = 6150          # the LED rows
Y_LG = 6350          # the gate rows
Y_LGND = 6650        # the LEDs' GND row
X_VLED_LABEL = 6200  # V_LED's label

PARTS = {**positions.parts(POS_W, 0), **positions.parts(POS_E, DX_EAST)}
FIELDS = {**positions.field_plan(POS_W), **positions.field_plan(POS_E)}
for xf, r_pu, c, sw, j_main, j_hung, r_ser, _ in FSWS:
    PARTS[r_pu] = (xf, Y_FN - 150, 0, "none")
    PARTS[c] = (xf + 300, Y_FN + 150, 0, "none")
    PARTS[sw] = (xf + 600, Y_FN + 200, 270, "none")
    PARTS[j_main] = (xf + 1000, Y_FJ + 200, 270, "none")
    PARTS[j_hung] = (xf + 1800, Y_FJ + 200, 270, "none")
    PARTS[r_ser] = (xf + 2150, Y_FN, 90, "none")
    FIELDS[r_pu] = east(1.778)
    FIELDS[c] = east(2.794)
    FIELDS[sw] = east(2.54)
    FIELDS[j_main] = fields((1.27, 6.35, "left"), (1.27, 8.89, "left"))
    FIELDS[j_hung] = fields((1.27, 6.35, "left"), (1.27, 8.89, "left"))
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
# The rectangle stops above the title block (US Letter, its top at 172 mm), so the bottom band
# stands below it; the rectangle's fill drawn over the title block hid the title on the first render.
RECT = (17.78, 17.78, 259.08, 170.18)
TITLE = "h7-seed-prototype: panel"
PWR_FLAGS = 0
# Four ports reach one pin each on this page (R102's and R104's pin 2, FSW1 and FSW2; R106's and R109's
# pin 1, LED1 and LED2), so copperhead drafted no wire for them and the draft gives them no stroke.
# FSW1 and FSW2 share the prefix of FSW1_SW and FSW2_SW, and LED1 and LED2 that of LED1_A and the other
# LED nets (copperhead's family rule, netColorsOf); each takes its family's stroke as the draft gives it
# (net_strokes.json). A drawing choice, not a transcription.
# net_strokes.json is generated from the draft before this file is read (build_block.sh, replay.sh).
STROKES = json.loads((HERE / "net_strokes.json").read_text())
UNDRAWN_STROKES = {"FSW1": STROKES["FSW1_SW"], "FSW2": STROKES["FSW2_SW"], "LED1": STROKES["LED1_G"],
                   "LED2": STROKES["LED2_G"]}
