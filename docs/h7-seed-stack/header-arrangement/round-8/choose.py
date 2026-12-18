"""Task 5 round 8: the chosen spacing's zones at the chosen sizes, and whether each fails one mm smaller.
    python3 choose.py 20 '{"power": [60, 105], ...}'   writes results/chosen.json"""
import json, math, sys, subprocess, os, zones as z
s = int(sys.argv[1]); sizes = json.loads(sys.argv[2])
g = z.geom(s)
out = dict(s=s, sizes=sizes, zones={}, smaller={})
for b, (W, D) in sizes.items():
    if b == "seed": continue
    v = z.first_pack(b, g, W, D)
    if v is None: raise SystemExit(f"{b} does not pack at {W} x {D}")
    out["zones"][b] = [[n, [round(x, 2) for x in r], f] for n, r, f in v]
    out["smaller"][b] = dict(depth=z.first_pack(b, g, W, D - 1) is None, width=(W - 1 < g["Wmin"]) or z.first_pack(b, g, W - 1, D) is None)
seed = [l for l in open(f"{z.S}/results/seed-round8.txt") if l.startswith(f"{s} ")][0].split(" ", 1)[1]
out["seed"] = json.loads(seed)
json.dump(out, open(f"{z.S}/results/chosen.json", "w"), indent=1)
print(json.dumps(out["smaller"]))
