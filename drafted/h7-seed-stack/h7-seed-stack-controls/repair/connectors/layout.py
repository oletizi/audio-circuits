"""The h7-seed-stack-controls connectors page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

LAID OUT FRESH (h7 Seed stack plan 2, Task 8): no earlier page holds these nine parts together. The block
(`h7SeedStackControls()`'s `connectors`, circuits/h7-seed-stack/drawing/controls.ts) is the nine panel jacks and
sockets the stack moved onto the controls board from the power, bypass and io boards (plan 2 decision 4): J3 the DC
jack, J4 and J5 the inputs, J6 and J7 the outputs, J16 the expression jack, J17 MIDI OUT, J18 MIDI IN and J19 the
USB-C receptacle. Every net on the page is a port of the block, so every net ends in its hierarchical label; GND is
the one net joining several parts, with bypass_IN_TIP_L (J4's tip and J5's tip-normal, the right input's normal
taking the left signal) and the USB receptacle's paired pins.

THE ARRANGEMENT:
- Three columns, each part turned so its pins face east and each signal's label stands 200 mil (columns B and C)
  or 400 mil (column A, where the IN_TIP_L link needs the room) east of its pin, pointing east:
  column A the four audio jacks (J5 then J4, the inputs; J6 then J7, the outputs), column B the expression and
  MIDI jacks and the DC jack (J16, J17, J18, J3), column C the USB-C receptacle (J19).
- GND: each jack's sleeve (J3's pin 1) is the top pin of its pins; its wire runs 100 mil east, up 200 mil above the
  part's body and west to a GND bus west of the column (column A at 1200, column B at 4500), so no GND wire crosses a
  signal wire. The two buses and J19's GND pins drop to one GND row along the bottom, GND's label at its west end,
  pointing west.
- bypass_IN_TIP_L: J5 stands above J4 so J5's tip-normal (its bottom pin) runs east and down a vertical 400 mil east
  of the pins to J4's tip, which runs on to the label; with J4 above J5 that vertical would cross J5's sleeve and tip
  wires.
- J19: its two D- pins (A7, B7) joined by a wire between their ends, and its two D+ pins (A6, B6) the same, their two
  labels one above the other; the four VBUS pins and the four GND pins are each one point; the shield's label west
  of it, under the body, pointing west.
- Each part's fields under its body (J19's over it), clear of the next part's GND wire.

Symbol geometry (read from this board's connectors draft's lib_symbols), at rotation 0, unmirrored, sheet
coordinates (mils from the symbol's origin): Connector_Audio:AudioJack3_SwitchTR S (200, -100), R (200, 0), RN (200,
100), T (200, 200), TN (200, 300), body x -250 to 100, y -150 to 400; Connector_Audio:AudioJack3 S (200, -100), R
(200, 0), T (200, 100), body y -150 to 200; Connector:Barrel_Jack_Switch 1 (300, -100), 3 (300, 0), 2 (300, 100),
body -200 to 200 by -150 to 150; Connector:USB_C_Receptacle_USB2.0_16P A4/A9/B4/B9 VBUS (600, -600), A5 CC1 (600,
-400), B5 CC2 (600, -300), A7 and B7 D- (600, -100) and (600, 0), A6 and B6 D+ (600, 100) and (600, 200), A8 SBU1
(600, 500), B8 SBU2 (600, 600), A1/A12/B1/B12 GND (0, 900), SH (-300, 900), body -400 to 400 by -700 to 700.
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[4] / "draughting" / "pages"))
from page import above, below  # noqa: E402

# Column A: the audio jacks, (reference, y), each at X_A; its GND bus at X_BUS_A.
X_A = 1700
X_BUS_A = 1200
COLUMN_A = (("J5", 1500), ("J4", 2500), ("J6", 3500), ("J7", 4500))
X_LINK = X_A + 400     # the bypass_IN_TIP_L vertical, J5's TN down to J4's T
X_LABEL_A = X_A + 600  # column A's labels
# Column B: the expression and MIDI jacks at X_B, the DC jack at X_B - 100 (its pins 300 east of its origin, so all
# four parts' pins stand on one column); its GND bus at X_BUS_B.
X_B = 5000
X_BUS_B = 4500
COLUMN_B = (("J16", X_B, 1500), ("J17", X_B, 2500), ("J18", X_B, 3500), ("J3", X_B - 100, 4500))
X_LABEL_B = X_B + 400
# Column C: J19.
X_C = 8300
Y_C = 4100
X_LABEL_C = X_C + 800
# The GND row along the bottom, its label's west end.
Y_GND = 5300
X_GND_LABEL = 1000
# Each sleeve's GND wire: east of the pin, then up this far above the sleeve pin's row, to its column's bus.
GND_JOG = 100
GND_RISE = 200

PARTS = {ref: (X_A, y, 0, "none") for ref, y in COLUMN_A}
PARTS.update({ref: (x, y, 0, "none") for ref, x, y in COLUMN_B})
PARTS["J19"] = (X_C, Y_C, 0, "none")

FIELDS = {
    # Under each body (AudioJack3_SwitchTR's bottom at 400 mil, AudioJack3's at 200, the barrel jack's at 150).
    "J4": below(11.43, 13.97), "J5": below(11.43, 13.97), "J6": below(11.43, 13.97), "J7": below(11.43, 13.97),
    "J16": below(11.43, 13.97),
    "J17": below(6.35, 8.89), "J18": below(6.35, 8.89),
    "J3": below(5.08, 7.62),
    # Over J19's body (its top at 700 mil).
    "J19": above(21.59, 19.05),
}
# The rectangle round the three columns and the GND row; the title block (its top at 172 mm) is well below it.
RECT = (17.78, 20.32, 259.08, 139.7)
TITLE = "h7-seed-stack-controls: connectors"
# None: no pin on this board is a power input (../tools/pwr-flag-homes.ts).
PWR_FLAGS = 0

# Ports reaching one pin on this page take a stroke: their family's, as the draft draws it (copperhead's family rule,
# netColorsOf: two or more nets sharing the prefix before the first underscore), else the default. Read from
# net_strokes.json, which the replay generates from the draft before this file is read. The draft draws GND,
# bypass_IN_TIP_L, io_USB_C_DM, io_USB_C_DP and io_VBUS: the three other bypass_ ports take bypass_IN_TIP_L's stroke,
# the ten other io_ ports io_USB_C_DM's, and power_VIN_JACK, the one power_ net here, the default. A drawing choice,
# not a transcription.
STROKES = json.loads((HERE / "net_strokes.json").read_text())
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {
    **{n: STROKES["bypass_IN_TIP_L"] for n in ("bypass_IN_TIP_R", "bypass_OUT_JACK_L", "bypass_OUT_JACK_R")},
    **{n: STROKES["io_USB_C_DM"] for n in ("io_EXP_RING", "io_EXP_RN", "io_EXP_TIP_J", "io_MIDI_IN_RING", "io_MIDI_IN_TIP",
                                           "io_MIDI_OUT_RING", "io_MIDI_OUT_TIP", "io_USB_CC1", "io_USB_CC2",
                                           "io_USB_SHIELD")},
    "power_VIN_JACK": DEFAULT_STROKE,
}
