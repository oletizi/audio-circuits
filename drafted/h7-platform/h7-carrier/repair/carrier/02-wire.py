"""Write op-list 02 for the carrier page (cut one): every wire, junction, no-connect and label.

Grown from the flat page's own `flat/02-wire.py` (the starting point; every part stays where
`flat/layout.py` put it). The bands, their taps, the USB path and the entry strip are drawn as the
flat page drew them. What is new is what replaces the flat page's 30 power symbols, since a block
page draws none (TOOLING.md C3, CR-MODULE-PAGE-RAILS) and a duplicate on-page label is collapsed
into a wire (EVALUATING-DRAWINGS.md, P1, "A label"):

- B band rows 18 (3V3_D) and 19 (VIN_MOD) are band wires J2 to J4, as every other row is; row 20
  (GND) is a stub east of J2 to its label and a drop to the mid GND row, and J4's pin 20 joins GND
  round the east of the breakouts, down to J3's pin 20 and the A band's row 20.
- 3V3_D: from row 18 down and west to U1's VCC and C1, on to J7 and TP2 in the entry strip; and down
  from row 18 to R1.
- VIN_MOD: from row 19 down, west under J2, up and west over the entry strip to F1 and TP1.
- VREF_A: from row 1 up, west over J2 and down to J8 and TP3.
- GND: a row under the entry strip, a row under the USB parts' Rd/C3/C1 (the mid row), a row under
  the USB parts (the bottom row), joined down the page's west edge, down from C3 and up to J2's pin
  20; U1's S down to the bottom row, which runs on to J1's pin 20.
- VBUS (private): the receptacle's rail east to C3, down to U2's VBUS, and over the top of the page
  and down the east edge to R2.

Every label is LOCAL here. One label per band row, naming its contract net, at x 6000 mil (the flat
page's label column), and VIN_IN's on the J5-F1 wire. Op-list 04 (`tools/draught/hierarchical-labels.ts
ops`) makes a PORT's label the block's hierarchical label at the same place; the label of a band net
that is not a port stays local. Since the loopback plan's controller ruling 12 cut one ports only the
nets another block or a root PWR_FLAG home binds (GND, 3V3_D, VIN_IN and the four contract SAI nets),
so 33 of the 40 labels are local: each names a net private to the block, once, as the flat page's
did.

Checks, each refusing: a segment not axis-aligned or of zero length; a wire end on another
segment's interior (KiCad would join it); a pin on a segment's interior; a wire end on a pin of
another net than the one it is drawn for (nets from the committed intent, `intent.json`, and the
ports); a label not on a wire drawn for its own net; a port without exactly one label; a label
twice, or a label for a net that is neither a port nor a band row's.

usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out> > 02-wire.json
"""
import json
import pathlib
import sys
from collections import Counter

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
import title_block  # noqa: E402

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 02-wire.py <pins.json> <ports.json> <sheet-file-name> <nets-sidecar-out>")
PINS = json.loads(pathlib.Path(sys.argv[1]).read_text())
PORTS = json.loads(pathlib.Path(sys.argv[2]).read_text())
INTENT = json.loads((HERE / "intent.json").read_text())
TITLE = "h7-carrier: carrier"

PIN_NET = {}
for net in INTENT["nets"]:
    for pin in net["pins"]:
        PIN_NET[pin] = net["name"]
PORT_NAMES = {port["name"] for port in PORTS}
for port in PORTS:
    for pin in port["pins"]:
        if PIN_NET.get(pin, port["name"]) != port["name"]:
            raise SystemExit(f"02-wire: {pin} is on {PIN_NET[pin]} in the intent and on port {port['name']}")
        PIN_NET[pin] = port["name"]


def p(ref_pin):
    ref, pin = ref_pin.split(".")
    if ref not in PINS or pin not in PINS[ref]:
        raise SystemExit(f"02-wire: no pin {ref_pin} in {sys.argv[1]}")
    return tuple(PINS[ref][pin])


segments = []  # ((x1, y1), (x2, y2), net)
labels = []    # (name, (x, y), rotation)


