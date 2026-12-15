"""Throwaway boards and intents for the placer patch probes (tests/krt/placer-probe.py).

Each case writes one `.kicad_pcb` (every part piled at one point, so the
seeder treats the board as unplaced) and one floorplan intent, both in a
directory the caller owns. The parts are named ZZ_PLACER_* footprints and the
boards resemble no circuit this repository designs: they exist only to put
the pinned placer in the situation each patch is about.
"""
import json
import os

HEADER = """(kicad_pcb
\t(version 20260206)
\t(generator "pcbnew")
\t(generator_version "10.0")
\t(general (thickness 1.6) (legacy_teardrops no))
\t(paper "A4")
\t(layers
\t\t(0 "F.Cu" signal)
\t\t(2 "B.Cu" signal)
\t\t(5 "F.SilkS" user "F.Silkscreen")
\t\t(1 "F.Mask" user)
\t\t(3 "B.Mask" user)
\t\t(25 "Edge.Cuts" user)
\t\t(31 "F.CrtYd" user "F.Courtyard")
\t\t(35 "F.Fab" user)
\t)
\t(setup (pad_to_mask_clearance 0))
"""

PILE = (60.0, 30.0)


class Board:
    def __init__(self):
        self.parts = []
        self.n = 1000

    def _uuid(self):
        self.n += 1
        return f"00000000-0000-4000-8000-{self.n:012d}"

    def part(self, ref, value, court, pads, at=PILE):
        """`court` is (hx, hy), the courtyard half-extents; `pads` is
        [(number, x, y, w, h, net)]."""
        hx, hy = court
        lines = [
            '\t(footprint "ZZ_PLACER_PART"',
            '\t\t(layer "F.Cu")',
            f'\t\t(uuid "{self._uuid()}")',
            f'\t\t(at {at[0]} {at[1]})',
            f'\t\t(property "Reference" "{ref}" (at 0 -2 0) (layer "F.SilkS") '
            f'(uuid "{self._uuid()}") (effects (font (size 1 1) (thickness 0.15))))',
            f'\t\t(property "Value" "{value}" (at 0 2 0) (layer "F.Fab") '
            f'(uuid "{self._uuid()}") (effects (font (size 1 1) (thickness 0.15))))',
            '\t\t(attr smd)',
            f'\t\t(fp_rect (start {-hx} {-hy}) (end {hx} {hy}) (stroke (width 0.05) '
            f'(type solid)) (fill no) (layer "F.CrtYd") (uuid "{self._uuid()}"))',
        ]
        for num, x, y, w, h, net in pads:
            lines.append(
                f'\t\t(pad "{num}" smd rect (at {x} {y}) (size {w} {h}) '
                f'(layers "F.Cu" "F.Mask") (net "{net}") (uuid "{self._uuid()}"))')
        lines.append('\t)')
        self.parts.append('\n'.join(lines) + '\n')

    def two_pad(self, ref, value, net1, net2):
        self.part(ref, value, (1.7, 1.0),
                  [("1", -0.95, 0, 1.0, 1.3, net1), ("2", 0.95, 0, 1.0, 1.3, net2)])

    def soic8(self, ref, nets):
        """`nets` for pins 1..8; pins 1-4 down the left, 5-8 up the right."""
        pads = []
        for i in range(4):
            pads.append((str(i + 1), -2.7, -1.905 + 1.27 * i, 1.5, 0.6, nets[i]))
            pads.append((str(8 - i), 2.7, -1.905 + 1.27 * i, 1.5, 0.6, nets[7 - i]))
        self.part(ref, "ZZ_CHIP", (3.7, 2.7), pads)

    def sot23(self, ref, nets):
        self.part(ref, "ZZ_REG", (1.7, 1.7),
                  [("1", -0.95, 1.0, 0.6, 0.9, nets[0]),
                   ("2", 0.95, 1.0, 0.6, 0.9, nets[1]),
                   ("3", 0.0, -1.0, 0.6, 0.9, nets[2])])

    def text(self, w, h):
        x0, y0 = 5.0, 5.0
        x1, y1 = x0 + w, y0 + h
        edges = []
        for a, b, c, d in ((x0, y0, x1, y0), (x1, y0, x1, y1),
                           (x1, y1, x0, y1), (x0, y1, x0, y0)):
            edges.append(
                f'\t(gr_line (start {a} {b}) (end {c} {d}) (stroke (width 0.1) '
                f'(type default)) (layer "Edge.Cuts") (uuid "{self._uuid()}"))\n')
        return HEADER + ''.join(self.parts) + ''.join(edges) + ')\n'


def intent(blocks, **extra):
    raw = {"schema": 1, "kind": "floorplan-intent", "board": "fixture.kicad_pcb",
           "units": "mm", "blocks": blocks}
    raw.update(extra)
    return raw


