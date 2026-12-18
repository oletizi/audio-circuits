"""Task 5 round 9 (S1, S3, S6): the spacing table from results/sweep-*.jsonl and the Seed board's least size
(results/seed-round8.txt, round 8's Seed search, which no reading changes).
    python3 table.py > results/table.md"""
import glob, json, os, zones as z
R = os.path.join(z.S, "results")
rows = [json.loads(l) for f in sorted(glob.glob(f"{R}/sweep-*.jsonl")) for l in open(f) if l.strip()]
seed = {int(l.split(" ", 1)[0]): json.loads(l.split(" ", 1)[1]) for l in open(f"{R}/seed-round8.txt") if l.strip()}
cell = {(r["s"], r["board"], r["reading"]): r["least"] for r in rows if "board" in r}
spacings = sorted({r["s"] for r in rows})
READ = {"a": ("a", "ab"), "b": ("b", "ab"), "c": ("c", "c")}
print("| columns | reading | power | bypass | audio in | audio out | io | Seed | total mm2 | deepest | least audio zone to a J39 pad, columns 13-32 |")
print("|---|---|---|---|---|---|---|---|---|---|---|")
for s in spacings:
    g = z.geom(s)
    for rd, (ra, rs) in READ.items():
        sizes, missing, dist = {}, [], []
        for b in ("power", "bypass", "audio-in", "audio-out", "io"):
            L = cell.get((s, b, ra if b in z.AUDIO_BOARDS else rs), "pending")
            if L == "pending": missing.append(b + " (not run)"); continue
            if L is None: missing.append(b); continue
            sizes[b] = (L["W"], L["D"])
            for n, r, f in L["zones"]:
                if b in z.AUDIO_BOARDS or n in z.AUDIO_ZONES:
                    dist.append((z.to_sw_pads(g, r), f"{b} {n}"))
        sd = seed.get(s)
        if sd: sizes["seed"] = (sd["W"], sd["D"])
        fmt = lambda b: f"{sizes[b][0]}x{sizes[b][1]}" if b in sizes else "no fit"
        total = sum(w * d for w, d in sizes.values()) if not missing else None
        deep = max(sizes.items(), key=lambda kv: kv[1][1]) if sizes else None
        dmin = min(dist) if dist else None
        print(f"| {s} | {rd} | {fmt('power')} | {fmt('bypass')} | {fmt('audio-in')} | {fmt('audio-out')} | {fmt('io')} | {fmt('seed')} | "
              f"{total if total is not None else 'no fit: ' + ', '.join(missing)} | {deep[0] + ' ' + str(deep[1][1]) if deep else ''} | "
              f"{str(dmin[0]) + ' (' + dmin[1] + ')' if dmin else ''} |")
print()
print("io at MIN_WIDTH (J39 on its east edge), against io as searched (S6):")
for s in spacings:
    for rd in ("ab", "c"):
        a, m = cell.get((s, "io", rd)), cell.get((s, "io", rd + "@Wmin"), "pending")
        print(f"- {s} columns, reading {rd}: searched {a and str(a['W']) + 'x' + str(a['D'])}"
              f" ({a and a['W'] * a['D']} mm2); at MIN_WIDTH {m if m in (None, 'pending') else str(m['W']) + 'x' + str(m['D']) + ' (' + str(m['W'] * m['D']) + ' mm2)'}")