def path(net, *pts):
    """A polyline on one net, as straight segments; each point a REF.PIN or an (x, y) in mils."""
    xy = []
    for q in pts:
        if isinstance(q, str):
            if PIN_NET.get(q) != net:
                raise SystemExit(f"02-wire: {q} is on {PIN_NET.get(q)}, not on {net}")
            xy.append(p(q))
        else:
            xy.append(tuple(q))
    for a, b in zip(xy, xy[1:]):
        if a[0] != b[0] and a[1] != b[1]:
            raise SystemExit(f"02-wire: segment {a}-{b} on {net} is not axis-aligned")
        if a == b:
            raise SystemExit(f"02-wire: zero-length segment at {a} on {net}")
        segments.append((a, b, net))


LABEL_X = 6000                                                   # the flat page's label column
B_TAPS = {17: 6800, 16: 7000, 12: 7700, 13: 8000, 14: 8300, 15: 8600, 11: 9100}   # the flat page's
A_TAP_X = 7200                                                   # USB_EN_N, the flat page's
X_VREF_TAP = 6300      # VREF_A leaves row 1 here (the flat page's VREF_A symbol column)
X_VIN_MOD_TAP = 5900   # VIN_MOD leaves row 19
X_3V3_TAP = 6100       # 3V3_D leaves row 18 for U1
X_R1 = 7400            # 3V3_D leaves row 18 for R1, straight down to it
X_GND_B = 6200         # row 20's stub turns down here to the mid GND row
X_GND_E = 9500         # J4's pin 20 turns down here
X_EAST = 10100         # GND round the east of the breakouts
X_VBUS_UP = 4900       # VBUS leaves the receptacle rail upward
X_VBUS_E = 10200       # VBUS down the east edge to R2
X_WEST = 600           # GND down the page's west edge
X_ENTRY_3V3 = 3100     # 3V3_D down from the entry strip (the flat page's 3V3_D symbol point)
X_ENTRY_VIN = 2000     # VIN_MOD up from the entry strip (the flat page's VIN_MOD symbol point)
X_ENTRY_VREF = 4100    # VREF_A up from the entry strip (the flat page's VREF_A symbol point)
X_MID_DOWN = 3800      # GND from the mid row down to the bottom row, under C3
X_S = 5300             # U1's S down to the bottom row (the flat page's GND symbol column)
Y_TOP = 750            # VBUS over the top
Y_VREF = 900           # VREF_A over J2
Y_VIN = 1250           # VIN_MOD over the entry strip
Y_ENTRY_GND = 2100     # GND under the entry strip
Y_ENTRY_3V3 = 2400     # 3V3_D from the entry strip east to U1
Y_VIN_UNDER = 3200     # VIN_MOD west under J2
Y_3V3_UNDER = 3300     # 3V3_D west under J2 to U1
Y_MID = 3400           # the mid GND row
Y_E_GND = 4300         # J4's GND east, above J3
Y_BOTTOM = 5000        # the bottom GND row
Y_UNDER_A = 6600       # under the A band

# --- B band: contract pins 21-40, J2 (socket) pad k to J4 (breakout) pad k. ---------------
B_NETS = {1: "VREF_A", 2: "POS1", 3: "POS2", 4: "POS3", 5: "POS4", 6: "POS5", 7: "POS6", 8: "EXPR_TIP",
          9: "HW_REV", 10: "EXPR_DETECT", 11: "USB_VBUS_SENSE", 12: "CODEC_DOUT", 13: "CODEC_DIN",
          14: "CODEC_LRCK", 15: "CODEC_BCK", 16: "USB_DM", 17: "USB_DP", 18: "3V3_D", 19: "VIN_MOD"}
B_STOPS = {1: [X_VREF_TAP], 18: [X_3V3_TAP, X_R1], 19: []}
for k, net in B_NETS.items():
    y = p(f"J2.{k}")[1]
    labels.append((net, (LABEL_X, y), 0))
    stops = sorted({LABEL_X, *B_STOPS.get(k, []), *([B_TAPS[k]] if k in B_TAPS else [])})
    if k == 19:
        stops = sorted({X_VIN_MOD_TAP, LABEL_X})
    path(net, f"J2.{k}", *[(x, y) for x in stops], f"J4.{k}")
