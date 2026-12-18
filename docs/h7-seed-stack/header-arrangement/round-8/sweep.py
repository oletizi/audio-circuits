"""Task 5 round 9: the least zoned size of each switching and audio board, per socket spacing and reading (zones.py).
    python3 sweep.py <s0> <s1>  >> results/sweep.jsonl
One line per (spacing, board, reading): the least W x D at 1 mm steps (audio boards at MIN_WIDTH only: under every
reading their zones are bounded in x by J39 or the audio side, so a wider board gives them nothing), its zones, and
for io also the least at MIN_WIDTH (S6). Readings "a" and "b" share the switching boards, which are run once as "ab"."""
import glob, json, math, os, sys, time
import zones as z

# a job already in results/sweep-*.jsonl is not run again (a run that stopped part-way is resumed, not repeated)
DONE = {(d["s"], d["board"], d["reading"]) for f in glob.glob(os.path.join(z.S, "results/sweep-*.jsonl"))
        for d in (json.loads(l) for l in open(f) if l.strip()) if "board" in d}

for s in range(int(sys.argv[1]), int(sys.argv[2]) + 1):
    g = z.geom(s)
    if g is None:
        print(json.dumps(dict(s=s, refused="holes")), flush=True); continue
    W0 = math.ceil(g["Wmin"] - 1e-9)
    jobs = [(b, rd, [W0]) for b in z.AUDIO_BOARDS for rd in "abc"]
    jobs += [(b, rd, list(range(W0, W0 + 31))) for b in ("bypass", "power", "io") for rd in ("ab", "c")]
    jobs += [("io", rd + "@Wmin", [W0]) for rd in ("ab", "c")]
    for b, rd, widths in jobs:
        if (s, b, rd) in DONE: continue
        t = time.time()
        r = z.least(b, g, widths, rd.split("@")[0].replace("ab", "a"))
        print(json.dumps(dict(s=s, Wmin=W0, board=b, reading=rd, least=r, secs=round(time.time() - t))), flush=True)
