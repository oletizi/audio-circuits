"""THE MAIN BOARD'S AREA BUDGET, measured with pcbnew (plan 2 Task 7). Run through measure.ts, which supplies the
inputs from the layout model; run with KiCad's bundled Python, the only one that imports pcbnew.

    python3 measure.py <board.kicad_pcb> <inputs.json>

inputs.json: {"outline": [{x, y}...] the main outline, closed; "rects": [[x0, y0, x1, y1, "F"|"B"|"FB"]...] keep-out
plan rectangles; "placed": [ref...] the parts the intent places; "groups": {name: [ref...]} sub-totals to report}.

FREE AREA, per face: grid points (0.5 mm) inside the outline that are not within 1 mm of a fixed part's courtyard
polygon on that face (a fixed part is a locked footprint, or the owner-placed J1/J2), not within 1 mm of a fixed
part's plated or non-plated hole pad (a through-hole lead occupies both faces), and not in a keep-out rectangle.
DEMAND: each placed part's courtyard bounding box grown by 1 mm a side, (w + 2)(h + 2), so two neighbours sit 2 mm
apart, the owner's finger spacing (G315). Both are generous to the board: a bounding box packs no tighter than
itself, and no packing reaches 100 per cent.
"""
import json
import sys

import pcbnew

board = pcbnew.LoadBoard(sys.argv[1])
inputs = json.load(open(sys.argv[2]))
outline = inputs["outline"]
rects = inputs["rects"]
placed = set(inputs["placed"])
STEP = 0.5
GROW = pcbnew.FromMM(1.0)


def inside(poly, x, y):
    hit = False
    j = len(poly) - 1
    for i in range(len(poly)):
        a, b = poly[i], poly[j]
        if (a["y"] > y) != (b["y"] > y) and x < (b["x"] - a["x"]) * (y - a["y"]) / (b["y"] - a["y"]) + a["x"]:
            hit = not hit
        j = i
    return hit


footprints = {fp.GetReference(): fp for fp in board.GetFootprints()}
fixed = [fp for fp in footprints.values() if fp.IsLocked() or fp.GetReference() in ("J1", "J2")]
polys = {"F": [], "B": []}
holes = []
for fp in fixed:
    for layer, side in ((pcbnew.F_CrtYd, "F"), (pcbnew.B_CrtYd, "B")):
        poly = fp.GetCourtyard(layer)
        if poly.OutlineCount() > 0:
            polys[side].append(poly)
    for pad in fp.Pads():
        if pad.GetAttribute() in (pcbnew.PAD_ATTRIB_PTH, pcbnew.PAD_ATTRIB_NPTH):
            bb = pad.GetBoundingBox()
            holes.append((pcbnew.ToMM(bb.GetX()) - 1, pcbnew.ToMM(bb.GetY()) - 1,
                          pcbnew.ToMM(bb.GetX() + bb.GetWidth()) + 1, pcbnew.ToMM(bb.GetY() + bb.GetHeight()) + 1))

xs = [p["x"] for p in outline]
ys = [p["y"] for p in outline]
free = {"F": 0.0, "B": 0.0}
total = 0.0
y = min(ys) + STEP / 2
while y < max(ys):
    x = min(xs) + STEP / 2
    while x < max(xs):
        if inside(outline, x, y):
            total += STEP * STEP
            pt = pcbnew.VECTOR2I(pcbnew.FromMM(x), pcbnew.FromMM(y))
            on_hole = any(h[0] <= x <= h[2] and h[1] <= y <= h[3] for h in holes)
            for side in ("F", "B"):
                if on_hole:
                    continue
                if any(r[4] in (side, "FB") and r[0] <= x <= r[2] and r[1] <= y <= r[3] for r in rects):
                    continue
                if any(p.Collide(pt, GROW) for p in polys[side]):
                    continue
                free[side] += STEP * STEP
        x += STEP
    y += STEP


def demand(refs):
    out = 0.0
    for ref in refs:
        fp = footprints.get(ref)
        if fp is None:
            raise SystemExit(f"{ref} is placed by the intent but is not on the board")
        poly = fp.GetCourtyard(pcbnew.B_CrtYd if fp.IsFlipped() else pcbnew.F_CrtYd)
        if poly.OutlineCount() == 0:
            raise SystemExit(f"{ref} has no courtyard; its area cannot be counted")
        bb = poly.BBox()
        out += (pcbnew.ToMM(bb.GetWidth()) + 2) * (pcbnew.ToMM(bb.GetHeight()) + 2)
    return out


def bare(refs):
    out = 0.0
    for ref in refs:
        fp = footprints[ref]
        poly = fp.GetCourtyard(pcbnew.B_CrtYd if fp.IsFlipped() else pcbnew.F_CrtYd)
        bb = poly.BBox()
        out += pcbnew.ToMM(bb.GetWidth()) * pcbnew.ToMM(bb.GetHeight())
    return out


print(json.dumps({
    "main_board_area_mm2": round(total, 1),
    "free_mm2": {k: round(v, 1) for k, v in free.items()},
    "placed_parts": len(placed),
    "demand_at_2mm_mm2": round(demand(placed), 1),
    "courtyards_alone_mm2": round(bare(placed), 1),
    "groups_at_2mm_mm2": {k: round(demand(v), 1) for k, v in inputs["groups"].items()},
}, indent=1))