# Row 20, GND: J2's pin 20 to its label and down to the mid row; J4's pin 20 is joined round the east.
Y20 = p("J2.20")[1]
path("GND", "J2.20", (LABEL_X, Y20), (X_GND_B, Y20), (X_GND_B, Y_MID))
labels.append(("GND", (LABEL_X, Y20), 0))
# B taps.
path("USB_DP", (B_TAPS[17], p("J2.17")[1]), (B_TAPS[17], p("U1.8")[1]), "U1.8")
path("USB_DM", (B_TAPS[16], p("J2.16")[1]), (B_TAPS[16], p("U1.7")[1]), "U1.7")
for k, tp in ((12, "TP5"), (13, "TP6"), (14, "TP7"), (15, "TP8")):
    path(B_NETS[k], (B_TAPS[k], p(f"J2.{k}")[1]), f"{tp}.1")
path("USB_VBUS_SENSE", (B_TAPS[11], p("J2.11")[1]), "R2.2")
path("USB_VBUS_SENSE", "R3.1", "C4.1")
# Rails off the band.
path("VREF_A", "J8.1", "TP3.1", (X_ENTRY_VREF, p("TP3.1")[1]), (X_ENTRY_VREF, Y_VREF), (X_VREF_TAP, Y_VREF),
     (X_VREF_TAP, p("J2.1")[1]))
path("3V3_D", (X_3V3_TAP, p("J2.18")[1]), (X_3V3_TAP, Y_3V3_UNDER), (p("U1.10")[0], Y_3V3_UNDER))
path("3V3_D", "C1.1", (p("U1.10")[0], p("C1.1")[1]), (p("U1.10")[0], Y_3V3_UNDER), "U1.10")
path("3V3_D", "J7.1", "TP2.1", (X_ENTRY_3V3, p("TP2.1")[1]), (X_ENTRY_3V3, Y_ENTRY_3V3),
     (p("U1.10")[0], Y_ENTRY_3V3), (p("U1.10")[0], p("C1.1")[1]))
path("3V3_D", (X_R1, p("J2.18")[1]), "R1.1")
path("VIN_MOD", (X_VIN_MOD_TAP, p("J2.19")[1]), (X_VIN_MOD_TAP, Y_VIN_UNDER), (X_VBUS_UP + 100, Y_VIN_UNDER),
     (X_VBUS_UP + 100, Y_VIN), (X_ENTRY_VIN, Y_VIN), (X_ENTRY_VIN, p("TP1.1")[1]))
path("VIN_MOD", "F1.2", "TP1.1", (X_ENTRY_VIN, p("TP1.1")[1]))

# --- A band: contract pins 1-20, J1 (socket) pad k to J3 (breakout) pad k. ----------------
A_NETS = {1: "SPARE1", 2: "SPARE2", 3: "SPARE3", 4: "LED2", 5: "LED1", 6: "FSW1", 7: "SPARE4",
          8: "RELAY_EN", 9: "FSW2", 10: "SPARE5", 11: "USB_EN_N", 12: "EXP_I2C_SCL",
          13: "EXP_I2C_SDA", 14: "MIDI_UART_TX", 15: "MIDI_UART_RX", 16: "RESERVED_16",
          17: "RESERVED_17", 18: "RESERVED_18", 19: "RESERVED_19"}
for k, net in A_NETS.items():
    y = p(f"J1.{k}")[1]
    labels.append((net, (LABEL_X, y), 0))
    if k == 11:
        path(net, f"J1.{k}", (LABEL_X, y), (A_TAP_X, y), f"J3.{k}")
    else:
        path(net, f"J1.{k}", (LABEL_X, y), f"J3.{k}")
path("GND", "J1.20", "J3.20")
path("USB_EN_N", (A_TAP_X, p("J1.11")[1]), (A_TAP_X, p("U1.6")[1]))
path("USB_EN_N", "U1.6", (A_TAP_X, p("U1.6")[1]), "R1.2")

