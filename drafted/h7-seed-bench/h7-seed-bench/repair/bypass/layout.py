"""The h7-seed-bench bypass page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-bench/blocks/bypass.ts`, the box version's with the four audio jacks moved
off the board, CR-BENCH-OFF-BOARD-PARTS): the input junctions J23 (IN L: T on IN_TIP_L, S on GND) and
J24 (IN R: T on IN_TIP_R, S on GND, TN on IN_TIP_L), the output junctions J25 (OUT L: T on
OUT_JACK_L) and J26 (OUT R: T on OUT_JACK_R), each S on GND (CR-BENCH-PIN-NAMES); the relays K1 and
K2, `Relay:G6K-2`: coil 1 on V_COIL and 8 on RELAY_DRV, COM 3 and 6 on the jack nets, NC 2 and 7 on
BYP_L and BYP_R (K1 to K2), NO 4 and 5 on FX_IN_L and FX_IN_R (K1) and FX_OUT_L and FX_OUT_R (K2); Q1
(TN0702, `Transistor_FET:Q_NMOS_SGD`, 1 S, 2 G, 3 D; CR-SEED-RELAY-DRIVER-PINS) drain RELAY_DRV,
source GND, gate RELAY_GATE; R9 (3.9 k) from RELAY_EN to the gate, R10 (15 k) from the gate to GND;
per coil a 1N4148 (D3, D5) from RELAY_DRV to SUP_IN or SUP_OUT and a 1N5242B (D4, D6) from V_COIL to
the same node, cathode to cathode.

The relays, their suppressors and the driver keep the box version's placement and wiring (itself the
h7 pedal's jacks_byp page's). What differs is the four jack ends:

- The input junctions at the west. J24 (IN R) turned 270, its three pads on top, T east, S in the
  middle, TN west: T rises to the right channel's tip row and runs straight east to K1's COM 6
  (IN_TIP_R); S rises past it to a short GND row over the jacks, which runs west to a vertical down
  the page's west edge to the bottom GND row; TN rises a little and runs west to the IN_TIP_L
  vertical. J24's pad order (T, S, TN) puts S between the two tip nets, so its sleeve leaves upward,
  outside them, and IN_TIP_L reaches K1's COM 3 from below: the vertical runs down past J24 to a row
  under it, which runs east and rises into K1's COM 3. J23 (IN L) turned 90 under that row, its two
  pads at its foot: T drops, runs west and rises into the IN_TIP_L vertical; S drops to the bottom
  GND row.
- The output junctions at the east, pins facing west: J26 (OUT R) mirrored top to bottom so its S is
  over its T; K2's COM 6 runs straight east to J26's T, and J26's S runs west, up to the short GND
  row over it, and east to the east vertical. J25 (OUT L) upright: K2's COM 3 east and down to J25's
  T; its S west to a drop to the bottom GND row.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
h7_seed_bench junctions (Connector_Generic:Conn_01x0N's geometry) every pad 200 west, the first level
with the origin and each next 100 south (turned 270: pads 200 north, the first 100 east for three
pads; turned 90: pads 200 south, the first at the origin, the next 100 east); Relay:G6K-2 north side (300 north) 1 at 400 west, 2 at 100 west, 4 at 100 east,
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
Y_IN_L_LOW = 3600    # IN_TIP_L's row under J24, east to its rise into K1's COM 3
X_IN_L_RISE = 3600   # where that row rises to K1's COM 3
Y_TN = 3000          # J24's TN turns west here
Y_J23_T = 4500       # J23's T turns west here
X_GND_LABEL = 1300   # GND's label
X_TIP_L = 1700       # J24's TN and J23's T join on this vertical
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
    "J24": (2100, 3300, 270, "none"),
    "J23": (2300, 4100, 90, "none"),
    "K1": (4300, 3300, 90, "y"),
    "D4": (4800, 3850, 90, "none"),
    "D3": (4800, 4250, 270, "none"),
    "D6": (6500, 3850, 90, "none"),
    "D5": (6500, 4250, 270, "none"),
    "K2": (7000, 3300, 90, "none"),
    "R9": (4400, Y_GATE, 90, "none"),
    "R10": (5300, 4750, 0, "none"),
    "Q1": (5900, 4600, 0, "none"),
    "J26": (9300, Y_TIP_R, 0, "x"),
    "J25": (9300, 3900, 0, "none"),
}

# Offsets in mm, as the pedal's jacks_byp page sets them for the same parts.
FIELDS = {
    "J24": fields((3.81, 2.54, "left"), (3.81, 5.08, "left")),
    "J23": fields((6.35, -1.27, "left"), (6.35, 1.27, "left")),
    "K1": above(20.32, 17.78),
    "D4": east(2.54),
    "D3": east(2.54),
    "D6": fields((-2.54, -1.27, "right"), (-2.54, 1.27, "right")),
    "D5": fields((-2.54, -1.27, "right"), (-2.54, 1.27, "right")),
    "K2": above(20.32, 17.78),
    "R9": fields((0, -2.159, None), (0, 2.159, None)),
    "R10": east(1.778),
    "Q1": fields((6.35, -1.27, "left"), (6.35, 1.27, "left")),
    "J26": fields((-1.27, 3.81, None), (-1.27, 6.35, None)),
    "J25": below(5.08, 7.62),
}
RECT = (20.32, 50.8, 256.54, 137.16)
TITLE = "h7-seed-bench: bypass"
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
