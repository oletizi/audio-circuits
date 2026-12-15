"""Probe route.py's final reconciliation against a net the in-run plane finalize breaks (route-measured-reconcile.patch).

Used by integration/krt/route-measured-reconcile-patch.test.ts. Writes a throwaway board into <out-dir> (ZZ_* parts that
resemble no circuit of this repository) with three nets:
  /GND   two pads and an F.Cu pour; one pad ringed by YNET, so the in-run plane finalize's engine leg runs;
  XNET   two pads, no copper: the main pass routes and connects it;
  YNET   two pads joined by a track already on the board (the ring), and "!"-excluded: hands-off (R33d).
Then it runs route.py's own __main__ in this process (runpy) with `--nets * !YNET`, with ONE change: the plane finalize
(repair_planes.repair_planes, looked up by route.py at call time) is wrapped so that, after the real finalize has run,
it SHORTENS the longest track of XNET and of YNET by 2 mm on the live board and in the written file. That is the
state run-r2 shipped Net-(C79-Pad1) in: a net the main pass connected, broken by the finalize, with copper left on the
board and in no failure bucket. Pulling the break out of a real congested board is not practical on a throwaway one,
so the finalize's effect is reproduced and the rest of the run - the reconcile gate, its enrolment, the reconcile
sub-run, the summary - is the engine's own.

Writes one JSON object to <out-dir>/result.json: whether the log enrols XNET / YNET in the measured-open backstop, the final reconciliation's
net list, and whether check_connected finds XNET and YNET connected on the output. Without the patch, XNET is not in
the reconciliation and ships open.

Two modes, argv[2]: 'x' breaks XNET alone (the C79 case: without the patch XNET ships open, in no reconciliation); 'xy'
also breaks the hands-off YNET, which must never be enrolled (R33d) - the run's improvement gate then counts YNET lost.

Usage (cwd = the engine checkout): .venv/bin/python -B -I <this file> <out-dir> <x|xy>
"""
import contextlib
import io
import json
import os
import re
import runpy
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

n = [4000]


def uid():
    n[0] += 1
    return f"00000000-0000-4000-8000-{n[0]:012d}"


def part(ref, pads):
    lines = ['\t(footprint "ZZ_RECONCILE_PART"', '\t\t(layer "F.Cu")', f'\t\t(uuid "{uid()}")', '\t\t(at 0 0)',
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


def board_text():
    # G1.1 sits inside a tight ring of YNET's track, so no 0.8 mm via fits and the pad reaches the pour only if YNET
    # is ripped; YNET is "!"-excluded, so the finalize's pad repair runs and leaves it untapped (the hands-off probe's
    # geometry). That keeps /GND incomplete, so the finalize's engine leg - the call this probe wraps - runs.
    cx, cy, r = 20.0, 16.0, 0.7
    text = HEADER
    text += part("G1", [("1", cx, cy, "/GND"), ("2", cx, cy + 5, "/GND")])
    text += part("X1", [("1", 8, 9, "XNET"), ("2", 32, 9, "XNET")])
    text += part("Y1", [("1", 8, cy, "YNET"), ("2", 32, cy, "YNET")])
    ring = [(cx - r, cy), (cx - r, cy - r), (cx + r, cy - r), (cx + r, cy + r), (cx - r, cy + r), (cx - r, cy)]
    text += seg((8, cy), ring[0], "YNET")
    for a, b in zip(ring, ring[1:]):
        text += seg(a, b, "YNET")
    text += seg((cx + r, cy), (32, cy), "YNET")
    for a, b in (((4, 4), (36, 4)), ((36, 4), (36, 24)), ((36, 24), (4, 24)), ((4, 24), (4, 4))):
        text += (f'\t(gr_line (start {a[0]} {a[1]}) (end {b[0]} {b[1]}) (stroke (width 0.1) (type default)) '
                 f'(layer "Edge.Cuts") (uuid "{uid()}"))\n')
    return text + ')\n'


krt = os.getcwd()
for sub in ('', 'py_placer', 'py_router', 'py_tools'):
    sys.path.insert(0, os.path.join(krt, sub))
import repair_planes  # noqa: E402
from kicad_parser import parse_kicad_pcb  # noqa: E402
from check_connected import check_net_connectivity  # noqa: E402

# Which nets the wrapped finalize breaks: argv[2], 'x' (XNET only) or 'xy' (XNET and the hands-off YNET).
BROKEN = {'x': ('XNET',), 'xy': ('XNET', 'YNET')}[sys.argv[2]]
NUM = r'(-?[0-9.]+)'


def segment_blocks(text):
    """(start, end) offsets of every top-level (segment ...) form, one-line or multi-line, by balanced parentheses."""
    for m in re.finditer(r'\(segment[\s(]', text):
        depth = 0
        for i in range(m.start(), len(text)):
            if text[i] == '(':
                depth += 1
            elif text[i] == ')':
                depth -= 1
                if depth == 0:
                    yield m.start(), i + 1
                    break


def shorten_in_file(path, seg, new_end):
    """Rewrite the one segment form of `seg` (matched by both end points) with its end moved to `new_end`."""
    text = open(path, encoding='utf-8').read()
    hits = []
    for a, b in segment_blocks(text):
        block = text[a:b]
        s = re.search(r'\(start ' + NUM + ' ' + NUM + r'\)', block)
        e = re.search(r'\(end ' + NUM + ' ' + NUM + r'\)', block)
        if not s or not e:
            continue
        pts = (float(s.group(1)), float(s.group(2)), float(e.group(1)), float(e.group(2)))
        if all(abs(x - y) < 1e-4 for x, y in zip(pts, (seg.start_x, seg.start_y, seg.end_x, seg.end_y))):
            hits.append((a, b, e))
    if len(hits) != 1:
        raise SystemExit(f'reconcile-probe: found {len(hits)} file forms for the segment to shorten, not 1')
    a, b, e = hits[0]
    block = text[a:b]
    new_block = block[:e.start()] + f'(end {new_end[0]:.6f} {new_end[1]:.6f})' + block[e.end():]
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text[:a] + new_block + text[b:])


