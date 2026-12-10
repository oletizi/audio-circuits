"""Run the pinned placer's own CLI on one tests/krt/placer_fixture.py case and
report what the grade says about the result.

Used by tests/krt/placer-patches.test.ts. It runs `py_placer/place_seed.py`
exactly as a layout run does (`--intent`, `--clearance 2.0`, `--seed`,
`--force`), then grades the written board with the engine's own
`floorplan.grade` at the same clearance, and prints one JSON object:
the exit status, every grade violation by rule (ref and message), each part's
final pose and courtyard, and the seed's notes.

It also prints `tethers`: for every cap the grade tethers on the written
board, the grade's own distance (`groups.decap_tethers`) beside the seeder's
(`decap_seat.graded_distance`), so a test can hold the two equal.

With a fourth argument `reseat` it then exercises place_seed's post-polish
re-seat directly (the polish cannot be made to walk a part on demand): it
moves the parts the case names (RESEAT_MOVES) on the written board, builds the
seat state place_seed builds, arms the exclusive zones, calls the same two
functions place_seed calls, and prints `reseat` with the moves made and each
moved part's distance / exclusive overlap after.

Usage (cwd = an engine checkout, e.g. .tools/krt):
    .venv/bin/python -B -I <this file> <case> <out-dir> <seed> [reseat]
Writes only into <out-dir>.
"""
import contextlib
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
reseat_mode = len(sys.argv) > 4 and sys.argv[4] == 'reseat'
# Moves for the reseat mode: (ref, dx, dy) applied to the written board.
RESEAT_MOVES = {'decaps': [('C2', 14.0, 0.0)],
                'exclusive': [('F1', None, None)]}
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
    out['stderr'] = run.stderr[-4000:] or out.get('stderr', '')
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

from placement import groups, decap_seat  # noqa: E402
out['tethers'] = []
radius = float((intent.decaps or {}).get('search_radius_mm',
                                         groups.DECAP_RADIUS_MM))
for ic, caps in sorted(groups.decap_tethers(pcb, radius=radius).items()):
    for cap, dist in caps:
        out['tethers'].append({
            'cap': cap, 'chip': ic, 'grade_mm': dist,
            'seat_mm': decap_seat.graded_distance(st, pcb, cap, ic)})

if reseat_mode:
    from placement import seeder, legality  # noqa: E402
    from placement.writer import write_placed_output  # noqa: E402
    moves = []
    for ref, dx, dy in RESEAT_MOVES[case]:
        p0 = st.parts[ref]
        if dx is None:
            # Into the first exclusive zone's centre.
            z = next(z for z in intent.blocks if z.exclusive)
            nx, ny = (z.rect[0] + z.rect[2]) / 2.0, z.rect[1] + 3.0
        else:
            nx, ny = p0.x + dx, p0.y + dy
        moves.append({'reference': ref, 'new_x': nx, 'new_y': ny,
                      'new_rotation': p0.rot})
    walked = os.path.join(out_dir, 'walked.kicad_pcb')
    with contextlib.redirect_stdout(sys.stderr):   # the writer prints
        write_placed_output(seeded, walked, moves)
    pcb2 = parse_kicad_pcb(walked)
    st2 = pose_score.make_state(pcb2, walked, clearance=2.0,
                                board_edge_clearance=0.5, grid_step=0.1)
    blocks2, _p = floorplan.resolve_blocks(intent, pcb2, ())
    zone_of = {}
    for z in intent.blocks:
        if z.rect is None:
            continue
        for r in blocks2.get(z.name, ()):
            zone_of.setdefault(r, z)
    seeder.arm_exclusive_zones(st2, intent, blocks2)
    seeded_pose = {r: {'new_x': p['x'], 'new_y': p['y']}
                   for r, p in out['parts'].items()}
    moved = [m['reference'] for m in moves]
    # The seed's plan is not in JSON_SUMMARY; for the moved caps it is rebuilt
    # by the seeder's own planner, against the walked board.
    plan_, _notes, _untethered = decap_seat.plan(
        st2, pcb2, {r for r in moved if r.startswith('C')},
        {r: z.name for r, z in zone_of.items()})

    def measure(r):
        m = {'exclusive_mm2': round(sum(
            legality.rect_overlap_area(st2.parts[r].rect(), zr)
            for _n, zr in getattr(st2, 'seat_exclusive', {}).get(r, ())), 4)}
        if r in plan_:
            m['decap_mm'] = round(decap_seat.graded_distance(
                st2, pcb2, r, plan_[r]['chip']), 4)
        return m
    before = {r: measure(r) for r in moved}
    fixes = seeder.reseat_zone_violators(
        st2, [], [r for r in moved if r not in plan_], seeded_pose,
        zone_of, intent)
    d_fixes, d_notes, d_misses = decap_seat.reseat_walked(
        st2, pcb2, plan_, [r for r in moved if r in plan_], zone_of, intent)
    after = {r: measure(r) for r in moved}
    out['reseat'] = {'moved': [f['reference'] for f in fixes + d_fixes],
                     'notes': d_notes, 'misses': d_misses,
                     'before': before, 'after': after}
print(json.dumps(out, sort_keys=True))
