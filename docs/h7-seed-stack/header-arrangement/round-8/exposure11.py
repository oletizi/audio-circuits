"""Task 5 round 11: exposure.py's measures on the round-11 zones at 20 columns (the owner's G362, reading (b) for the
audio boards; the search's zones for the rest, results/sweep-19-20.jsonl): how far each zone lies past the true audio
side, or into it, and its least distance to a J39 pad centre in columns 13-32; and the MIDI zones to J39's MIDI columns.
    python3 exposure11.py > results/exposure-20-round11.txt"""
import json, os, zones as z
g = z.geom(20)
PICK = {"power": "ab", "bypass": "ab", "audio-in": "b", "audio-out": "b", "io": "ab"}
C = {}
for line in open(os.path.join(z.S, "results/sweep-19-20.jsonl")):
    r = json.loads(line)
    if r["s"] == 20 and PICK.get(r["board"]) == r["reading"]:
        C[r["board"]] = (r["least"]["W"], r["least"]["D"], r["least"]["zones"])
if sorted(C) != sorted(PICK):
    raise SystemExit(f"sweep rows missing: {sorted(set(PICK) - set(C))}")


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


for b, (W, D, zs) in C.items():
    print(f"{b} {W} x {D}")
    for n, r, f in zs:
        on, tot = cells(r)
        nw = z.box_dist(g["J39_PINS"], r[0], r[1]) - z.box_dist(z.J38_PINS, r[0], r[1])
        print(f"{b:9s} {n:15s} {r}  {tot - on:5.0f} of {tot:5.0f} mm2 past the side (SE corner {z.exposure(g, r):6.2f} nearer J39)"
              f"  {on:5.0f} mm2 on it (NW corner {nw:6.2f} nearer J38)  to J39 pads 13-32: {z.to_sw_pads(g, r):6.2f}")
io = {n: r for n, r, f in C["io"][2]}
for n in ("midi_in", "midi_out"):
    print(f"io {n} {io[n]} to J39's MIDI columns 19-21 (x 54.07 to 56.61):",
          round(min(z.box_dist(io[n], x, 3.27 + (c - 1) * 2.54) for c in (19, 20, 21) for x in (54.07, 56.61)), 2))