original = repair_planes.repair_planes
breaks = []


def breaking_finalize(*args, **kwargs):
    result = original(*args, **kwargs)
    pcb = kwargs.get('pcb_data')
    path = args[1] if len(args) > 1 else None
    if pcb is None or not path:
        raise SystemExit('reconcile-probe: the finalize was not called with a live board and an output file')
    for name in BROKEN:
        nid = next(i for i, nt in pcb.nets.items() if nt.name == name)
        segs = [s for s in pcb.segments if s.net_id == nid]
        if not segs:
            raise SystemExit(f'reconcile-probe: {name} has no copper when the finalize returns')
        seg = max(segs, key=lambda s: (s.end_x - s.start_x) ** 2 + (s.end_y - s.start_y) ** 2)
        length = ((seg.end_x - seg.start_x) ** 2 + (seg.end_y - seg.start_y) ** 2) ** 0.5
        k = max(0.0, (length - 2.0) / length)
        new_end = (seg.start_x + (seg.end_x - seg.start_x) * k, seg.start_y + (seg.end_y - seg.start_y) * k)
        shorten_in_file(path, seg, new_end)
        seg.end_x, seg.end_y = new_end
        seg.end_x_str, seg.end_y_str = f'{new_end[0]:.6f}', f'{new_end[1]:.6f}'
        breaks.append(name)
    return result


repair_planes.repair_planes = breaking_finalize

out = sys.argv[1]
board = os.path.join(out, 'board.kicad_pcb')
with open(board, 'w', encoding='utf-8') as f:
    f.write(board_text())
floor = os.path.join(out, 'floor.txt')
with open(floor, 'w', encoding='utf-8') as f:
    f.write(FLOOR)
import subprocess  # noqa: E402
poured = os.path.join(out, 'poured.kicad_pcb')
pour = subprocess.run([sys.executable, '-B', os.path.join('py_router', 'route_planes.py'), board, poured,
                       '--nets', '/GND', '--plane-layers', 'F.Cu', '--no-fix-drc-settings'],
                      capture_output=True, text=True)
routed = os.path.join(out, 'routed.kicad_pcb')
sys.argv = ['route.py', poured, '--output', routed, '--nets', '*', '!YNET', '--fab-overrides', floor,
            '--no-fix-drc-settings']
buf = io.StringIO()
exit_code = 0
with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
    try:
        runpy.run_path(os.path.join('py_router', 'route.py'), run_name='__main__')
    except SystemExit as e:
        exit_code = e.code if isinstance(e.code, int) else (0 if e.code is None else 1)
log = buf.getvalue()
with open(os.path.join(out, 'route.log'), 'w', encoding='utf-8') as f:
    f.write(log)


def connected(path, name):
    pcb = parse_kicad_pcb(path)
    nid = next(i for i, nt in pcb.nets.items() if nt.name == name)
    r = check_net_connectivity(nid, [s for s in pcb.segments if s.net_id == nid],
                               [v for v in pcb.vias if v.net_id == nid], pcb.pads_by_net.get(nid, []), [])
    return bool(r.get('connected'))


backstop = [l.strip() for l in log.splitlines() if 'Measured-open backstop' in l]
mins = [l for l in log.splitlines() if l.startswith('JSON_SUMMARY_MIN: ')]
summary_open = (json.loads(mins[-1][len('JSON_SUMMARY_MIN: '):]).get('pad_pairs_open') or {}).get('nets') if mins else None
recon = [l.strip() for l in log.splitlines() if l.startswith('Final reconciliation: retrying')]
# Written to <out-dir>/result.json, not stdout: route.py's own atexit hook prints an EXIT line after this script ends.
result = json.dumps({
    'pour_exit': pour.returncode,
    'route_exit': exit_code,
    'gate_lines': [l.strip() for l in log.splitlines() if l.startswith('JSON_IMPROVEMENT_GATE')],
    'breaks': breaks,
    'backstop_lines': backstop,
    'reconcile_lines': recon,
    'summary_open': summary_open,
    'xnet_connected': connected(routed, 'XNET') if os.path.exists(routed) else None,
    'ynet_connected': connected(routed, 'YNET') if os.path.exists(routed) else None,
}, sort_keys=True)
with open(os.path.join(out, 'result.json'), 'w', encoding='utf-8') as f:
    f.write(result)
