"""Probe the pinned placer's board-edge margin on a throwaway board.

Used by tests/krt/edge-margin-patch.test.ts: it is the engine's OWN edge gate
(QuenchState.edge_gate, the state the seeder, its polish and the in-seeder
grade build through pose_score.make_state) and its own edge-seat predicate
(seeder.edge_seat_ok), measured with the courtyard of TP1 set back 0.3, 0.5,
1.0, 1.5 and 2.0 mm from the west edge of the outline. It also runs the
seeder's own edge-seat walk (_edge_pose then _edge_correct) for a declared
overhang band of {0, 0}, and reports where that seat leaves the courtyard.

Usage (cwd = the engine checkout, .tools/krt):
    .venv/bin/python -I <this file> <board.kicad_pcb>
Prints one JSON object on stdout. Writes nothing.
"""
import json
import os
import sys

krt = os.getcwd()
for sub in ('', 'py_placer', 'py_router', 'py_tools'):
    sys.path.insert(0, os.path.join(krt, sub))

from kicad_parser import parse_kicad_pcb  # noqa: E402
import pose_score  # noqa: E402
from placement import seeder  # noqa: E402

board = sys.argv[1]
pcb = parse_kicad_pcb(board)
out = {}
for clearance in (2.0, 0.25):
    st = pose_score.make_state(pcb, board, clearance=clearance,
                               board_edge_clearance=0.5, grid_step=0.1)
    gate = st.edge_gate
    part = st.parts['TP1']
    lx0 = part.rect(0.0, 0.0, part.rot)[0]
    west = st.board[0]
    poses = []
    for setback in (0.3, 0.5, 1.0, 1.5, 2.0):
        x = west + setback - lx0
        r = part.rect(x, part.y, part.rot)
        poses.append({
            'setback_mm': setback,
            'courtyard_to_edge_mm': round(r[0] - west, 6),
            'outside_amount_mm': round(gate.rect_outside_amount(r), 6),
            'seat_ok': bool(seeder.edge_seat_ok(st, part, x, part.y,
                                                'west', 0.0, 0.0)),
        })
    # Part-to-part: TP2 set beside TP1 (both well inside the board) with a
    # courtyard gap of 1.0 and then 2.1 mm, judged by the state's own
    # candidate test. The patch must leave this exactly as it was.
    other = st.parts['TP2']
    r1 = part.rect(part.x, part.y, part.rot)
    o0 = other.rect(0.0, 0.0, other.rot)[0]
    gaps = []
    for gap in (1.0, 2.1):
        ox = r1[2] + gap - o0
        gaps.append({'gap_mm': gap,
                     'valid': bool(st.candidate_valid('TP2', ox, part.y,
                                                      other.rot))})
    sx, sy = seeder._edge_pose(part, st.board, 'west', 0.5, 0.0)
    sx, sy, converged = seeder._edge_correct(st, 'TP1', 'west', sx, sy, 0.0)
    seat = part.rect(round(sx, 3), sy, part.rot)
    out[f'clearance_{clearance}'] = {
        'gate_margin_mm': gate.margin,
        'usable_west_inset_mm': round(st.usable[0] - west, 6),
        'poses': poses,
        'part_gaps': gaps,
        'seat': {'converged': bool(converged),
                 'courtyard_to_edge_mm': round(seat[0] - west, 6)},
    }
print(json.dumps(out, sort_keys=True))
