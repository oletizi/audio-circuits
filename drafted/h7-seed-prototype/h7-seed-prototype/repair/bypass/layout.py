"""The h7-seed-prototype bypass page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-prototype/blocks/bypass.ts`): the input jacks J4 (tip on IN_TIP_L) and
J5 (tip on IN_TIP_R, its tip-normal TN on IN_TIP_L), the output jacks J6 (tip on OUT_JACK_L) and J7
(tip on OUT_JACK_R), every sleeve on GND and every other contact open (the intent's no-connects);
the relays K1 and K2, `Relay:G6K-2`: coil 1 on V_COIL and 8 on RELAY_DRV, COM 3 and 6 on the jack
nets, NC 2 and 7 on BYP_L and BYP_R (K1 to K2), NO 4 and 5 on FX_IN_L and FX_IN_R (K1) and FX_OUT_L
and FX_OUT_R (K2); Q1 (TN0702, `Transistor_FET:Q_NMOS_SGD`, 1 S, 2 G, 3 D; CR-SEED-RELAY-DRIVER-PINS)
drain RELAY_DRV, source GND, gate RELAY_GATE; R9 (3.9 k) from RELAY_EN to the gate, R10 (15 k) from
the gate to GND; per coil a 1N4148 (D3, D5) from RELAY_DRV to SUP_IN or SUP_OUT and a 1N5242B (D4,
D6) from V_COIL to the same node, cathode to cathode.

These are the h7 pedal's jacks_byp parts less its four ESD diodes and its PF_TRIP pull-down
(Q11), with the coil rail V_COIL for 3V3_P and the driver a TN0702 for the AO3400A (the same pin
geometry, other numbers); so the page takes that page's placement
(`drafted/h7-platform/h7-pedal/repair/jacks_byp/layout.py`) for the parts it shares, and reads
the same way, west to east along the audio path, the right channel above the left as the relays'
pin order puts it:

- The input jacks at the west, J5 (right) over J4 (left), pins facing east; J4 mirrored top to
  bottom. J5's T runs straight east to K1's COM 6 (IN_TIP_R); J5's TN and J4's T join on a vertical
  and run east to K1's COM 3 (IN_TIP_L).
- K1 turned 90 and mirrored left to right, K2 turned 90 unmirrored, their NC, NO and coil-1 pins
  facing each other across the gap: FX_IN_R's and FX_OUT_R's labels, BYP_R straight from K1 to K2,
  FX_IN_L's and FX_OUT_L's labels, BYP_L straight, and the V_COIL row from K1's coil to K2's.
- Each coil's suppressor hangs from the V_COIL row near its relay: the 1N5242B (anode up), then the
  1N4148 (anode down) onto the RELAY_DRV row under the relays. V_COIL's label hangs between them.
- RELAY_DRV: K1's coil 8 west and down, the row east past both suppressors and Q1's drain, and up to
  K2's coil 8.
- Under the RELAY_DRV row: Q1 upright, its gate row running west past R10 (down to GND) to R9, whose
  far end runs west to RELAY_EN's label.
- The output jacks at the east, J7 (right) over J6 (left), pins facing west: J7 mirrored left to
  right, J6 turned 180. K2's COM 6 runs straight east to J7's T; K2's COM 3 east and down to J6's T.
- GND: a row along the bottom, the lower jacks' sleeves dropping to it and R10 and Q1 dropping to it
  from the driver; each upper jack's sleeve rises to a short row over it, which runs to a vertical
  down that outer edge of the page to the bottom row; GND's label at the bottom row's west end.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
Connector_Audio:NMJ6HCD2 every pin 200 east, S 200 north, SN 100 north, R level, RN 100 south, T 200
south, TN 300 south; Relay:G6K-2 north side (300 north) 1 at 400 west, 2 at 100 west, 4 at 100 east,
7 at 300 east, 5 at 500 east, south side (300 south) 8 at 400 west, 3 level, 6 at 400 east;
Transistor_FET:Q_NMOS_SGD 2 G 200 west, 3 D 100 east 200 north, 1 S 100 east 200 south;
Device:D_Zener and Diode:1N4148 pin 1 (K) 150 west, pin 2 (A) 150 east; Device:R pin 1 150 north,
pin 2 150 south.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import above, below, east, fields  # noqa: E402

Y_GND_TOP = 2300     # the short GND rows over the upper jacks
Y_TIP_R = 2900       # IN_TIP_R and OUT_JACK_R, straight from the upper jacks' T to the relays' COM 6
Y_TIP_L = 3300       # IN_TIP_L and OUT_JACK_L, at the relays' COM 3
Y_COIL = 3700        # the V_COIL row between the coils
Y_COIL_LABEL = 3850  # V_COIL's label, hanging from the row
Y_DRV = 4400         # the RELAY_DRV row under the relays
Y_GATE = 4600        # RELAY_GATE, west from Q1's gate
Y_GND = 5200         # the GND row
X_GND_W = 1500       # the west GND vertical
X_GND_LABEL = 1300   # GND's label
X_SLEEVE_W = 2500    # the input jacks' sleeve runs turn here
X_TIP_L = 2700       # J5's TN and J4's T join on this vertical
X_DRV_W = 3800       # K1's coil 8 drops here to the RELAY_DRV row
X_LABEL_W = 4000     # RELAY_EN's label
X_FX_IN = 4800       # FX_IN_L's and FX_IN_R's labels
X_COIL_LABEL = 5650  # V_COIL's label stub
X_FX_OUT = 6500      # FX_OUT_L's and FX_OUT_R's labels
X_DRV_E = 7500       # K2's coil 8 drops here to the RELAY_DRV row
X_TIP_L_E = 8800     # K2's COM 3 turns down to J6's T here
X_SLEEVE_E = 8900    # the output jacks' sleeve runs turn here
X_GND_E = 9900       # the east GND vertical

# ref: (x, y, rotation, mirror)
PARTS = {
    "J5": (2100, 2700, 0, "none"),
    "J4": (2100, 3900, 0, "x"),
    "K1": (4300, 3300, 90, "y"),
    "D4": (4800, 3850, 90, "none"),
    "D3": (4800, 4250, 270, "none"),
    "D6": (6500, 3850, 90, "none"),
    "D5": (6500, 4250, 270, "none"),
    "K2": (7000, 3300, 90, "none"),
    "R9": (4400, Y_GATE, 90, "none"),
    "R10": (5300, 4750, 0, "none"),
    "Q1": (5900, 4600, 0, "none"),
    "J7": (9300, 2700, 0, "y"),
    "J6": (9300, 3900, 180, "none"),
}

# Offsets in mm, as the pedal's jacks_byp page sets them for the same parts.
FIELDS = {
    "J5": below(11.43, 13.97),
    "J4": below(8.89, 11.43),
    "K1": above(20.32, 17.78),
    "D4": east(2.54),
    "D3": east(2.54),
    "D6": fields((-2.54, -1.27, "right"), (-2.54, 1.27, "right")),
    "D5": fields((-2.54, -1.27, "right"), (-2.54, 1.27, "right")),
    "K2": above(20.32, 17.78),
    "R9": fields((0, -2.159, None), (0, 2.159, None)),
    "R10": east(1.778),
    "Q1": fields((6.35, -1.27, "left"), (6.35, 1.27, "left")),
    "J7": below(11.43, 13.97),
    "J6": below(8.89, 11.43),
}
RECT = (20.32, 50.8, 256.54, 137.16)
TITLE = "h7-seed-prototype: bypass"
PWR_FLAGS = 0

# Five ports reach one pin each on this page (K1's and K2's NO pins 4 and 5, and R9's pin 1), so
# copperhead drafted no wire for them and the draft gives them no stroke. By copperhead's own family
# rule (netColorsOf: two or more nets sharing the prefix before the first underscore), RELAY_EN joins
# RELAY_DRV and RELAY_GATE and takes the stroke the draft gives them (net_strokes.json); FX_IN_L,
# FX_IN_R, FX_OUT_L and FX_OUT_R are a family with no drafted member and take the default, as on the
# pedal's jacks_byp page. A drawing choice, not a transcription.
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {
    "RELAY_EN": "(stroke (width 0.254) (type default) (color 210 120 0 1))",
    "FX_IN_L": DEFAULT_STROKE,
    "FX_IN_R": DEFAULT_STROKE,
    "FX_OUT_L": DEFAULT_STROKE,
    "FX_OUT_R": DEFAULT_STROKE,
}
