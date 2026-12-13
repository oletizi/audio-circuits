"""The h7-seed-stack-io board's io page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

COPIED FROM THE BENCH'S (`drafted/h7-seed-bench/h7-seed-bench/repair/io/layout.py`) LESS J35, J36, J37 AND J19 (h7
Seed stack plan 2, Task 7). The stack's io block is the bench's without the expression junction J35, the MIDI OUT and
MIDI IN junctions J36 and J37, and the USB-C receptacle J19: those are on the controls board (plan 2 decision 4), so
each of the thirteen nets that reached them is the block's port here (io_EXP_TIP_J, io_EXP_RING, io_EXP_RN,
io_MIDI_OUT_TIP, io_MIDI_OUT_RING, io_MIDI_IN_TIP, io_MIDI_IN_RING, io_VBUS, io_USB_CC1, io_USB_CC2, io_USB_C_DM,
io_USB_C_DP, io_USB_SHIELD), and J35's, J36's and J19's ground pins are gone from GND. What changed from the bench's
file, and nothing else:
- J35's, J36's, J37's and J19's PARTS and FIELDS entries are removed.
- Each of the thirteen nets ends in its port label, 200 mil from the pin it reaches, on that pin's row: the expression
  ports west of R112 (tip) and C80 (ring), pointing west, where J35 stood, and the ring-normal east of R116, pointing
  east; the MIDI OUT ports pointing east, the ring on a stub from the ladder's ring vertical where J36's R pad stood and
  the tip from R127's top; the MIDI IN ports pointing west, the ring into D12 and U19 and the tip into R128, where J37
  stood; the USB ports pointing west, io_VBUS into R133 where J19's VBUS pin stood, io_USB_CC1 and io_USB_CC2 into the
  tops of R130 and R131, io_USB_C_DM and io_USB_C_DP into J20's 2 and 4 (the pair one above the other, 100 mil apart),
  and io_USB_SHIELD pointing east from C87 and R132.
- R116 and R117 stand 100 mil further west (R116 at 1050, R117 at 900), so the ring-normal's label, east of R116, is
  clear of C80's drop to GND; EXPR_DETECT's stub rises from R117's top as on the bench.
- X_GJ12, the vertical joining the top and middle bands' GND rows, moves from 5850 to 10350, east of C86, where the
  V_MIDI row has ended: on the bench it crossed the V_MIDI row at 5850 (one crossing), and at 5850 it would run through
  the MIDI IN tip label's text.
- The bottom band rises: with J19 gone the shield row (Y_SHIELD) is at 6800 and the bottom GND row (Y_G3) at 7100, from
  the bench's 7500 and 7800; C87 and R132 stand on the shield row.
- The nine of the thirteen nets that reach one pin on this page, which this board's draft therefore draws no wire for,
  take the stroke this board's draft gives their io_ family, and USB_DM and USB_DP take USB_VBUS_SENSE's
  (UNDRAWN_STROKES, below).
- V_MIDI's PWR_FLAG stands on this page, at V_MIDI's label, pointing north (PWR_FLAGS; the board's
  `repair/tools/pwr-flag-homes.ts` homes it here because the root's flag rules seat two flags on this board's root and
  not three). The bench's io page drew no flag.
- NOTES are the stack's io notes, not the bench's: the pin 11 line is dropped and the ESD line's "this board's jacks"
  reads "the stack's panel jacks, on the controls board" (plan 2 controller ruling, Task 7 follow-up).
- TITLE names this board.

The block (`circuits/h7-seed-stack/drawing/io.ts`, the bench's io block less J35, J36, J37 and J19): the expression
input (R111 to R117, C80, C81, C83, D10, D11, U17 unit A the follower, unit B a spare follower of GND, unit C on VREF_A
with C82); HW_REV (R118, R119, C84); MIDI out (U18 SN74HC125N gate 1 from MIDI_TX_BUF, R120 from MIDI_UART_TX, R121 and
R122 pull-ups to V_MIDI, Q5 LP0701 high side, R123 to R126 in parallel to io_MIDI_OUT_RING, R127 on io_MIDI_OUT_TIP;
gates 2-4 with OE on V_MIDI, A on GND, Y open; the supply unit with C85 and C86); MIDI in (R128 from io_MIDI_IN_TIP, D12
and U19 H11L1 on io_MIDI_IN_RING, R129); USB (R130 and R131 on the CC ports, R133 and R134 with C88 for VBUS sense, C87
and R132 on the shield, the 2 x 2 link header J20); the spare header J21.

Three bands read west to east, each with its own GND row along its bottom:
- Top: the expression input at the west: io_EXP_TIP_J's label into R112 on the T row (C81 and R113 hanging), R114 into
  the follower, R115 onto EXPR_TIP (C83 hanging) to its label; io_EXP_RING's label into C80 (hanging) and R111 onto
  REF_OUT (D11 hanging to GND, D10 rising to the VREF_A row, across the T row: one crossing); R116 from io_EXP_RN's
  label (east of it) onto EXPR_DETECT (its label on a stub rising from the node, R117 hanging to the GND row, whose
  label is west of it). East of it HW_REV (R118 down from VREF_A onto the HW_REV row, R119 and C84 hanging), U17's
  supply unit and C82 between the VREF_A row and the GND row, U17's spare follower (its +IN's run to GND crosses its own
  loop: one crossing), and J21 at the east edge, each pin west to its label. The VREF_A row runs along the top from its
  label at the west; the GND row runs east to X_GJ12.
- Middle: MIDI out at the west (MIDI_UART_TX's label, R120 onto MIDI_TX_BUF, R121 rising to V_MIDI, the run down and
  east into gate 1's OE; gate 1's A down to GND, across that run: one crossing; its Y onto MIDI_GATE, R122 rising, into
  Q5's gate; Q5's source up to V_MIDI, its drain onto the ladder of R123 to R126, whose ring vertical's stub runs east
  to io_MIDI_OUT_RING's label; R127 from io_MIDI_OUT_TIP's label, west of it, down to GND), gates 2-4 over the V_MIDI
  row, each A up to the top band's GND row and OE down to V_MIDI; MIDI in (io_MIDI_IN_RING's label into D12 and U19's
  LED, io_MIDI_IN_TIP's label into R128 and on to D12 and U19, U19's output onto MIDI_UART_RX with R129 rising, to its
  label), and U18's supply unit, C85 and C86 between the V_MIDI row and the GND row. The V_MIDI row along the top of
  the band, its label at the west; the top band's GND row joins the middle band's down X_GJ12, east of C86.
- Bottom: USB (io_VBUS's label into R133 onto USB_VBUS_SENSE with R134 and C88 hanging, to its label; io_USB_CC1's and
  io_USB_CC2's labels into R130 and R131 hanging; io_USB_C_DM's and io_USB_C_DP's labels into J20's 2 and 4, mirrored so
  they face west; J20's 1 and 3 east to USB_DM's and USB_DP's labels; io_USB_SHIELD's label west to C87 and R132, which
  hang to GND). Its GND row joins the middle band's up the west edge. The page note (`PAGE_NOTES.io`) east of it, over
  the title block.

Symbol geometry (read from the draft's lib_symbols), at rotation 0, unmirrored, sheet coordinates:
Connector_Generic:Conn_02x02_Odd_Even 1 and 3 200 west, 2 and 4 300 east; Connector_Generic:Conn_01x07 pins 200 west,
1 at 300 north to 7 at 300 south; Amplifier_Operational:MCP6002-xP units A and B + 300 west 100 north, - 300 west 100
south, output 300 east, unit C V+ 100 west 300 north, V- 100 west 300 south; 74xx:74LS125 gate units OE 250 south, A
300 west, Y 300 east, unit 5 VCC 500 north, GND 500 south; Isolator:H11L1 1 300 west 100 north, 2 300 west 100 south, 3
200 west, 4 300 east, 5 300 south, 6 300 north; Transistor_FET:Q_PMOS_SGD 2 G 200 west, 3 D 100 east 200 north, 1 S
100 east 200 south (mirrored top to bottom, S north); Diode:BAT43 and Diode:1N4148 1 (K) 150 west, 2 (A) 150 east (at
90, K south; at 270, K north).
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
Y_SHIELD = 6800    # the USB shield row (the bench's 7500; see the docstring)
Y_G3 = 7100        # the bottom band's GND row (the bench's 7800; see the docstring)
X_GJ12 = 10350     # the vertical joining the top and middle bands' GND rows (the bench's 5850; see the docstring)
X_GJ23 = 650       # the vertical joining the middle and bottom bands' GND rows
LABEL_RUN = 200    # each jack-end or USB port's label stands this far from the pin it reaches

PARTS = {
    # Expression.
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
    "R116": (1050, 2650, 270, "none"),
    "R117": (900, 2850, 0, "none"),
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
    "R127": (5450, 4550, 0, "none"),
    "U18:2": (3900, 3300, 0, "none"),
    "U18:3": (4600, 3300, 0, "none"),
    "U18:4": (5300, 3300, 0, "none"),
    # MIDI in, U18's supply.
    "R128": (6750, 4900, 90, "none"),
    "D12": (7000, 4750, 270, "none"),
    "U19": (7700, 4700, 0, "none"),
    "R129": (8300, 4450, 180, "none"),
    "U18:5": (9400, 4100, 0, "none"),
    "C85": (9700, 3750, 0, "none"),
    "C86": (10000, 3750, 0, "none"),
    # USB.
    "R133": (2450, 5900, 90, "none"),
    "R134": (5300, 6050, 0, "none"),
    "C88": (5550, 6050, 0, "none"),
    "R130": (5050, 6250, 0, "none"),
    "R131": (4800, 6350, 0, "none"),
    "J20": (3400, 6400, 0, "y"),
    "C87": (1000, Y_SHIELD + 150, 0, "none"),
    "R132": (800, Y_SHIELD + 150, 0, "none"),
}

H = above(4.445, 2.159)      # a horizontal resistor's fields, above it
FIELDS = {ref: east(1.778) for ref in PARTS if ref.startswith("R")}
FIELDS.update({ref: east(2.794) for ref in PARTS if ref.startswith("C")})
FIELDS.update({ref: H for ref in ("R112", "R114", "R115", "R111", "R120", "R123", "R124", "R125",
                                  "R126", "R128", "R133")})
FIELDS.update({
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
    "U18:2": fields((0, -6.35, None), (0, -3.81, None)),
    "U18:3": fields((0, -6.35, None), (0, -3.81, None)),
    "U18:4": fields((0, -6.35, None), (0, -3.81, None)),
    "D12": west(2.54),
    "U19": fields((0, -10.16, None), (0, 10.16, None)),
    "U18:5": fields((2.54, -1.27, "left"), (2.54, 1.27, "left")),
    "J20": above(5.08, 2.54),
})
# The rectangle stops above the title block (US Letter, its top at 172 mm), so the bottom band
# stands below it; the rectangle's fill drawn over the title block hid the title on the first render.
RECT = (12.7, 19.05, 265.43, 170.18)
TITLE = "h7-seed-stack-io: io"
# One: V_MIDI's, at its label (X_VM_LABEL, Y_VM), standing north (repair/tools/pwr-flag-homes.ts says why this net's
# flag is on this page and not the root). The bench's io page drew none.
PWR_FLAGS = 1
X_VM_LABEL = 1400  # V_MIDI's label, at the west end of its row

# The USB notes (`PAGE_NOTES.io`, circuits/h7-seed-stack/drawing/io.ts: the bench's lines less its pin 11
# line, which the seed board's page carries, and with the ESD line's jacks on the controls board; that
# module's comment says why), wrapped at word boundaries into one-line strings for `page.Wiring.note`,
# as the bench's are. East of the USB band, over the title block.
NOTES = [
    ([
        "The USB data links are off by default. Fit the two shunts only once the owner's",
        "application firmware is running and has set pins 36/37 up as the USB device; open them,",
        "or unplug the panel USB cable, before any reset or bootloader entry and while the ROM or",
        "Daisy bootloader runs (AN2606 Rev 70 Table 135: PB14 is USART1_TX in the ROM",
        "bootloader).",
        "Each shunt goes along a row of the 2 x 2 header (pads 1-2 and 3-4). A shunt across the",
        "rows (1-3 or 2-4) would join D- to D+.",
        "No USB ESD part is fitted: the full design's USBLC6-2SC6 has no through-hole form, and",
        "CR-SEED-OPEN-ESD (OWN-03) is open for the stack's panel jacks, on the controls board.",
    ], (6650, 5800)),
]

# Ports reaching one pin on this page take a stroke: the family member's the draft draws, where one
# shares their prefix (copperhead's family rule, netColorsOf: two or more nets sharing the prefix
# before the first underscore), else the default. Read from net_strokes.json, which the replay
# generates from the draft before this file is read. This board's draft gives its families other
# strokes than the bench's did. The nine io_ ports that reach one pin each (the jack-end and USB nets
# whose other end is on the controls board) join the io_ family, whose drafted members (io_EXP_RING,
# io_MIDI_IN_RING, io_MIDI_OUT_RING, io_USB_SHIELD) this draft draws in one stroke; USB_DM and USB_DP
# join USB_VBUS_SENSE (the bench's took USB_C_DM's, which is io_USB_C_DM here, in the io_ family). A
# drawing choice, not a transcription.
import json  # noqa: E402

STROKES = json.loads((pathlib.Path(__file__).resolve().parent / "net_strokes.json").read_text())
DEFAULT_STROKE = "(stroke (width 0.254) (type default))"
UNDRAWN_STROKES = {
    "MIDI_UART_TX": STROKES["MIDI_UART_RX"],
    "USB_DM": STROKES["USB_VBUS_SENSE"],
    "USB_DP": STROKES["USB_VBUS_SENSE"],
    "SPARE1": DEFAULT_STROKE,
    "SPARE2": DEFAULT_STROKE,
    "SPARE3": DEFAULT_STROKE,
    "SPARE4": DEFAULT_STROKE,
    "SPARE5": DEFAULT_STROKE,
    "EXP_I2C_SCL": STROKES["EXP_BUF"],
    "EXP_I2C_SDA": STROKES["EXP_BUF"],
    **{net: STROKES["io_EXP_RING"] for net in (
        "io_EXP_TIP_J", "io_EXP_RN", "io_MIDI_OUT_TIP", "io_MIDI_IN_TIP", "io_VBUS", "io_USB_CC1", "io_USB_CC2",
        "io_USB_C_DM", "io_USB_C_DP")},
}