def case_decaps():
    """One SOIC-8 chip U2 whose single V3 pin carries a bulk/hf pair C1/C2,
    a 3-pad regulator U1 on the same rail in another zone, and 40 resistors
    packed into U2's zone (the ring a zone pack fills round its chip)."""
    b = Board()
    b.sot23("U1", ["VIN", "V3", "GND"])
    b.soic8("U2", ["S1", "S2", "S3", "GND", "S4", "S5", "S6", "V3"])
    # The bench's value forms: the hf cap written with a leading dot, and
    # named AFTER its bulk partner so ref order and value order disagree.
    b.two_pad("C1", "10uF", "V3", "GND")
    b.two_pad("C2", ".1uF", "V3", "GND")
    rs = []
    for i in range(40):
        ref = f"R{i + 1}"
        b.two_pad(ref, "10k", f"S{1 + i % 6}", f"X{i}")
        rs.append(ref)
    blocks = [
        {"name": "amp", "refs": ["U2", "C1", "C2"] + rs, "zone": [8, 8, 58, 52]},
        {"name": "reg", "refs": ["U1"], "zone": [80, 20, 100, 40]},
    ]
    return b, (100, 50), intent(blocks, decaps={"max_distance_mm": 10.0, "search_radius_mm": 200.0})


def case_decap_miss():
    """The `decaps` board plus C3, a bound cap on U2's rail whose own zone is
    far from every chip: no pose in its zone is within the limit."""
    b, size, raw = case_decaps()
    b.two_pad("C3", "100n", "V3", "GND")
    raw["blocks"].append({"name": "far", "refs": ["C3"], "zone": [80, 44, 100, 54]})
    return b, size, raw


def jack(b, ref, net):
    """A three-pad edge receptacle, 6 x 8 mm courtyard."""
    b.part(ref, "ZZ_JACK", (3.0, 4.0),
           [("1", -1.5, -2.5, 1.2, 1.2, net), ("2", -1.5, 2.5, 1.2, 1.2, "GND"),
            ("3", 1.5, 0.0, 1.2, 1.2, f"{net}_SW")])


def case_edge_zones():
    """Three receptacles on the west edge, J1 in the northern zone and J2, J3
    in the southern one: an even split of the edge in ref order puts J1 in
    the south and J3 in the north."""
    b = Board()
    for ref in ("J1", "J2", "J3"):
        jack(b, ref, f"N{ref}")
    blocks = [
        {"name": "north_w", "refs": ["J1"], "zone": [5, 5, 35, 27]},
        {"name": "south_w", "refs": ["J2", "J3"], "zone": [5, 33, 35, 55]},
    ]
    edges = [{"ref": r, "edge": "west", "class": "edge_receptacle",
              "overhang_mm": {"min": 0, "max": 0}, "max_setback_mm": 1.5}
             for r in ("J1", "J2", "J3")]
    return b, (100, 50), intent(blocks, edge_connectors=edges)


def case_exclusive():
    """An exclusive zone `reserved` holding TP1, a packed neighbouring zone
    `beside` whose members may stand its 0.5 mm tolerance past their own edge,
    and five unzoned resistors wired to TP1, whose connectivity centroid is
    inside the reserved zone."""
    b = Board()
    b.two_pad("TP1", "ZZ_TP", "T1", "T2")
    side = []
    for i in range(40):
        ref = f"R{i + 1}"
        b.two_pad(ref, "10k", f"B{i}", f"B{i + 1}")
        side.append(ref)
    for i in range(5):
        b.two_pad(f"F{i + 1}", "1k", "T1" if i % 2 else "T2", f"FX{i}")
    blocks = [
        {"name": "reserved", "refs": ["TP1"], "zone": [40, 5, 60, 55], "exclusive": True},
        {"name": "beside", "refs": side, "zone": [60, 5, 80, 55]},
    ]
    return b, (100, 50), intent(blocks)


def case_wide_zone():
    """One zone 194 x 20 mm holding 70 resistors: more than fit at a 2 mm gap
    in the 60 mm window the seeder's ring search reaches from the zone
    centre, far fewer than fit in the zone."""
    b = Board()
    refs = []
    for i in range(70):
        ref = f"R{i + 1}"
        b.two_pad(ref, "10k", f"W{i}", f"W{i + 1}")
        refs.append(ref)
    blocks = [{"name": "wide", "refs": refs, "zone": [8, 10, 202, 30]}]
    return b, (200, 30), intent(blocks)


def case_decap_bad_value():
    """The `decaps` board with an hf cap whose Value is no capacitance."""
    b, size, raw = case_decaps()
    b.two_pad("C3", "TBD", "V3", "GND")
    raw["blocks"][0]["refs"].append("C3")
    return b, size, raw


CASES = {"decaps": case_decaps, "decap_miss": case_decap_miss,
         "decap_bad_value": case_decap_bad_value,
         "edge_zones": case_edge_zones, "exclusive": case_exclusive,
         "wide_zone": case_wide_zone}


def write(case, out_dir):
    """Write `<out_dir>/fixture.kicad_pcb` and `<out_dir>/intent.json` for
    `case`; return their paths."""
    board, (w, h), raw = CASES[case]()
    pcb = os.path.join(out_dir, "fixture.kicad_pcb")
    with open(pcb, "w", encoding="utf-8") as f:
        f.write(board.text(w, h))
    path = os.path.join(out_dir, "intent.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(raw, f, indent=1)
    return pcb, path
