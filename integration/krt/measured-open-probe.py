"""Probe route.py's measured-open backstop (route-measured-reconcile.patch): which in-scope nets the board itself shows
open and that the final reconciliation must therefore retry.

Used by integration/krt/route-measured-reconcile-patch.test.ts. Writes a throwaway board into <out-dir> (ZZ_* parts that
resemble no circuit of this repository) with five nets:
  OPENX   two pads, one track that stops 3 mm short of the second pad      -> open with copper: named
  JOINED  two pads joined by one track                                     -> connected: not named
  BARE    two pads, no copper                                              -> zero copper (#655's): not named
  POURED  two pads, a pour of its own, no track                            -> pour-owning (custody's): not named
  LONE    one pad                                                          -> nothing to join: not named
and prints one JSON object: the names measured_open_nets gives with every net in scope, and with OPENX left out of
scope (as a '!'-negated net is). On an engine without the patch, route.py has no measured_open_nets and this exits 1.

Usage (cwd = the engine checkout): .venv/bin/python -B -I <this file> <out-dir>
"""
import json
import os
import sys

HEADER = """(kicad_pcb
\t(version 20260206)
\t(generator "pcbnew")
\t(generator_version "10.0")
\t(general (thickness 1.6) (legacy_teardrops no))
\t(paper "A4")
\t(layers
\t\t(0 "F.Cu" signal)
\t\t(2 "B.Cu" signal)
\t\t(25 "Edge.Cuts" user)
\t)
\t(setup (pad_to_mask_clearance 0))
"""

n = [3000]


def uid():
    n[0] += 1
    return f"00000000-0000-4000-8000-{n[0]:012d}"


def part(ref, pads):
    lines = ['\t(footprint "ZZ_MEASURED_OPEN"', '\t\t(layer "F.Cu")', f'\t\t(uuid "{uid()}")', '\t\t(at 0 0)',
             f'\t\t(property "Reference" "{ref}" (at 0 -2 0) (layer "F.SilkS") (uuid "{uid()}") '
             f'(effects (font (size 1 1) (thickness 0.15))))', '\t\t(attr smd)']
    for num, x, y, net in pads:
        lines.append(f'\t\t(pad "{num}" smd rect (at {x} {y}) (size 1 1) (layers "F.Cu" "F.Mask") '
                     f'(net "{net}") (uuid "{uid()}"))')
    lines.append('\t)')
    return '\n'.join(lines) + '\n'


def seg(a, b, net):
    return (f'\t(segment (start {a[0]} {a[1]}) (end {b[0]} {b[1]}) (width 0.3) (layer "F.Cu") '
            f'(net "{net}") (uuid "{uid()}"))\n')


def zone(net, x0, y0, x1, y1):
    return (f'\t(zone (net "{net}") (net_name "{net}") (layer "B.Cu") (uuid "{uid()}") (hatch edge 0.5) '
            f'(connect_pads (clearance 0.25)) (min_thickness 0.25) (filled_areas_thickness no) '
            f'(fill (thermal_gap 0.5) (thermal_bridge_width 0.5)) '
            f'(polygon (pts (xy {x0} {y0}) (xy {x1} {y0}) (xy {x1} {y1}) (xy {x0} {y1}))))\n')


def board_text():
    text = HEADER
    text += part("U1", [("1", 10, 10, "OPENX"), ("2", 30, 10, "OPENX"),
                        ("3", 10, 14, "JOINED"), ("4", 30, 14, "JOINED"),
                        ("5", 10, 18, "BARE"), ("6", 30, 18, "BARE"),
                        ("7", 10, 22, "POURED"), ("8", 30, 22, "POURED"),
                        ("9", 10, 26, "LONE")])
    text += seg((10, 10), (27, 10), "OPENX")
    text += seg((10, 14), (30, 14), "JOINED")
    text += zone("POURED", 5, 20, 35, 24)
    for a, b in (((5, 5), (35, 5)), ((35, 5), (35, 30)), ((35, 30), (5, 30)), ((5, 30), (5, 5))):
        text += (f'\t(gr_line (start {a[0]} {a[1]}) (end {b[0]} {b[1]}) (stroke (width 0.1) (type default)) '
                 f'(layer "Edge.Cuts") (uuid "{uid()}"))\n')
    return text + ')\n'


krt = os.getcwd()
for sub in ('', 'py_router'):
    sys.path.insert(0, os.path.join(krt, sub))
from kicad_parser import parse_kicad_pcb  # noqa: E402
from route import measured_open_nets  # noqa: E402  (absent without the patch: ImportError, exit 1)

out = sys.argv[1]
board = os.path.join(out, 'board.kicad_pcb')
with open(board, 'w', encoding='utf-8') as f:
    f.write(board_text())
pcb = parse_kicad_pcb(board)
ids = {nt.name: nid for nid, nt in pcb.nets.items() if nt.name}
everything = {nid for name, nid in ids.items()}
print(json.dumps({
    'all_in_scope': measured_open_nets(pcb, everything),
    'openx_out_of_scope': measured_open_nets(pcb, everything - {ids['OPENX']}),
    'zones': len(pcb.zones or []),
}, sort_keys=True))
