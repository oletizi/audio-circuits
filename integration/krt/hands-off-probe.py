"""Probe the router's in-run plane finalize against a "!"-excluded net (route-hands-off.patch) and the via->pad graze
bridge's width (via-pad-bridge-floor.patch).

Used by integration/krt/route-hands-off-patch.test.ts. Writes a throwaway board into <out-dir> (ZZ_* parts that resemble no
circuit of this repository): a ground pad G1.1 on F.Cu ringed tightly by an already-routed track of net XRING, so no
0.8 mm via fits inside the ring and the pad can only reach the F.Cu ground pour if XRING's copper is ripped. It pours
/GND on F.Cu with the engine's own route_planes.py, then runs route.py exactly as a layout run's second pass does:
`--nets * !XRING --fab-overrides <floor> --no-fix-drc-settings`, with a floor of track 0.25 / via 0.8 / 0.4. Prints
one JSON object: the exit status, XRING's segment count before and after, whether the log shows XRING ripped, the
HANDS-OFF report line, and the narrowest track on the output.

Usage (cwd = the engine checkout): .venv/bin/python -B -I <this file> <out-dir>
"""
import json
import os
import re
import subprocess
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
\t\t(5 "F.SilkS" user "F.Silkscreen")
\t\t(1 "F.Mask" user)
\t\t(3 "B.Mask" user)
\t\t(25 "Edge.Cuts" user)
\t\t(31 "F.CrtYd" user "F.Courtyard")
\t\t(35 "F.Fab" user)
\t)
\t(setup (pad_to_mask_clearance 0))
"""

FLOOR = """clearance = 0.25
track_width = 0.25
via_diameter = 0.8
via_drill = 0.4
hole_to_hole = 0.5
pad_hole_to_hole = 0.5
board_edge = 0.5
"""

n = [2000]


def uid():
    n[0] += 1
    return f"00000000-0000-4000-8000-{n[0]:012d}"


def part(ref, at, pads):
    lines = ['\t(footprint "ZZ_HANDS_OFF_PART"', '\t\t(layer "F.Cu")', f'\t\t(uuid "{uid()}")',
             f'\t\t(at {at[0]} {at[1]})',
             f'\t\t(property "Reference" "{ref}" (at 0 -2 0) (layer "F.SilkS") (uuid "{uid()}") '
             f'(effects (font (size 1 1) (thickness 0.15))))',
             '\t\t(attr smd)']
    for num, x, y, w, h, net in pads:
        lines.append(f'\t\t(pad "{num}" smd rect (at {x} {y}) (size {w} {h}) (layers "F.Cu" "F.Mask") '
                     f'(net "{net}") (uuid "{uid()}"))')
    lines.append('\t)')
    return '\n'.join(lines) + '\n'


def seg(a, b, net):
    return (f'\t(segment (start {a[0]} {a[1]}) (end {b[0]} {b[1]}) (width 0.3) (layer "F.Cu") '
            f'(net "{net}") (uuid "{uid()}"))\n')


def board_text():
    cx, cy, r = 20.0, 15.0, 0.7
    text = HEADER
    # G1.1 inside the ring; G1.2 outside it, so /GND has two pads.
    text += part("G1", (cx, cy), [("1", 0, 0, 0.5, 0.5, "/GND"), ("2", 0, 6, 1.0, 1.0, "/GND")])
    text += part("X1", (cx, cy), [("1", -8, 0, 1.0, 1.0, "XRING"), ("2", 8, 0, 1.0, 1.0, "XRING")])
    ring = [(cx - r, cy), (cx - r, cy - r), (cx + r, cy - r), (cx + r, cy + r), (cx - r, cy + r), (cx - r, cy)]
    text += seg((cx - 8, cy), ring[0], "XRING")
    for a, b in zip(ring, ring[1:]):
        text += seg(a, b, "XRING")
    text += seg((cx + r, cy), (cx + 8, cy), "XRING")
    for a, b in (((5, 5), (35, 5)), ((35, 5), (35, 25)), ((35, 25), (5, 25)), ((5, 25), (5, 5))):
        text += (f'\t(gr_line (start {a[0]} {a[1]}) (end {b[0]} {b[1]}) (stroke (width 0.1) (type default)) '
                 f'(layer "Edge.Cuts") (uuid "{uid()}"))\n')
    return text + ')\n'


krt = os.getcwd()
for sub in ('', 'py_placer', 'py_router', 'py_tools'):
    sys.path.insert(0, os.path.join(krt, sub))
from kicad_parser import parse_kicad_pcb  # noqa: E402


def segs_of(path, net):
    pcb = parse_kicad_pcb(path)
    ids = {nid for nid, nt in pcb.nets.items() if nt.name == net}
    return sum(1 for sg in pcb.segments if sg.net_id in ids)


def widths(path):
    return [sg.width for sg in parse_kicad_pcb(path).segments]


out = sys.argv[1]
board = os.path.join(out, 'board.kicad_pcb')
with open(board, 'w', encoding='utf-8') as f:
    f.write(board_text())
floor = os.path.join(out, 'floor.txt')
with open(floor, 'w', encoding='utf-8') as f:
    f.write(FLOOR)
poured = os.path.join(out, 'poured.kicad_pcb')
pour = subprocess.run([sys.executable, '-B', os.path.join('py_router', 'route_planes.py'), board, poured,
                       '--nets', '/GND', '--plane-layers', 'F.Cu', '--no-fix-drc-settings'],
                      capture_output=True, text=True)
routed = os.path.join(out, 'routed.kicad_pcb')
route = subprocess.run([sys.executable, '-B', os.path.join('py_router', 'route.py'), poured, '--output', routed,
                        '--nets', '*', '!XRING', '--fab-overrides', floor, '--no-fix-drc-settings'],
                       capture_output=True, text=True)
log = route.stdout + route.stderr
result = {
    'pour_exit': pour.returncode,
    'route_exit': route.returncode,
    'xring_before': segs_of(poured, 'XRING') if os.path.exists(poured) else None,
    'xring_after': segs_of(routed, 'XRING') if os.path.exists(routed) else None,
    'xring_ripped': bool(re.search(r"blocked by XRING - ripping|PRE-EXISTING rip: 'XRING'|Ripping up XRING", log)),
    'hands_off_lines': [l.strip() for l in log.splitlines() if 'HANDS-OFF' in l],
    'narrowest_track': min(widths(routed)) if os.path.exists(routed) and widths(routed) else None,
    'log_tail': log[-1500:] if route.returncode != 0 or not os.path.exists(routed) else '',
}
print(json.dumps(result, sort_keys=True))
