"""Probe the router's via->pad graze bridge (pcb_modification.close_soft_joints) under a fab floor
(via-pad-bridge-floor.patch).

Used by integration/krt/route-hands-off-patch.test.ts. For each case it writes a throwaway board (ZZ_* parts) with one SMD
pad of net NBRIDGE and a same-net 0.8 mm via whose barrel just grazes the pad, installs the fab tier the way route.py's
--fab-overrides does (set_default_fab_tier with a track floor of 0.25 mm), and calls the engine's own close_soft_joints
with the minimal config the plane flow passes (a clearance and no track_width). Prints one JSON object: per case, the
widths of the NBRIDGE segments it laid and the lines it printed.

Usage (cwd = the engine checkout): .venv/bin/python -B -I <this file> <out-dir>
"""
import contextlib
import io
import json
import os
import sys
from types import SimpleNamespace

krt = os.getcwd()
for sub in ('', 'py_placer', 'py_router', 'py_tools'):
    sys.path.insert(0, os.path.join(krt, sub))

from kicad_parser import parse_kicad_pcb  # noqa: E402
from fab_tiers import set_default_fab_tier  # noqa: E402
from pcb_modification import close_soft_joints  # noqa: E402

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


def board(pad_w):
    edge_x = 10.0 + pad_w / 2.0
    via_x = edge_x + 0.4 + 0.02          # barrel edge 0.02 mm off the pad edge: the graze class
    text = HEADER
    text += ('\t(footprint "ZZ_BRIDGE_PAD" (layer "F.Cu") (uuid "00000000-0000-4000-8000-000000003001") (at 10 10)\n'
             '\t\t(property "Reference" "P1" (at 0 -2 0) (layer "F.SilkS") (uuid "00000000-0000-4000-8000-000000003002"))\n'
             f'\t\t(pad "1" smd rect (at 0 0) (size {pad_w} {pad_w}) (layers "F.Cu" "F.Mask") (net "NBRIDGE") '
             '(uuid "00000000-0000-4000-8000-000000003003"))\n\t)\n')
    text += (f'\t(via (at {via_x} 10) (size 0.8) (drill 0.4) (layers "F.Cu" "B.Cu") (net "NBRIDGE") '
             '(uuid "00000000-0000-4000-8000-000000003004"))\n')
    for a, b in (((5, 5), (20, 5)), ((20, 5), (20, 15)), ((20, 15), (5, 15)), ((5, 15), (5, 5))):
        text += (f'\t(gr_line (start {a[0]} {a[1]}) (end {b[0]} {b[1]}) (stroke (width 0.1) (type default)) '
                 '(layer "Edge.Cuts") (uuid "00000000-0000-4000-8000-0000000030%02d"))\n' % (a[0] + b[1]))
    return text + ')\n'


set_default_fab_tier('standard', {'track_width': 0.25, 'clearance': 0.25, 'via_diameter': 0.8, 'via_drill': 0.4})
out = {}
for name, pad_w in (('wide_pad', 1.0), ('narrow_pad', 0.2)):
    path = os.path.join(sys.argv[1], f'{name}.kicad_pcb')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(board(pad_w))
    pcb = parse_kicad_pcb(path)
    before = len(pcb.segments)
    printed = io.StringIO()
    with contextlib.redirect_stdout(printed):
        close_soft_joints([], pcb, None, SimpleNamespace(clearance=0.25))
    nid = next(i for i, nt in pcb.nets.items() if nt.name == 'NBRIDGE')
    out[name] = {'bridges': [round(s.width, 4) for s in pcb.segments[before:] if s.net_id == nid],
                 'printed': [l.strip() for l in printed.getvalue().splitlines() if l.strip()]}
print(json.dumps(out, sort_keys=True))