# --- GND ----------------------------------------------------------------------------------
# J4's pin 20 down past R3 and C4, east of the breakouts, down to J3's pin 20 from below.
path("GND", "J4.20", (X_GND_E, p("J4.20")[1]), (X_GND_E, p("R3.2")[1]), (X_GND_E, Y_E_GND), (X_EAST, Y_E_GND),
     (X_EAST, Y_UNDER_A), (p("J3.20")[0], Y_UNDER_A), "J3.20")
path("GND", "C4.2", "R3.2", (X_GND_E, p("R3.2")[1]))
# The entry strip's row, and down the west edge to the bottom row.
path("GND", "J5.2", (p("J5.2")[0], Y_ENTRY_GND))
path("GND", "R7.2", (p("R7.2")[0], Y_ENTRY_GND))
path("GND", "R8.2", (p("R8.2")[0], Y_ENTRY_GND))
path("GND", "TP4.1", (p("TP4.1")[0], Y_ENTRY_GND))
path("GND", (X_WEST, Y_BOTTOM), (X_WEST, Y_ENTRY_GND), (p("J5.2")[0], Y_ENTRY_GND), (p("R7.2")[0], Y_ENTRY_GND),
     (p("R8.2")[0], Y_ENTRY_GND), (p("TP4.1")[0], Y_ENTRY_GND))
# The mid row: R5, R4, C3, C1, east to row 20's drop.
path("GND", "R4.2", (p("R4.2")[0], Y_MID))
path("GND", "C3.2", (X_MID_DOWN, Y_MID))
path("GND", "R5.2", (p("R4.2")[0], Y_MID), (X_MID_DOWN, Y_MID), "C1.2", (X_GND_B, Y_MID))
# The bottom row: the shield's R6 and C2, the receptacle, U2, the mid row's drop, U1, U1's S.
for pin in ("R6.2", "C2.2", "J6.A1", "U2.2", "U1.5"):
    path("GND", pin, (p(pin)[0], Y_BOTTOM))
path("GND", (X_MID_DOWN, Y_MID), (X_MID_DOWN, Y_BOTTOM))
path("GND", "U1.9", (X_S, p("U1.9")[1]), (X_S, Y_BOTTOM))
bottom = sorted({X_WEST, X_MID_DOWN, X_S, *(p(q)[0] for q in ("R6.2", "C2.2", "J6.A1", "U2.2", "U1.5"))})
path("GND", *[(x, Y_BOTTOM) for x in bottom])
# The bottom row on to J1's pin 20, from below.
path("GND", (X_S, Y_BOTTOM), (X_S, Y_UNDER_A), (p("J1.20")[0], Y_UNDER_A), "J1.20")

# --- the receptacle, VBUS, the ESD part and the switch (the flat page's) -------------------
D_PLUS_Y = p("U1.1")[1]
D_MINUS_Y = 4800
D_MINUS_RISE_X = 4300
path("VBUS", "J6.A4", (p("U2.5")[0], p("J6.A4")[1]), "C3.1", (X_VBUS_UP, p("C3.1")[1]), (X_VBUS_UP, Y_TOP),
     (X_VBUS_E, Y_TOP), (X_VBUS_E, p("R2.1")[1]), "R2.1")
path("VBUS", (p("U2.5")[0], p("J6.A4")[1]), "U2.5")
path("USB_CC1", "J6.A5", "R4.1")
path("USB_CC2", "J6.B5", "R5.1")
path("USB_C_DP", "J6.A6", (2000, p("J6.A6")[1]), (2000, p("J6.B6")[1]))
path("USB_C_DP", "J6.B6", (2000, p("J6.B6")[1]), (2000, D_PLUS_Y), (p("U2.1")[0], D_PLUS_Y),
     (p("U2.6")[0], D_PLUS_Y), "U1.1")
path("USB_C_DP", "U2.1", (p("U2.1")[0], D_PLUS_Y))
path("USB_C_DP", "U2.6", (p("U2.6")[0], D_PLUS_Y))
path("USB_C_DM", "J6.A7", (2100, p("J6.A7")[1]), (2100, p("J6.B7")[1]))
path("USB_C_DM", "J6.B7", (2100, p("J6.B7")[1]), (2100, D_MINUS_Y), (3100, D_MINUS_Y),
     (3700, D_MINUS_Y), (D_MINUS_RISE_X, D_MINUS_Y), (D_MINUS_RISE_X, p("U1.2")[1]), "U1.2")
