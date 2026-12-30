"""Measure how much room an approved board's layout leaves around a chosen part's REAL body.

Why this exists: three capacitors chosen for the h7 Seed stack audio-in board have datasheet bodies longer than
their footprint's D (C_Disc_D5.0mm_W2.5mm_P2.50mm), so tools/bom/fit.ts refuses them unless the board's bom.json
carries an `allowances` entry (tools/bom/board-bom.ts) whose `why` states the measured clearance and the layout
file it was measured on. This script is that measurement, committed so the figure can be re-run.

What it measures, per designator:
  - the part's real body, as a rectangle of the datasheet's length (along the lead axis) by thickness (across it),
    centred between the footprint's two pads and oriented along the pad-to-pad axis - that is, with the footprint;
  - its smallest gap to every OTHER footprint's courtyard, read with KiCad's own pcbnew (the courtyard DRC sees,
    on the footprint's side, after pose and flip; the same call tools/pcb/footprint-courtyards.py makes);
  - an overlap (body inside or crossing a neighbour's courtyard) is reported as OVERLAP, gap 0, and the script
    exits 1: such a part gets no allowance;
  - its gap to the other measured parts' real bodies: two widened bodies can meet while each clears the other's
    courtyard, so a zero gap there (touching or overlapping) is TOUCH/OVERLAP and also exits 1;
  - for information, the gap to the board outline (Edge.Cuts).

The bodies are rectangles, not discs: KEMET C1049 and Digi-Key give a length and a thickness, and a rectangle of
those is what sits on the board. The body's own footprint courtyard is not a neighbour and is not measured.

Result when committed (2026-12-25): C11/C16 (C320) and C12/C17 (C326) clear, and their allowances in
boards/h7-seed-stack-audio-in/bom.json quote these figures. C10/C15 (TDK FG16, 5.50 x 3.50 mm) each clear the
other's courtyard by 0.255 mm but their real bodies meet (the pads are 3.5 mm apart across the body's 3.5 mm
thickness), so the script exits 1 and that line was given no allowance and left unchosen.

Usage (KiCad's Python, the interpreter lib/kicad/install.ts defaultKicadPython() names):
  python3 measure-body-clearance.py [board.kicad_pcb]
The default board is the approved audio-in layout.
"""
import json
import math
import sys

import pcbnew

DEFAULT_BOARD = "drafted/h7-seed-stack/h7-seed-stack-audio-in/runs/8/final/h7-seed-stack-audio-in.kicad_pcb"

# designator -> (catalog id, body length along the lead axis mm, body thickness across mm, source of the figures)
C320 = ("ceramic-110pf-25v-c0g-radial-2.54mm-c320", 5.08, 3.18,
        "KEMET C1049 dimensions table, style C320: L 5.08 max, T 3.18")
C326 = ("ceramic-160pf-250v-c0g-radial-2.54mm-c326", 5.08, 3.18,
        "KEMET C1049 dimensions table, style C326: L 5.08 max, T 3.18")
FG16 = ("ceramic-47nf-50v-c0g-radial-2.5mm-tdk-fg16", 5.50, 3.50,
        "Digi-Key parameter 'Size / Dimension 5.50mm x 3.50mm' (TDK datasheet not reachable)")
TARGETS = {"C11": C320, "C16": C320, "C12": C326, "C17": C326, "C10": FG16, "C15": FG16}


def body_rect(fp, length, thickness):
    pads = sorted(fp.Pads(), key=lambda p: p.GetNumber())
    if len(pads) != 2:
        raise SystemExit(f"{fp.GetReference()}: expected two pads, found {len(pads)}")
    a = pads[0].GetPosition()
    b = pads[1].GetPosition()
    ax, ay = pcbnew.ToMM(a.x), pcbnew.ToMM(a.y)
    bx, by = pcbnew.ToMM(b.x), pcbnew.ToMM(b.y)
    cx, cy = (ax + bx) / 2, (ay + by) / 2
    span = math.hypot(bx - ax, by - ay)
    ux, uy = (bx - ax) / span, (by - ay) / span
    vx, vy = -uy, ux
    hl, ht = length / 2, thickness / 2
    return [(cx + sx * hl * ux + sy * ht * vx, cy + sx * hl * uy + sy * ht * vy)
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def segments(ring):
    return [(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]


def point_seg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    length2 = dx * dx + dy * dy
    t = 0.0 if length2 == 0 else max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length2))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)


