"""Run the pinned placer's own CLI on one tests/krt/placer_fixture.py case and
report what the grade says about the result.

Used by tests/krt/placer-patches.test.ts. It runs `py_placer/place_seed.py`
exactly as a layout run does (`--intent`, `--clearance 2.0`, `--seed`,
`--force`), then grades the written board with the engine's own
`floorplan.grade` at the same clearance, and prints one JSON object:
the exit status, every grade violation by rule (ref and message), each part's
final pose and courtyard, and the seed's notes.

Usage (cwd = an engine checkout, e.g. .tools/krt):
    .venv/bin/python -B -I <this file> <case> <out-dir> <seed>
Writes only into <out-dir>.
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
krt = os.getcwd()
for sub in ('', 'py_placer', 'py_router', 'py_tools'):
    sys.path.insert(0, os.path.join(krt, sub))

import placer_fixture  # noqa: E402

case, out_dir, seed = sys.argv[1], sys.argv[2], sys.argv[3]
board, intent_path = placer_fixture.write(case, out_dir)
seeded = os.path.join(out_dir, 'seeded.kicad_pcb')
run = subprocess.run(
    [sys.executable, '-B', os.path.join('py_placer', 'place_seed.py'), board,
     seeded, '--intent', intent_path, '--clearance', '2.0', '--seed', seed,
     '--force'],
    cwd=krt, capture_output=True, text=True)

from kicad_parser import parse_kicad_pcb  # noqa: E402
from placement import floorplan  # noqa: E402
import pose_score  # noqa: E402

out = {'exit': run.returncode,
       'notes': [l.strip()[len('NOTE: '):] for l in run.stdout.splitlines()
                 if l.strip().startswith('NOTE: ')],
       'summary': None, 'violations': [], 'parts': {}}
for line in run.stdout.splitlines():
    if line.startswith('JSON_SUMMARY: '):
        out['summary'] = json.loads(line[len('JSON_SUMMARY: '):])
if not os.path.exists(seeded):
    out['stderr'] = run.stderr[-4000:]
    print(json.dumps(out, sort_keys=True))
    sys.exit(0)
intent = floorplan.load_intent(intent_path)
pcb = parse_kicad_pcb(seeded)
graded = floorplan.grade(intent, pcb, seeded, clearance=2.0,
                         board_edge_clearance=0.5)
for v in graded.errors + graded.warnings:
    out['violations'].append({'rule': v.rule, 'ref': v.ref or '',
                              'message': v.message})
st = pose_score.make_state(pcb, seeded, clearance=2.0,
                           board_edge_clearance=0.5, grid_step=0.1)
for ref, part in sorted(st.parts.items()):
    out['parts'][ref] = {'x': round(part.x, 3), 'y': round(part.y, 3),
                         'rot': part.rot,
                         'rect': [round(v, 3) for v in part.rect()]}
print(json.dumps(out, sort_keys=True))
