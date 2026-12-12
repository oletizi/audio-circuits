"""Where every part of the CMOS chaos LFO's page goes, and how its nets are drawn.

THE ARRANGEMENT IS AGENT-AUTHORED, AND NOTHING IN THIS FILE IS A CRITERION:
`EVALUATING-DRAWINGS.md` is canonical on what a drawing has to be, and the verdict on this page is
the owner's. He gave one on 2026-12-11 - `docs/schematic/verdicts.md` carries it, in his words,
bound to the sheet's sha256. He judged the rendered page, which is what §5 binds a verdict to; this
file is how that page was built and was not itself put to him.

THE SHAPE, stated so another reader can check it against the render:

- The three relaxation oscillators are drawn as three cells of the SAME form, side by side, in the
  order the ring couples them: C (west), B (middle), A (east). Each cell is, west to east, the
  coupling resistor that drives it, the RATE pot wired as a rheostat, the timing capacitor, and
  the inverter; the stop resistor sits above the pot and the feedback from the inverter's output
  returns to it along a row above the cell.
- Each ring link therefore runs from one cell's output pin straight into the next cell's coupling
  resistor: C to B, and B to A through the CHAOS depth pot. The THIRD link, A back to C, is the
  ring's closure and has no short route in any arrangement that puts three cells in a line; it is
  drawn as one path along the top of the page, from A's output up, west across the sheet and down
  into R13. It crosses nothing.
- The SHAPE switch and its smoothing network are east of oscillator A, so CV_OUT leaves the page
  at its east edge.
- The three unused inverters, the 40106's supply unit and the bypass capacitor are a separate
  block in the south-west, under their own ground rail.
- There is ONE ground rail, under the three oscillators and the SHAPE network, carrying the seven
  timing and smoothing capacitors plus the CHAOS pot's bottom end. It has one ground symbol.
- The south-west block has THREE ground symbols instead of a second rail, and each earns its place
  by shortening a run (`EVALUATING-DRAWINGS.md` P1): the bypass capacitor's ground leg is 7.6 mm
  to a symbol under it where a rail made it 39 mm, the 40106's VSS pin likewise, and the three
  spare inverters' tied-low inputs share one. The first draft of this page did use a rail there;
  it cost about 70 mm of wire and put a decoupling capacitor's return halfway across the block,
  which is the long run P1 asks for a reason for and there was none.

Coordinates in `PARTS` are MILS (akcli's unit); they are written here in millimetres on the
1.27 mm grid and converted by `opgen.mil`, which refuses anything that is not a whole mil.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from opgen import mil  # noqa: E402

TITLE = "cmos-chaos-lfo"
DATE = "2026-12-11"
REV = "A"
COMMENT1 = "generated - do not edit"

# The group rectangle (mm), and the caption copperhead wrote, which only moves.
RECT = (21.59, 20.32, 254.0, 158.75)

# The power symbols copperhead synthesised that this page keeps. Every other one is deleted:
# copperhead emits one ground symbol per pin (TOOLING.md repair class 2) and this page has twelve
# ground pins.
KEEP_POWER = ("#PWR01", "#PWR02", "#PWR03", "#PWR04", "#PWR11", "#FLG01", "#FLG02")

# CV_OUT reaches one pin, so copperhead never drafted it and it has no stroke on the draft; it is
# drawn in the same blue as every other signal net there.
UNDRAWN_STROKES = {"CV_OUT": "(stroke (width 0.254) (type default) (color 30 90 200 1))"}


def _p(x_mm, y_mm, rot=0, mirror="none"):
    return (mil(x_mm), mil(y_mm), rot, mirror)


PARTS = {
    # oscillator C, the west cell
    "R13": _p(30.48, 54.61), "RV3": _p(40.64, 54.61), "R3": _p(40.64, 44.45),
    "C5": _p(49.53, 62.23), "U1:3": _p(60.96, 58.42),
    # oscillator B, the middle cell
    "R4": _p(86.36, 54.61), "RV2": _p(96.52, 54.61), "R2": _p(96.52, 44.45),
    "C4": _p(105.41, 62.23), "U1:2": _p(116.84, 58.42),
    # CHAOS depth, in the B-to-A link
    # CHAOS is the one pot wired as a DIVIDER, so its pin 1 is ground and its pin 3 is the tap -
    # the reverse of the three rheostats, whose pin 1 is the RATE end. Mirrored top to bottom so
    # that OSC_B_OUT still enters from above and the ground leg still leaves below, with the
    # wiper still pointing east into R12, as on every other pot here.
    "RV4": _p(135.89, 60.96, 0, "x"),
    # oscillator A, the east cell, with the three selectable timing capacitors below it
    "R12": _p(152.4, 54.61), "RV1": _p(162.56, 54.61), "R1": _p(162.56, 44.45),
    "U1:1": _p(182.88, 58.42), "SW1": _p(170.18, 63.5, 270),
    "C3": _p(157.48, 78.74), "C2": _p(170.18, 78.74), "C1": _p(182.88, 78.74),
    # the SHAPE switch and its smoothing network
    "R5": _p(203.2, 57.15), "C6": _p(212.09, 64.77), "SW2": _p(226.06, 58.42, 0, "y"),
    # the south-west block: the supply unit, its bypass, and the three unused inverters
    "U1:7": _p(60.96, 118.11), "C7": _p(76.2, 109.22),
    "U1:4": _p(120.65, 106.68), "U1:5": _p(120.65, 124.46), "U1:6": _p(120.65, 142.24),
    # the power symbols and flags that are kept: one ground on the rail, three in the south-west
    # block, one supply, and the two flags that tell ERC each rail is driven
    "#PWR01": _p(95.25, 93.98),
    "#PWR02": _p(60.96, 138.43), "#PWR03": _p(76.2, 120.65), "#PWR04": _p(105.41, 149.86),
    "#PWR11": _p(68.58, 100.33),
        # The GROUND flag is at rot 180. `copperhead_power:PWR_FLAG` draws its diamond ABOVE its
    # pin, so a flag reached by a wire coming DOWN has the diamond sitting on top of its own
    # stub. Turned over, the diamond points away from the wire, as the supply flag's already
    # does. Seen on the render; nothing measures it.
    "#FLG01": _p(193.04, 93.98, 180), "#FLG02": _p(83.82, 100.33),
}


def east(d=2.54, row=1.27):
    return {"Reference": (d, -row, "left"), "Value": (d, row, "left")}


def west(d=2.54, row=1.27):
    return {"Reference": (-d, -row, "right"), "Value": (-d, row, "right")}


def centred(ref_dy, value_dy):
    return {"Reference": (0, ref_dy, None), "Value": (0, value_dy, None)}


_INVERTER = centred(-5.08, 6.35)

FIELDS = {
    # The coupling resistors and the pots read to the WEST, clear of the pot wipers, which leave
    # east, and of the timing wires that run between them.
    "R13": west(), "RV3": west(), "R4": west(), "RV2": west(), "R12": west(), "RV1": west(),
    "RV4": west(),
    # The stop resistors sit above their pots with free space east of them.
    "R3": east(), "R2": east(), "R1": east(),
    # The timing capacitors read west: east of each is its own inverter's body.
    # 3.81, not 2.54: `Device:C`'s plates are about 5 mm across, so a field 2.54 mm from the
    # origin ends level with the plate's edge. Looked at on the render, C6's value was touching it.
    "C5": west(3.81), "C4": west(3.81),
    # The three selectable capacitors are 12.7 mm apart with free space east of each.
    "C3": east(3.81), "C2": east(3.81), "C1": east(3.81),
    "R5": east(), "C6": west(3.81), "C7": east(3.81),
    "SW1": west(7.62), "SW2": centred(7.62, 10.16),
    "U1:1": _INVERTER, "U1:2": _INVERTER, "U1:3": _INVERTER,
    "U1:4": _INVERTER, "U1:5": _INVERTER, "U1:6": _INVERTER,
    "U1:7": west(7.62),
    # The power symbols' Reference is hidden; their Value is the net name the symbol already
    # draws, kept clear of the stub each sits on.
    "#PWR01": centred(2.54, 5.08), "#PWR02": centred(2.54, 5.08),
    "#PWR03": centred(2.54, 5.08), "#PWR04": centred(2.54, 5.08),
    "#PWR11": centred(-2.54, -5.08),
    "#FLG01": centred(2.54, 5.08), "#FLG02": centred(-2.54, -5.08),
}

# Pins the intent does not list: the kept power symbols', and CV_OUT's one pin, which copperhead
# refuses to draft (see repair/draft.ts).
EXTRA_PINS = {
    "#PWR01.1": "GND", "#PWR02.1": "GND", "#PWR03.1": "GND", "#PWR04.1": "GND",
    "#FLG01.1": "GND",
    "#PWR11.1": "VCC", "#FLG02.1": "VCC",
    "SW2.2": "CV_OUT",
}
LABEL_NETS = ["CV_OUT"]


def wire(w):
    """Every wire on the page, net by net, as polylines through pins and (x, y) points in mils.

    `opgen.Wiring` refuses a segment that is not axis-aligned, a zero-length one, a segment ending
    inside another, a pin on a wire's interior, a wire end on a pin of another net, and two nets
    meeting at a point - so a mistake here stops before it reaches the sheet.
    """
    def P(x_mm, y_mm):
        return (mil(x_mm), mil(y_mm))

    # --- oscillator C -----------------------------------------------------------------------
    w.path("OSC_C_T", "R13.2", "RV3.3", P(44.45, 58.42), "C5.1", "U1.5")
    w.path("OSC_C_T", "RV3.2", P(44.45, 58.42))
    w.path("RATE_C", "R3.2", "RV3.1")
    w.path("OSC_C_OUT", "U1.6", P(68.58, 50.8), P(68.58, 40.64), "R3.1")
    w.path("OSC_C_OUT", P(68.58, 50.8), "R4.1")
    w.path("GND", "C5.2", P(49.53, 88.9))

    # --- oscillator B -----------------------------------------------------------------------
    w.path("OSC_B_T", "R4.2", "RV2.3", P(100.33, 58.42), "C4.1", "U1.3")
    w.path("OSC_B_T", "RV2.2", P(100.33, 58.42))
    w.path("RATE_B", "R2.2", "RV2.1")
    w.path("OSC_B_OUT", "U1.4", P(124.46, 54.61), P(124.46, 40.64), "R2.1")
    w.path("OSC_B_OUT", P(124.46, 54.61), P(135.89, 54.61), "RV4.3")
    w.path("GND", "C4.2", P(105.41, 88.9))

    # --- CHAOS depth, the B-to-A link ---------------------------------------------------------
    w.path("CHAOS_W", "RV4.2", P(139.7, 50.8), "R12.1")
    w.path("GND", "RV4.1", P(135.89, 88.9))

    # --- oscillator A -------------------------------------------------------------------------
    w.path("OSC_A_T", "R12.2", "RV1.3", P(166.37, 58.42), "SW1.3", "U1.1")
    w.path("OSC_A_T", "RV1.2", P(166.37, 58.42))
    w.path("RATE_A", "R1.2", "RV1.1")
    w.path("OSC_A_C3", "SW1.4", P(167.64, 74.93), "C3.1")
    w.path("OSC_A_C2", "SW1.2", "C2.1")
    w.path("OSC_A_C1", "SW1.1", P(172.72, 74.93), "C1.1")
    w.path("GND", "C3.2", P(157.48, 88.9))
    w.path("GND", "C2.2", P(170.18, 88.9))
    w.path("GND", "C1.2", P(182.88, 88.9))

    # --- OSC_A_OUT: the feedback, the ring's closure, and the SHAPE stage ---------------------
    w.path("OSC_A_OUT", "U1.2", P(190.5, 53.34))
    w.path("OSC_A_OUT", P(190.5, 53.34), P(190.5, 40.64), "R1.1")
    # The ring's closure, A back to C: up, west across the page, down into R13.
    w.path("OSC_A_OUT", P(190.5, 40.64), P(190.5, 30.48), P(30.48, 30.48), "R13.1")
    w.path("OSC_A_OUT", P(190.5, 53.34), "R5.1")
    w.path("OSC_A_OUT", "R5.1", P(220.98, 53.34), "SW2.1")

    # --- the SHAPE stage ------------------------------------------------------------------------
    w.path("CV_SMOOTH", "R5.2", "C6.1", "SW2.3")
    w.path("GND", "C6.2", P(212.09, 88.9))
    w.path("CV_OUT", "SW2.2", P(243.84, 58.42))
    w.label("CV_OUT", P(243.84, 58.42), 0)

    # --- the ground rail under the oscillators and the SHAPE stage -----------------------------
    w.path("GND", P(49.53, 88.9), P(95.25, 88.9), P(105.41, 88.9), P(135.89, 88.9),
           P(157.48, 88.9), P(170.18, 88.9), P(182.88, 88.9), P(193.04, 88.9), P(212.09, 88.9))
    w.path("GND", P(95.25, 88.9), "#PWR01.1")
    w.path("GND", P(193.04, 88.9), "#FLG01.1")

    # --- the south-west block: supply, bypass, and the three unused inverters -------------------
    w.path("VCC", "U1.14", P(68.58, 105.41), "C7.1", P(83.82, 105.41))
    w.path("VCC", P(68.58, 105.41), "#PWR11.1")
    w.path("VCC", P(83.82, 105.41), "#FLG02.1")
    # Three ground symbols rather than a rail; see the header for what each one shortens.
    w.path("GND", "U1.7", "#PWR02.1")
    w.path("GND", "C7.2", "#PWR03.1")
    w.path("GND", P(105.41, 106.68), "U1.9")
    w.path("GND", P(105.41, 124.46), "U1.11")
    w.path("GND", P(105.41, 142.24), "U1.13")
    w.path("GND", P(105.41, 106.68), P(105.41, 124.46), P(105.41, 142.24), "#PWR04.1")