path("USB_C_DM", "U2.3", (3100, p("U2.3")[1]), (3100, D_MINUS_Y))
path("USB_C_DM", "U2.4", (3700, p("U2.4")[1]), (3700, D_MINUS_Y))
path("USB_SHIELD", "J6.SH", "C2.1", "R6.1")

# --- the power entry and the dummy loads ----------------------------------------------------
VIN_IN_X = 1100
path("VIN_IN", "J5.1", (VIN_IN_X, p("J5.1")[1]), "F1.1")
labels.append(("VIN_IN", (VIN_IN_X, p("J5.1")[1]), 90))
path("DUMMY_3V3D", "J7.2", "R7.1")
path("DUMMY_VREF_A", "J8.2", "R8.1")

# --- checks ----------------------------------------------------------------------------------
ends = Counter()
for a, b, _ in segments:
    ends[a] += 1
    ends[b] += 1
pin_at = {}
for ref in PINS:
    for number, xy in PINS[ref].items():
        pin_at.setdefault(tuple(xy), []).append(f"{ref}.{number}")
pin_points = Counter({pt: 1 for pt in pin_at})
junctions = [pt for pt in sorted(set(ends)) if ends[pt] + pin_points.get(pt, 0) >= 3]


def interior(pt, a, b):
    on_x = a[0] == b[0] == pt[0] and min(a[1], b[1]) < pt[1] < max(a[1], b[1])
    on_y = a[1] == b[1] == pt[1] and min(a[0], b[0]) < pt[0] < max(a[0], b[0])
    return on_x or on_y


for a, b, net in segments:
    for pt in ends:
        if pt not in (a, b) and interior(pt, a, b):
            raise SystemExit(f"02-wire: a segment ends at {pt}, inside segment {a}-{b} ({net}); split it there")
    for pt in pin_points:
        if interior(pt, a, b):
            raise SystemExit(f"02-wire: a pin sits at {pt}, inside segment {a}-{b} ({net}); KiCad would join it")
    for pt in (a, b):
        for pin in pin_at.get(pt, []):
            if PIN_NET.get(pin) != net:
                raise SystemExit(f"02-wire: segment {a}-{b} drawn for {net} ends on {pin}, which is on {PIN_NET.get(pin)}")
for name, at, _ in labels:
    under = {net for a, b, net in segments if at in (a, b)}
    if under != {name}:
        raise SystemExit(f"02-wire: label {name} at {at} sits on wire ends drawn for {sorted(under)}")
named = Counter(name for name, _, _ in labels)
BAND_NETS = set(A_NETS.values()) | set(B_NETS.values())
if any(n != 1 for n in named.values()):
    raise SystemExit(f"02-wire: a label is drawn more than once: {dict(named)}")
if not PORT_NAMES <= set(named):
    raise SystemExit(f"02-wire: the ports {sorted(PORT_NAMES - set(named))} have no label")
if not set(named) <= PORT_NAMES | BAND_NETS:
    raise SystemExit(f"02-wire: the labels {sorted(set(named) - PORT_NAMES - BAND_NETS)} name neither a port nor a band row's net")

ops = [{"op": "add_wire", "vertices": [list(a), list(b)]} for a, b, _ in segments]
ops += [{"op": "add_junction", "at": list(pt)} for pt in junctions]
for pin in INTENT["noConnect"]:
    ops.append({"op": "add_no_connect", "pin": pin})
for name, (x, y), rot in labels:
    ops.append({"op": "add_net_label", "name": name, "at": [x, y], "scope": "local", "rotation": rot})
ops.append({"op": "set_title_block", "title": TITLE, "date": title_block.DATE, "rev": title_block.REV,
            "comment1": title_block.COMMENT1})
pathlib.Path(sys.argv[4]).write_text(json.dumps(
    [[a[0], a[1], b[0], b[1], net] for a, b, net in segments], indent=0) + "\n")
print(json.dumps({"protocol_version": 2, "target_format": "kicad", "target_file": sys.argv[3], "ops": ops}, indent=1))
