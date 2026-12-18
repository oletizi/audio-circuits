"""Task 5 round 9 (S3 reading c): an area bound. The audio boards' parts, each courtyard grown by half G315's 2.0 a side
(the packing's own spacing), against the area of the true audio side on the board, less J38's courtyard grown the same
and the two west holes' keep-outs: where the parts need more than the side holds, no zone shapes can place them there.
    python3 sidearea.py > results/side-area.txt"""
import json, math, os, zones as z
CY = json.load(open(os.path.join(z.S, "cy.json")))
need = {b: sum((c[2] - c[0] + 2.0) * (c[3] - c[1] + 2.0) for r, c in CY[b].items() if r not in ("J38", "J39")) for b in z.AUDIO_BOARDS}
print("parts' courtyards grown 1.0 a side, mm2:", {b: round(v) for b, v in need.items()})
for s in range(19, 41):
    g = z.geom(s)
    D = 106
    n = 0
    x = 0.25
    j38 = [g["J38"][0] - 1, g["J38"][1] - 1, g["J38"][2] + 1, g["J38"][3] + 1]
    while x < g["xM"] + 1:
        y = 0.25
        while y < D:
            inside = z.audio_pt(g, x, y) and not (j38[0] <= x <= j38[2] and j38[1] <= y <= j38[3]) and \
                all(math.hypot(x - h[0], y - h[1]) > h[2] + 1.0 for h in g["holes"][::3])
            n += inside
            y += 0.5
        x += 0.5
    print(f"spacing {s}: the true audio side holds {n * 0.25:.0f} mm2 down to y 106 (x up to {g['xM']})", flush=True)
