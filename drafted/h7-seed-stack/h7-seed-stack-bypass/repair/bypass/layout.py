"""The h7-seed-stack-bypass board's bypass page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

COPIED FROM THE BENCH'S (`drafted/h7-seed-bench/h7-seed-bench/repair/bypass/layout.py`) LESS J23-J26 (h7 Seed
stack plan 2, Task 6). The stack's bypass block is the bench's without its four audio junctions: the jacks are on
the controls board (plan 2 decision 4), so each jack-end net is the block's port (bypass_IN_TIP_L, bypass_IN_TIP_R,
bypass_OUT_JACK_L, bypass_OUT_JACK_R), reaching one relay pin each, and J23-J26's sleeves are gone from GND. What
changed from the bench's file, and nothing else:
- J23's, J24's, J25's and J26's PARTS and FIELDS entries are removed, and the constants only their wiring used
  (Y_GND_TOP, X_GND_W, Y_IN_L_LOW, X_IN_L_RISE, Y_TN, Y_J23_T, X_TIP_L, X_TIP_L_E, X_SLEEVE_E, X_GND_E).
- Each jack-end net's port label stands 200 mil from its relay pin on the pin's own row, as the FX labels do: the
  inputs at X_IN_LABEL west of K1's COM 6 and COM 3, pointing west; the outputs at X_OUT_LABEL east of K2's COM 6
  and COM 3, pointing east. On the bench IN_TIP_L reached K1's COM 3 from below through a row under J24; with the
  junctions gone it runs straight in on its own row.
- GND: with the four sleeves gone the net is R10's foot and Q1's source. Its row rises from 5200 to Y_GND 5000
  (the bench's row ran at 5200 to pass under J23), and runs from GND's label at X_GND_LABEL, 200 mil west of
  R10's drop, east to Q1's; the west and east GND verticals and the two short rows over the upper jacks are gone.
- RELAY_EN's stroke is the one this board's draft gives RELAY_DRV and RELAY_GATE (the family rule below), and
  the four jack-end ports take the default stroke (UNDRAWN_STROKES).
- RECT is drawn round what is left (its north edge the bench's).
- TITLE names this board.

The block (`circuits/h7-seed-stack/drawing/bypass.ts`, the bench's bypass block less J23-J26): the relays K1 and
K2, `Relay:G6K-2`: coil 1 on V_COIL and 8 on RELAY_DRV, COM 3 and 6 on the jack-end ports (K1: bypass_IN_TIP_L,
bypass_IN_TIP_R; K2: bypass_OUT_JACK_L, bypass_OUT_JACK_R), NC 2 and 7 on BYP_L and BYP_R (K1 to K2), NO 4 and 5
on FX_IN_L and FX_IN_R (K1) and FX_OUT_L and FX_OUT_R (K2); Q1 (TN0702, `Transistor_FET:Q_NMOS_SGD`, 1 S, 2 G,
3 D; CR-SEED-RELAY-DRIVER-PINS) drain RELAY_DRV, source GND, gate RELAY_GATE; R9 (3.9 k) from RELAY_EN to the
gate, R10 (15 k) from the gate to GND; per coil a 1N4148 (D3, D5) from RELAY_DRV to SUP_IN or SUP_OUT and a
1N5242B (D4, D6) from V_COIL to the same node, cathode to cathode.

The relays, their suppressors and the driver keep the bench's placement and wiring (the box version's, itself the
h7 pedal's jacks_byp page's).

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
Relay:G6K-2 north side (300 north) 1 at 400 west, 2 at 100 west, 4 at 100 east,
7 at 300 east, 5 at 500 east, south side (300 south) 8 at 400 west, 3 level, 6 at 400 east;
Transistor_FET:Q_NMOS_SGD 2 G 200 west, 3 D 100 east 200 north, 1 S 100 east 200 south;
Device:D_Zener and Diode:1N4148 pin 1 (K) 150 west, pin 2 (A) 150 east; Device:R pin 1 150 north,
pin 2 150 south.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import above, east, fields  # noqa: E402

Y_TIP_R = 2900       # the relays' COM 6 row: bypass_IN_TIP_R and bypass_OUT_JACK_R
Y_TIP_L = 3300       # the relays' COM 3 row: bypass_IN_TIP_L and bypass_OUT_JACK_L
Y_COIL = 3700        # the V_COIL row between the coils
Y_COIL_LABEL = 3850  # V_COIL's label, hanging from the row
Y_DRV = 4400         # the RELAY_DRV row under the relays
Y_GATE = 4600        # RELAY_GATE, west from Q1's gate
Y_GND = 5000         # the GND row (the bench's 5200; see the docstring)
X_IN_LABEL = 3800    # the input jack-end ports' labels, 200 mil west of K1's COM pins
X_DRV_W = 3800       # K1's coil 8 drops here to the RELAY_DRV row
X_LABEL_W = 4000     # RELAY_EN's label
X_FX_IN = 4800       # FX_IN_L's and FX_IN_R's labels
X_GND_LABEL = 5100   # GND's label, 200 mil west of R10's drop (the bench's 1300; see the docstring)
X_COIL_LABEL = 5650  # V_COIL's label stub
X_FX_OUT = 6500      # FX_OUT_L's and FX_OUT_R's labels
X_DRV_E = 7500       # K2's coil 8 drops here to the RELAY_DRV row
X_OUT_LABEL = 7500   # the output jack-end ports' labels, 200 mil east of K2's COM pins

# ref: (x, y, rotation, mirror)
PARTS = {
    "K1": (4300, 3300, 90, "y"),
    "D4": (4800, 3850, 90, "none"),
    "D3": (4800, 4250, 270, "none"),
    "D6": (6500, 3850, 90, "none"),
    "D5": (6500, 4250, 270, "none"),
    "K2": (7000, 3300, 90, "none"),
    "R9": (4400, Y_GATE, 90, "none"),
    "R10": (5300, 4750, 0, "none"),
    "Q1": (5900, 4600, 0, "none"),
}

# Offsets in mm, as the pedal's jacks_byp page sets them for the same parts.
FIELDS = {
    "K1": above(20.32, 17.78),
    "D4": east(2.54),
    "D3": east(2.54),
    "D6": fields((-2.54, -1.27, "right"), (-2.54, 1.27, "right")),
    "D5": fields((-2.54, -1.27, "right"), (-2.54, 1.27, "right")),
    "K2": above(20.32, 17.78),
    "R9": fields((0, -2.159, None), (0, 2.159, None)),
    "R10": east(1.778),
    "Q1": fields((6.35, -1.27, "left"), (6.35, 1.27, "left")),
}
RECT = (71.12, 50.8, 218.44, 132.08)
TITLE = "h7-seed-stack-bypass: bypass"
PWR_FLAGS = 0

# Nine ports reach one pin each on this page (K1's and K2's NO pins 4 and 5, R9's pin 1, and K1's and K2's COM
# pins 3 and 6), so copperhead drafted no wire for them and the draft gives them no stroke. By copperhead's own
# family rule (netColorsOf: two or more nets sharing the prefix before the first underscore), RELAY_EN joins
# RELAY_DRV and RELAY_GATE and takes the stroke this board's draft gives them (net_strokes.json; the bench's draft
# gave them another); FX_IN_L, FX_IN_R, FX_OUT_L and FX_OUT_R are a family with no drafted member and take the
# default, as on the bench's page; and bypass_IN_TIP_L, bypass_IN_TIP_R, bypass_OUT_JACK_L and bypass_OUT_JACK_R
# are a family (prefix bypass) with no drafted member and take the default too. A drawing choice, not a
# transcription.
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {
    "RELAY_EN": "(stroke (width 0.254) (type default) (color 130 50 170 1))",
    "FX_IN_L": DEFAULT_STROKE,
    "FX_IN_R": DEFAULT_STROKE,
    "FX_OUT_L": DEFAULT_STROKE,
    "FX_OUT_R": DEFAULT_STROKE,
    "bypass_IN_TIP_L": DEFAULT_STROKE,
    "bypass_IN_TIP_R": DEFAULT_STROKE,
    "bypass_OUT_JACK_L": DEFAULT_STROKE,
    "bypass_OUT_JACK_R": DEFAULT_STROKE,
}
