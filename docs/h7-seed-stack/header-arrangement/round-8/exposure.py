"""Task 5 round 9 (S4, N5): how far each committed zone (results/chosen.json, the round-8 zones at 20 columns) lies past
the true audio side, or into it, and its least distance to a J39 pad in columns 13-32.
    python3 exposure.py > results/exposure-20.txt"""
import json, os, zones as z
g = z.geom(20)
C = json.load(open(os.path.join(z.S, "results/chosen.json")))


def cells(r):
    """(on the audio side, total) in mm2, on 0.5 mm cells."""
    n = tot = 0
    x = r[0] + 0.25
    while x < r[2]:
        y = r[1] + 0.25
        while y < r[3]:
            tot += 1; n += z.audio_pt(g, x, y); y += 0.5
        x += 0.5
    return n * 0.25, tot * 0.25


print("east edge of the audio side, x at y:", [(y, z.xb_of(g, y)) for y in (36.29, 48.04, 60.42, 70, 80, 88)])
for b, zs in C["zones"].items():
    for n, r, f in zs:
        on, tot = cells(r)
        nw = z.box_dist(g["J39_PINS"], r[0], r[1]) - z.box_dist(z.J38_PINS, r[0], r[1])
        print(f"{b:9s} {n:15s} {r}  {tot - on:5.0f} of {tot:5.0f} mm2 past the side (SE corner {z.exposure(g, r):6.2f} nearer J39)"
              f"  {on:5.0f} mm2 on it (NW corner {nw:6.2f} nearer J38)  to J39 pads 13-32: {z.to_sw_pads(g, r):6.2f}")
mi = [r for n, r, f in C["zones"]["io"] if n == "midi_in"][0]
print("io midi_in to J39's MIDI columns 19-21 (y 49.03 to 54.11, x 54.07 to 56.61):",
      round(min(z.box_dist(mi, x, 3.27 + (c - 1) * 2.54) for c in (19, 20, 21) for x in (54.07, 56.61)), 2))
print("swapped (midi_out x 0 to 22.32, midi_in x 32.32 to 42.32): midi_in",
      round(min(z.box_dist([32.32, 60.42, 42.32, 106], x, 3.27 + (c - 1) * 2.54) for c in (19, 20, 21) for x in (54.07, 56.61)), 2),
      "midi_out", round(min(z.box_dist([0, 60.42, 22.32, 106], x, 3.27 + (c - 1) * 2.54) for c in (19, 20, 21) for x in (54.07, 56.61)), 2),
      "; unswapped midi_out", round(min(z.box_dist([20, 60.42, 42.32, 106], x, 3.27 + (c - 1) * 2.54) for c in (19, 20, 21) for x in (54.07, 56.61)), 2))