def cross(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def seg_intersect(a, b, c, d):
    d1, d2, d3, d4 = cross(c, d, a), cross(c, d, b), cross(a, b, c), cross(a, b, d)
    return ((d1 > 0) != (d2 > 0)) and ((d3 > 0) != (d4 > 0))


def inside(p, ring):
    hit = False
    for a, b in segments(ring):
        if (a[1] > p[1]) != (b[1] > p[1]):
            x = a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1])
            if x > p[0]:
                hit = not hit
    return hit


def gap(ring_a, ring_b):
    """0 when the two closed outlines overlap (cross, or one inside the other), else the least distance."""
    for s in segments(ring_a):
        for t in segments(ring_b):
            if seg_intersect(s[0], s[1], t[0], t[1]):
                return 0.0
    if inside(ring_a[0], ring_b) or inside(ring_b[0], ring_a):
        return 0.0
    best = math.inf
    for s in segments(ring_a):
        for t in segments(ring_b):
            best = min(best, point_seg(s[0], t[0], t[1]), point_seg(s[1], t[0], t[1]),
                       point_seg(t[0], s[0], s[1]), point_seg(t[1], s[0], s[1]))
    return best


def poly_rings(poly):
    rings = []
    for i in range(poly.OutlineCount()):
        chain = poly.Outline(i)
        rings.append([(pcbnew.ToMM(chain.CPoint(k).x), pcbnew.ToMM(chain.CPoint(k).y)) for k in range(chain.PointCount())])
    return rings


def main():
    board_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_BOARD
    board = pcbnew.LoadBoard(board_path)
    footprints = {fp.GetReference(): fp for fp in board.GetFootprints()}
    courtyards = {}
    for ref, fp in footprints.items():
        layer = pcbnew.B_CrtYd if fp.IsFlipped() else pcbnew.F_CrtYd
        courtyards[ref] = poly_rings(fp.GetCourtyard(layer))
    outline = pcbnew.SHAPE_POLY_SET()
    # aInferOutlineIfNecessary False: an outline KiCad would have to guess is refused, not measured against.
    if not board.GetBoardPolygonOutlines(outline, False):
        raise SystemExit(f"{board_path}: KiCad could not build the board outline from Edge.Cuts")
    edge_rings = poly_rings(outline)

    bodies = {}
    for ref, (_part, length, thickness, _src) in TARGETS.items():
        if ref not in footprints:
            raise SystemExit(f"{board_path}: no footprint {ref}")
        bodies[ref] = body_rect(footprints[ref], length, thickness)

    report = {"board": board_path, "parts": {}}
    overlap = False
    for ref, body in bodies.items():
        part, length, thickness, src = TARGETS[ref]
        gaps = []
        for other, rings in courtyards.items():
            if other == ref:
                continue
            if not rings:
                raise SystemExit(f"{board_path}: {other} has no courtyard on its side, so its clearance cannot be measured")
            gaps.append((min(gap(body, ring) for ring in rings), other))
        gaps.sort()
        edge = min(min(point_seg(p, a, b) for a, b in segments(ring)) for ring in edge_rings for p in body)
        body_gaps = sorted((gap(body, bodies[o]), o) for o in bodies if o != ref)
        # Two measured parts both widen past their own courtyards, so the courtyard gap alone cannot see them
        # meet: a zero gap between two real bodies is refused the same way as a courtyard overlap.
        if gaps[0][0] == 0.0 or body_gaps[0][0] == 0.0:
            overlap = True
        report["parts"][ref] = {
            "part": part, "bodyMm": [length, thickness], "source": src,
            "nearestCourtyards": [{"ref": o, "gapMm": round(g, 3)} for g, o in gaps[:3]],
            "edgeGapMm": round(edge, 3),
            "nearestMeasuredBody": {"ref": body_gaps[0][1], "gapMm": round(body_gaps[0][0], 3)},
        }
        status = "OVERLAP" if gaps[0][0] == 0.0 else "clear"
        body_status = "TOUCH/OVERLAP" if body_gaps[0][0] == 0.0 else "clear"
        print(f"{ref} {part} body {length} x {thickness} mm: nearest courtyard {gaps[0][1]} "
              f"{gaps[0][0]:.3f} mm ({status}); next {gaps[1][1]} {gaps[1][0]:.3f}, {gaps[2][1]} {gaps[2][0]:.3f}; "
              f"board edge {edge:.3f}; nearest measured body {body_gaps[0][1]} {body_gaps[0][0]:.3f} ({body_status})")
    json.dump(report, sys.stdout, indent=1)
    print()
    sys.exit(1 if overlap else 0)


main()
