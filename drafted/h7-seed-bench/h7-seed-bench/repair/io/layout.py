"""The h7-seed-bench io page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-seed-bench/blocks/io.ts`, the box version's with the expression and MIDI jacks
moved off the board and wired to junctions; CR-BENCH-OFF-BOARD-PARTS): the expression input (J35, the
EXP junction: T, R, S, RN; R111 to R117, C80,
C81, C83, D10, D11, U17 unit A the follower, unit B a spare follower of GND, unit C on VREF_A with
C82); HW_REV (R118, R119, C84); MIDI out (U18 SN74HC125N gate 1 from MIDI_TX_BUF, R120 from
MIDI_UART_TX, R121 and R122 pull-ups to V_MIDI, Q5 LP0701 high side, R123 to R126 in parallel to
J36's R (the MIDI OUT junction: T, R, S), R127 on its T; gates 2-4 with OE on V_MIDI, A on GND, Y open; the supply unit with C85
and C86); MIDI in (J37, the MIDI IN junction: T, R; R128, D12, U19 H11L1 with R129); USB (J19 USB-C, R130 and R131 on CC, R133
and R134 with C88 for VBUS sense, C87 and R132 on the shield, the 2 x 2 link header J20); the spare
header J21.

Three bands read west to east, each with its own GND row along its bottom:
- Top: the expression input, its junction at the west (mirrored left to right, pads facing east, T,
  R, S, RN from the top), the tip
  run up onto the T row through R112 (C81 and R113 hanging), R114 into the follower, R115 onto
  EXPR_TIP (C83 hanging) to its label; the ring run through R111 (C80 hanging) onto REF_OUT (D11
  hanging to GND, D10 rising to the VREF_A row, across the T row: one crossing); the ring-normal
  run from the bottom pad down and west under the junction through R116 onto EXPR_DETECT (its label
  on a stub rising from the node, R117 hanging to the GND row, whose label moves west of it). The
  sleeve pad turns east and drops to the GND row, east of the ring-normal run. East of it HW_REV (R118 down from VREF_A onto the HW_REV row, R119 and C84 hanging),
  U17's supply unit and C82 between the VREF_A row and the GND row, U17's spare follower (its +IN's
  run to GND crosses its own loop: one crossing), and J21 at the east edge, each pin west to its
  label. The VREF_A row runs along the top from its label at the west.
- Middle: MIDI out at the west (MIDI_UART_TX's label, R120 onto MIDI_TX_BUF, R121 rising to V_MIDI,
  the run down and east into gate 1's OE; gate 1's A down to GND, across that run: one crossing;
  its Y onto MIDI_GATE, R122 rising, into Q5's gate; Q5's source up to V_MIDI, its drain onto the
  ladder of R123 to R126 to the ring run into J36; J36's T through R127 to GND), gates 2-4 over the
  V_MIDI row, each A up to the top band's GND row and OE down to V_MIDI; MIDI in at the east (J37,
  R128 and D12 into U19's LED, U19's output onto MIDI_UART_RX with R129 rising, to its label), and
  U18's supply unit, C85 and C86 between the V_MIDI row and the GND row. The V_MIDI row along the
  top of the band, its label at the west; the GND vertical joining the top band's GND row to the
  middle band's crosses it (one crossing).
- Bottom: USB (J19 at the west, its pins east: VBUS through R133 onto USB_VBUS_SENSE with R134 and C88
  hanging, to its label; CC1 and CC2 east to R130 and R131 hanging; D- and D+ each joined from their
  two pins and east into J20, mirrored so its 2 and 4 face J19; J20's 1 and 3 east to USB_DM's and
  USB_DP's labels; the shield through C87 and R132 to GND). Its GND row joins the middle band's up the
  west edge. The page note (`PAGE_NOTES.io`) east of it, over the title block.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
Connector_Audio:NMJ6HCD2 pins 200 east, S 200 north, SN 100 north, R level, RN 100 south, T 200
south, TN 300 south; Connector_Audio:AudioJack3 pins 200 east, S 100 north, R level, T 100 south;
Connector:USB_C_Receptacle_USB2.0_16P pins 600 east: VBUS 600 north, CC1 400 north, CC2 300 north,
A7 100 north, B7 level, A6 100 south, B6 200 south, SBU1 500 south, SBU2 600 south; GND 900 south,
SHIELD 300 west 900 south; Connector_Generic:Conn_02x02_Odd_Even 1 and 3 200 west, 2 and 4 300 east;
Connector_Generic:Conn_01x07 pins 200 west, 1 at 300 north to 7 at 300 south;
Amplifier_Operational:MCP6002-xP units A and B + 300 west 100 north, - 300 west 100 south, output
300 east, unit C V+ 100 west 300 north, V- 100 west 300 south; 74xx:74LS125 gate units OE 250 south,
A 300 west, Y 300 east, unit 5 VCC 500 north, GND 500 south; Isolator:H11L1 1 300 west 100 north, 2
300 west 100 south, 3 200 west, 4 300 east, 5 300 south, 6 300 north; Transistor_FET:Q_PMOS_SGD
2 G 200 west, 3 D 100 east 200 north, 1 S 100 east 200 south (mirrored top to bottom, S north);
Diode:BAT43 and Diode:1N4148 1 (K) 150 west, 2 (A) 150 east (at 90, K south; at 270, K north).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import above, below, east, fields, west  # noqa: E402

Y_VREF = 1100      # the VREF_A row
Y_T = 1500         # the expression tip row
Y_G1 = 3000        # the top band's GND row
Y_VM = 3600        # the V_MIDI row
Y_G2 = 5500        # the middle band's GND row
Y_G3 = 7800        # the bottom band's GND row
X_GJ12 = 5850      # the vertical joining the top and middle bands' GND rows
X_GJ23 = 650       # the vertical joining the middle and bottom bands' GND rows

PARTS = {
    # Expression.
    "J35": (1300, 2300, 0, "y"),
    "R112": (2150, Y_T, 90, "none"),
    "C81": (3500, Y_T + 150, 0, "none"),
    "R113": (3800, Y_T + 150, 0, "none"),
    "R114": (4250, Y_T, 90, "none"),
    "U17:1": (5000, 1600, 0, "none"),
    "R115": (5800, 1600, 90, "none"),
    "C83": (6100, 1750, 0, "none"),
    "C80": (1900, 2450, 0, "none"),
    "R111": (2250, 2300, 270, "none"),
    "D11": (2600, 2450, 270, "none"),
    "D10": (3300, 2150, 90, "none"),
    "R116": (1150, 2650, 270, "none"),
    "R117": (1000, 2850, 0, "none"),
    # HW_REV, U17's supply and spare units, J21.
    "U17:3": (7300, 1700, 0, "none"),
    "C82": (7600, 1400, 0, "none"),
    "R118": (7900, 1400, 0, "none"),
    "R119": (8100, 1950, 0, "none"),
    "C84": (8300, 1950, 0, "none"),
    "U17:2": (9000, 2600, 0, "none"),
    "J21": (10200, 1500, 0, "none"),
    # MIDI out.
    "R120": (1350, 4100, 90, "none"),
    "R121": (1700, 3850, 180, "none"),
    "U18:1": (2400, 4100, 0, "none"),
    "R122": (3000, 3850, 180, "none"),
    "Q5": (3500, 4100, 0, "x"),
    "R123": (4100, 4500, 90, "none"),
    "R124": (4100, 4700, 90, "none"),
    "R125": (4100, 4900, 90, "none"),
    "R126": (4100, 5100, 90, "none"),
    "J36": (5100, 4700, 0, "none"),
    "R127": (5450, 4550, 0, "none"),
    "U18:2": (3900, 3300, 0, "none"),
    "U18:3": (4600, 3300, 0, "none"),
    "U18:4": (5300, 3300, 0, "none"),
    # MIDI in, U18's supply.
    "J37": (6300, 4700, 180, "none"),
    "R128": (6750, 4900, 90, "none"),
    "D12": (7000, 4750, 270, "none"),
    "U19": (7700, 4700, 0, "none"),
    "R129": (8300, 4450, 180, "none"),
    "U18:5": (9400, 4100, 0, "none"),
    "C85": (9700, 3750, 0, "none"),
    "C86": (10000, 3750, 0, "none"),
    # USB.
    "J19": (1500, 6500, 0, "none"),
    "R133": (2450, 5900, 90, "none"),
    "R134": (5300, 6050, 0, "none"),
    "C88": (5550, 6050, 0, "none"),
    "R130": (5050, 6250, 0, "none"),
    "R131": (4800, 6350, 0, "none"),
    "J20": (3400, 6400, 0, "y"),
    "C87": (1000, 7650, 0, "none"),
    "R132": (800, 7650, 0, "none"),
}

H = above(4.445, 2.159)      # a horizontal resistor's fields, above it
FIELDS = {ref: east(1.778) for ref in PARTS if ref.startswith("R")}
FIELDS.update({ref: east(2.794) for ref in PARTS if ref.startswith("C")})
FIELDS.update({ref: H for ref in ("R112", "R114", "R115", "R111", "R120", "R123", "R124", "R125",
                                  "R126", "R128", "R133")})
FIELDS.update({
    "J35": fields((0, -7.62, None), (0, -5.08, None)),
    "R116": below(2.159, 4.445),
    "R117": west(1.778),
    "U17:1": fields((0, -10.16, None), (0, -7.62, None)),
    "D11": east(2.54),
    "D10": east(2.54),
    "U17:3": fields((2.54, -1.27, "left"), (2.54, 1.27, "left")),
    "U17:2": fields((0, -10.16, None), (0, -7.62, None)),
    "J21": fields((0, -10.16, None), (0, -7.62, None)),
    "U18:1": fields((0, -7.62, None), (0, -5.08, None)),
    "Q5": fields((3.81, -1.27, "left"), (3.81, 1.27, "left")),
    "J36": fields((2.54, 5.08, None), (2.54, 7.62, None)),
    "U18:2": fields((0, -6.35, None), (0, -3.81, None)),
    "U18:3": fields((0, -6.35, None), (0, -3.81, None)),
    "U18:4": fields((0, -6.35, None), (0, -3.81, None)),
    "J37": below(3.81, 6.35),
    "D12": west(2.54),
    "U19": fields((0, -10.16, None), (0, 10.16, None)),
    "U18:5": fields((2.54, -1.27, "left"), (2.54, 1.27, "left")),
    "J19": fields((-10.16, -27.94, None), (-10.16, -25.4, None)),
    "J20": above(5.08, 2.54),
})
# The rectangle stops above the title block (US Letter, its top at 172 mm), so the bottom band
# stands below it; the rectangle's fill drawn over the title block hid the title on the first render.
RECT = (12.7, 19.05, 265.43, 170.18)
TITLE = "h7-seed-bench: io"
PWR_FLAGS = 0

# The USB notes (`PAGE_NOTES.io`, circuits/h7-seed-bench/board.ts, from blocks/io.ts USB_NOTES), wrapped
# at word boundaries into one-line strings for `page.Wiring.note`; tests/circuits/
# h7-seed-bench-page-notes.test.ts holds the committed sheet's note lines, joined with spaces, to the
# board's text. East of the USB band, over the title block.
NOTES = [
    ([
        "Contract pin 11 USB_EN_N drives nothing on this board: the TS3USB221 isolation switch it",
        "enables in the full design (R-14) is leadless and not carried; its Seed socket pad is",
        "the only thing on the net.",
        "The USB data links are off by default. Fit the two shunts only once the owner's",
        "application firmware is running and has set pins 36/37 up as the USB device; open them,",
        "or unplug the panel USB cable, before any reset or bootloader entry and while the ROM or",
        "Daisy bootloader runs (AN2606 Rev 70 Table 135: PB14 is USART1_TX in the ROM",
        "bootloader).",
        "Each shunt goes along a row of the 2 x 2 header (pads 1-2 and 3-4). A shunt across the",
        "rows (1-3 or 2-4) would join D- to D+.",
        "No USB ESD part is fitted: the full design's USBLC6-2SC6 has no through-hole form, and",
        "CR-SEED-OPEN-ESD (OWN-03) is open for this board's jacks.",
    ], (6650, 5800)),
]

# Ports reaching one pin on this page take a stroke: the family member's the draft draws, where one
# shares their prefix (copperhead's family rule, netColorsOf), else the default. Read from
# net_strokes.json, which build_block.sh and replay.sh generate from the draft before this file is read.
import json  # noqa: E402

STROKES = json.loads((pathlib.Path(__file__).resolve().parent / "net_strokes.json").read_text())
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {
    "MIDI_UART_TX": STROKES["MIDI_UART_RX"],
    "USB_DM": STROKES["USB_C_DM"],
    "USB_DP": STROKES["USB_C_DP"],
    "SPARE1": DEFAULT_STROKE,
    "SPARE2": DEFAULT_STROKE,
    "SPARE3": DEFAULT_STROKE,
    "SPARE4": DEFAULT_STROKE,
    "SPARE5": DEFAULT_STROKE,
    "EXP_I2C_SCL": STROKES["EXP_BUF"],
    "EXP_I2C_SDA": STROKES["EXP_BUF"],
}
