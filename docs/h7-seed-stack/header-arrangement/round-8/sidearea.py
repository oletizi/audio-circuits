"""Task 5 round 9 (S3 reading c): an area bound. The audio boards' parts, each courtyard grown by half G315's 2.0 a side
(the packing's own spacing), against the area of the true audio side on the board, dilated (below), less J38's courtyard grown the same
and the two west holes' keep-outs: where the parts need more than the side holds, no zone shapes can place them there.
    python3 sidearea.py > results/side-area.txt"""
import json, math, os, zones as z
CY = json.load(open(os.path.join(z.S, "cy.json")))
need = {b: sum((c[2] - c[0] + 2.0) * (c[3] - c[1] + 2.0) for r, c in CY[b].items() if r not in ("J38", "J39")) for b in z.AUDIO_BOARDS}
print("parts' courtyards grown 1.0 a side, mm2:", {b: round(v) for b, v in need.items()})
DIRS = [(math.cos(math.radians(a)), math.sin(math.radians(a))) for a in range(0, 91, 5)]


def near_side(g, x, y):
    """Within 1.0 of the true audio side: the side shrinks west and north as it deepens, so the nearest side point lies
    west, north or north-west of (x, y), and directions in that quarter are enough."""
    return z.audio_pt(g, x, y) or any(z.audio_pt(g, x - c, y - s) for c, s in DIRS)


# Round 10 (the reviewer's bound.py): the region a grown courtyard may occupy is the side DILATED by the same 1.0 past
# its curved edge (a courtyard may touch the edge, its growth reaches 1.0 past it) and 0.5 past the board's edges (a
# courtyard 0.5 inside the edge, grown 1.0). Round 9's figures, undilated, understated the room.
for s in range(19, 41):
    g = z.geom(s)
    D = 106
    n = 0
    x = -0.25
    j38 = [g["J38"][0] - 1, g["J38"][1] - 1, g["J38"][2] + 1, g["J38"][3] + 1]
    while x < g["xM"] + 2:
        y = -0.25
        while y < D + 0.5:
            inside = near_side(g, x, y) and not (j38[0] <= x <= j38[2] and j38[1] <= y <= j38[3]) and \
                all(math.hypot(x - h[0], y - h[1]) > h[2] + 1.0 for h in g["holes"][::3])
            n += inside
            y += 0.5
        x += 0.5
    print(f"spacing {s}: the true audio side, dilated, holds {n * 0.25:.0f} mm2 down to y 106.5 (x up to {g['xM']} + 1)", flush=True)
