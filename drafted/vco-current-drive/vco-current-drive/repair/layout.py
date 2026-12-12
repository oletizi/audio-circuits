"""Where every part of the VCO current drive's page goes, and how its nets are drawn.

THE ARRANGEMENT IS AGENT-AUTHORED, AND NOTHING IN THIS FILE IS A CRITERION:
`EVALUATING-DRAWINGS.md` is canonical on what a drawing has to be, and the verdict on this page is
the owner's. He gave one on 2026-12-11 - `docs/schematic/verdicts.md` carries it, in his words,
bound to the sheet's sha256. He judged the rendered page, which is what §5 binds a verdict to; this
file is how that page was built and was not itself put to him.

THE SHAPE, stated so another reader can check it against the render:

- The control path reads west to east along one row, in the order the circuit works: the two panel
  pots, their summing resistors, the summing node, the follower U2A, the error amplifier U2B, the
  base stopper, and the sink transistor Q1. The two ports are at the two ends - `CV_IN` enters at
  the north-west, `VCO_DRIVE` leaves at the north-east, above the row - so the page reads in the
  direction the signal travels.
- The SUMMING NODE IS DRAWN AS A VERTICAL BUS at one x, because five things meet on it: the two
  summing resistors, the clamp, the follower's `+` input, and the hold FET's drain. A node with
  five members drawn as a corner would put a pin on a wire's interior or need a label.
- The SENSE node is the same shape lying down: a horizontal bus under the row, carrying Q1's
  emitter, the error amplifier's `-` input, the compensation capacitor and the emitter resistance.
  It is the feedback path, so it runs back WEST underneath the forward path rather than beside it.
- The STARTUP HOLD is a block of its own in the south-west, under the summer it acts on, with one
  wire leaving it: Q2's drain up into the summing bus.
- The SUPPLY is a block of its own in the east, under `VCO_DRIVE`, holding the op-amp's supply
  unit and the two bypass capacitors with the two `PWR_FLAG`s.
- THERE ARE NO POWER RAILS. Every ground and supply pin takes a short stub to its own symbol,
  except where two or three pins are adjacent and share one. The pins of each rail are spread over
  200 mm of page, so a rail would mean runs of 40 to 75 mm to reach it; `EVALUATING-DRAWINGS.md` P1
  is explicit that a repeated ground symbol earns its place by shortening a run, and each of these
  does.

Coordinates in `PARTS` are MILS (akcli's unit); they are written here in millimetres on the
1.27 mm grid and converted by `opgen.mil`, which refuses anything that is not a whole mil.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from opgen import mil  # noqa: E402

TITLE = "vco-current-drive"
DATE = "2026-12-11"
REV = "A"
COMMENT1 = "generated - do not edit"

RECT = (19.05, 25.4, 247.65, 158.75)

# The power symbols copperhead synthesised that this page keeps: nine grounds, three supplies, and
# the two flags. copperhead emits ONE PER PIN (TOOLING.md repair class 2) - ten grounds and four
# supplies - so one of each is deleted along with every wire it drew.
KEEP_POWER = (
    "#PWR01", "#PWR02", "#PWR03", "#PWR04", "#PWR05", "#PWR06", "#PWR07", "#PWR08", "#PWR09",
    "#PWR11", "#PWR12", "#PWR13", "#FLG01", "#FLG02",
)

# CV_IN reaches one pin, so copperhead never drafted it and it has no stroke on the draft. Drawn in
# the default stroke, as every other uncoloured signal net on this page is.
UNDRAWN_STROKES = {"CV_IN": "(stroke (width 0.254) (type default))"}


def _p(x_mm, y_mm, rot=0, mirror="none"):
    return (mil(x_mm), mil(y_mm), rot, mirror)


PARTS = {
    # The summer. Both pots are MIRRORED top to bottom so that pin 3 - the end that carries the
    # signal or the supply - is uppermost and pin 1, the ground end, is at the bottom with a short
    # drop to its symbol. The wiper still points east, into its summing resistor.
    "RV5": _p(33.02, 55.88, 0, "x"), "R6": _p(46.99, 55.88, 90),
    "RV6": _p(33.02, 91.44, 0, "x"), "R7": _p(46.99, 91.44, 90),
    "R11": _p(76.2, 102.87),
    # The two op-amp sections and, in the east supply block, the package's supply unit.
    "U2:1": _p(82.55, 58.42), "U2:2": _p(124.46, 66.04), "U2:3": _p(210.82, 50.8),
    # The sink: base stopper, compensation, transistor, blocking diode, emitter resistance.
    "R8": _p(146.05, 66.04, 90), "C8": _p(137.16, 80.01), "Q1": _p(161.29, 66.04),
    # D2 at rot 90 puts its ANODE uppermost, so the diode is drawn pointing the way the current
    # runs: out of the PT2399's pin 6, down through D2, into Q1's collector.
    "D2": _p(163.83, 50.8, 90),
    "R9": _p(149.86, 99.06), "RV7": _p(149.86, 113.03, 0, "x"),
    "R10": _p(186.69, 55.88),
    # The supply block.
    "C9": _p(224.79, 50.8), "C10": _p(237.49, 50.8),
    # The startup hold. D1 at rot 270 puts its CATHODE uppermost, on HOLD_GATE, with the anode down
    # on ground - the clamp that catches the gate when the rail falls and C11 drives it negative.
    "C11": _p(33.02, 127.0), "Q2": _p(53.34, 109.22),
    "R13": _p(48.26, 139.7), "D1": _p(60.96, 139.7, 270),
    # Ground symbols, one per cluster.
    "#PWR01": _p(33.02, 64.77),    # RV5's ground end
    "#PWR02": _p(33.02, 100.33),    # RV6's ground end
    "#PWR03": _p(76.2, 111.76),    # the summing clamp R11
    "#PWR04": _p(55.88, 119.38),   # Q2's source
    "#PWR05": _p(48.26, 148.59),   # R13, the gate bleed
    "#PWR06": _p(60.96, 148.59),   # D1's anode
    "#PWR07": _p(149.86, 121.92),  # RV7's ground end
    "#PWR08": _p(186.69, 64.77),   # R10, the fixed delay resistor
    "#PWR09": _p(218.44, 69.85),   # the supply block's three ground pins
    # The GROUND flag is at rot 180. `copperhead_power:PWR_FLAG` draws its diamond ABOVE its
    # pin, so a flag reached by a wire coming DOWN has the diamond sitting on top of its own
    # stub. Turned over, the diamond points away from the wire, as the supply flag's already
    # does. Seen on the render; nothing measures it.
    "#FLG01": _p(231.14, 69.85, 180),
    # Supply symbols.
    "#PWR11": _p(33.02, 82.55),    # RV6's top end, the CENTRE pot's reference
    "#PWR12": _p(33.02, 118.11),    # C11, the hold capacitor
    "#PWR13": _p(218.44, 33.02),   # the supply block
    "#FLG02": _p(231.14, 33.02),
}


def east(d=2.54, row=1.27):
    return {"Reference": (d, -row, "left"), "Value": (d, row, "left")}


def west(d=2.54, row=1.27):
    return {"Reference": (-d, -row, "right"), "Value": (-d, row, "right")}


def centred(ref_dy, value_dy):
    return {"Reference": (0, ref_dy, None), "Value": (0, value_dy, None)}


FIELDS = {
    # The pots read west; their wipers leave east.
    "RV5": west(), "RV6": west(), "RV7": west(),
    # A HORIZONTAL resistor (rot 90) reads above and below, centred: there is a wire through it on
    # both sides, so neither end is free.
    "R6": centred(-2.54, 2.54), "R7": centred(-2.54, 2.54), "R8": centred(-2.54, 2.54),
    # A vertical resistor reads to the side its wires do not use.
    "R11": east(), "R9": east(), "R10": east(), "R13": west(),
    # 3.81 for the capacitors: `Device:C`'s plates are about 5 mm across, so a field 2.54 mm from
    # the origin ends level with the plate's edge.
    "C8": east(3.81), "C9": east(3.81), "C10": east(3.81), "C11": east(3.81),
    # Q1 reads east, clear of its base wire; Q2 reads east, clear of its gate wire.
    "Q1": east(7.62), "Q2": east(7.62),
    "D1": east(3.81), "D2": east(3.81),
    # The op-amp sections read above, where nothing runs; the supply unit reads west, because C9's
    # body is immediately east of it.
    "U2:1": centred(-7.62, -10.16), "U2:2": centred(-7.62, -10.16), "U2:3": west(7.62),
    # The power symbols' Reference is hidden; their Value is the net name, kept off the stub each
    # sits on - below a ground symbol, above a supply one.
    "#PWR01": centred(2.54, 5.08), "#PWR02": centred(2.54, 5.08), "#PWR03": centred(2.54, 5.08),
    "#PWR04": centred(2.54, 5.08), "#PWR05": centred(2.54, 5.08), "#PWR06": centred(2.54, 5.08),
    "#PWR07": centred(2.54, 5.08), "#PWR08": centred(2.54, 5.08), "#PWR09": centred(2.54, 5.08),
    "#FLG01": centred(2.54, 5.08),
    "#PWR11": centred(-2.54, -5.08), "#PWR12": centred(-2.54, -5.08), "#PWR13": centred(-2.54, -5.08),
    "#FLG02": centred(-2.54, -5.08),
}

# Pins the intent does not list: the kept power symbols', and CV_IN's one pin, which copperhead
# refuses to draft (see repair/draft.ts).
EXTRA_PINS = {
    "#PWR01.1": "GND", "#PWR02.1": "GND", "#PWR03.1": "GND", "#PWR04.1": "GND",
    "#PWR05.1": "GND", "#PWR06.1": "GND", "#PWR07.1": "GND", "#PWR08.1": "GND",
    "#PWR09.1": "GND", "#FLG01.1": "GND",
    "#PWR11.1": "VCC", "#PWR12.1": "VCC", "#PWR13.1": "VCC", "#FLG02.1": "VCC",
    "RV5.3": "CV_IN",
}
LABEL_NETS = ["CV_IN", "VCO_DRIVE"]

# copperhead drafts U2's unit 2 MIRRORED IN X, which puts the error amplifier's `+` below its `-`.
# The repair re-places every symbol and has no use for that choice, and `akcli set_component_transform`
# takes a designator and cannot reach one unit of a multi-unit part - so the mirror comes off as a
# text edit before anything else runs (`opgen.unmirror_units`, called first by `repair.py`).
#
# IT IS ALSO WHAT MADE `pins.py` REFUSE THIS SHEET, and the refusal was read the wrong way round
# for an hour: akcli reports ONE mirror for a whole multi-unit component, pins.py applied that one
# value to every unit, and the resulting disagreement on pins 5 and 6 was diagnosed as an akcli
# defect. akcli was right. `draughting/pages/pins.py`'s header carries the measurement and what it
# cost; it now reads each instance's own mirror and agrees on all eight pins.
UNMIRROR_UNITS = ("U2:2",)


def wire(w):
    """Every wire on the page, net by net, as polylines through pins and (x, y) points in mils.

    `opgen.Wiring` refuses a segment that is not axis-aligned, a zero-length one, a segment ending
    inside another, a pin on a wire's interior, a wire end on a pin of another net, and two nets
    meeting at a point - so a mistake here stops before it reaches the sheet.
    """
    def P(x_mm, y_mm):
        return (mil(x_mm), mil(y_mm))

    # --- the summer -----------------------------------------------------------------------------
    w.path("CV_IN", "RV5.3", P(33.02, 45.72), P(26.67, 45.72))
    w.label("CV_IN", P(26.67, 45.72), 180)
    w.path("GND", "RV5.1", "#PWR01.1")
    w.path("DEPTH_W", "RV5.2", "R6.1")
    w.path("VCC", "RV6.3", "#PWR11.1")
    w.path("GND", "RV6.1", "#PWR02.1")
    w.path("CENTRE_W", "RV6.2", "R7.1")

    # The summing bus: five members, drawn as one vertical with four stubs off it.
    w.path("SUM", "R6.2", P(60.96, 55.88))
    w.path("SUM", P(60.96, 55.88), "U2.3")
    w.path("SUM", P(60.96, 55.88), P(60.96, 91.44))
    w.path("SUM", P(60.96, 91.44), "R7.2")
    w.path("SUM", P(60.96, 91.44), P(60.96, 99.06))
    w.path("SUM", P(60.96, 99.06), "R11.1")
    w.path("SUM", P(60.96, 99.06), P(60.96, 104.14))
    w.path("SUM", P(60.96, 104.14), "Q2.3")
    w.path("GND", "R11.2", "#PWR03.1")

    # --- U2A, the follower: out strapped to in- and carried on to U2B's + -----------------------
    w.path("CTRL", "U2.1", P(93.98, 58.42))
    w.path("CTRL", P(93.98, 58.42), P(93.98, 68.58), P(71.12, 68.58), P(71.12, 60.96), "U2.2")
    w.path("CTRL", P(93.98, 58.42), P(116.84, 58.42), "U2.5")

    # --- U2B, the error amplifier, and the sink -------------------------------------------------
    w.path("DRIVE", "U2.7", P(137.16, 66.04))
    w.path("DRIVE", P(137.16, 66.04), "R8.1")
    w.path("DRIVE", P(137.16, 66.04), "C8.1")
    w.path("Q1_BASE", "R8.2", "Q1.2")
    w.path("Q1_COLLECTOR", "Q1.3", "D2.1")

    # The SENSE bus: the feedback path, running back west under the forward path.
    w.path("SENSE", "U2.6", P(111.76, 68.58), P(111.76, 91.44), P(137.16, 91.44))
    w.path("SENSE", "C8.2", P(137.16, 91.44))
    w.path("SENSE", P(137.16, 91.44), P(149.86, 91.44))
    w.path("SENSE", P(149.86, 91.44), "R9.1")
    w.path("SENSE", P(149.86, 91.44), P(163.83, 91.44), "Q1.1")

    # RV7 is a RHEOSTAT: its wiper is strapped to its cw end, so an open wiper leaves the whole
    # element in circuit. Both are on RANGE, and the strap is drawn rather than assumed.
    w.path("RANGE", "R9.2", P(149.86, 105.41))
    w.path("RANGE", P(149.86, 105.41), "RV7.3")
    w.path("RANGE", P(149.86, 105.41), P(157.48, 105.41), P(157.48, 113.03), "RV7.2")
    w.path("GND", "RV7.1", "#PWR07.1")

    # --- VCO_DRIVE: out of the page to the PT2399's pin 6, with R10 the fixed delay ---------------
    w.path("VCO_DRIVE", "D2.2", P(163.83, 41.91), P(186.69, 41.91))
    w.path("VCO_DRIVE", P(186.69, 41.91), "R10.1")
    w.path("VCO_DRIVE", P(186.69, 41.91), P(193.04, 41.91))
    w.label("VCO_DRIVE", P(193.04, 41.91), 0)
    w.path("GND", "R10.2", "#PWR08.1")

    # --- the supply block -------------------------------------------------------------------------
    w.path("VCC", "U2.8", P(208.28, 38.1), P(218.44, 38.1))
    w.path("VCC", P(218.44, 38.1), "#PWR13.1")
    w.path("VCC", P(218.44, 38.1), P(224.79, 38.1))
    w.path("VCC", P(224.79, 38.1), "C9.1")
    w.path("VCC", P(224.79, 38.1), P(231.14, 38.1))
    w.path("VCC", P(231.14, 38.1), "#FLG02.1")
    w.path("VCC", P(231.14, 38.1), P(237.49, 38.1), "C10.1")
    w.path("GND", "U2.4", P(208.28, 64.77), P(218.44, 64.77))
    w.path("GND", P(218.44, 64.77), "#PWR09.1")
    w.path("GND", P(218.44, 64.77), P(224.79, 64.77))
    w.path("GND", P(224.79, 64.77), "C9.2")
    w.path("GND", P(224.79, 64.77), P(231.14, 64.77))
    w.path("GND", P(231.14, 64.77), "#FLG01.1")
    w.path("GND", P(231.14, 64.77), P(237.49, 64.77), "C10.2")

    # --- the startup hold ---------------------------------------------------------------------
    w.path("VCC", "C11.1", "#PWR12.1")
    w.path("HOLD_GATE", "C11.2", P(43.18, 130.81))
    w.path("HOLD_GATE", P(43.18, 130.81), P(43.18, 109.22), "Q2.2")
    w.path("HOLD_GATE", P(43.18, 130.81), P(48.26, 130.81))
    w.path("HOLD_GATE", P(48.26, 130.81), "R13.1")
    w.path("HOLD_GATE", P(48.26, 130.81), P(60.96, 130.81), "D1.1")
    w.path("GND", "Q2.1", "#PWR04.1")
    w.path("GND", "R13.2", "#PWR05.1")
    w.path("GND", "D1.2", "#PWR06.1")
