"""Round 10 scratch: least board sizes for header arrangements on the approved split pinout (J38 2x14, J39 2x32).
Packing is r8/packb.ts (the zone-fit port) with ONE zone per board holding every part but the header and holes:
no functional zoning, so it is a lower bound on each board, the same bound for every arrangement."""
import json, os, subprocess, sys, tempfile
S = "/tmp/claude-1000/s/287322337281/scratchpad"
BUN = os.path.expanduser("~/.bun/bin/bun")
CY = json.load(open(f"{S}/cy5.json"))
L14, L32, T = 36.56, 82.28, 6.08   # PinSocket_2x14 / 2x32 courtyards (KiCad library, read from disk)
HR = 3.45
def hz(x, y, L): return [x, y, x + L, y + T]
def vt(x, y, L): return [x, y, x + T, y + L]
def arrangements():
    out = []
    # N: both along the north edge, in line, 119.9 span (anchors' spacing note)
    j38 = hz(0.5, 0.5, L14); j39 = hz(0.5 + 119.9 - L32, 0.5, L32); W0 = j39[2] + 0.5
    out.append(dict(key="N", name="In line along the north edge", W0=W0, Dmin=45, obs=[j38, j39],
                    holes=[[5, 14, HR], [W0 - 5, 14, HR], [5, 40, HR], [W0 - 5, 40, HR]]))
    # P: digital along the north edge, audio parallel behind it, between the hole rows
    j39 = hz(0.5, 0.5, L32); j38 = hz(0.5, 20, L14); W0 = j39[2] + 0.5
    out.append(dict(key="P", name="Parallel: digital along the north, audio behind it", W0=W0, Dmin=45, obs=[j38, j39],
                    holes=[[5, 14, HR], [W0 - 5, 14, HR], [5, 40, HR], [W0 - 5, 40, HR]]))
    # DV: owner's diagonal: audio on the west edge at the north, digital on the east edge reaching the south
    for s in range(40, 124, 4):
        j38 = vt(0.5, 0.5, L14); j39 = vt(s, 0.5, L32); W0 = s + T + 0.5
        out.append(dict(key=f"DV{s}", name="Diagonal on the side edges", W0=W0, Dmin=round(j39[3] + 0.5, 2), obs=[j38, j39],
                        holes=[[12.6, 14, HR], [s - 6.0, 14, HR], [12.6, 40, HR], [s - 6.0, 40, HR]]))
    # DH: the diagonal turned: digital along the north, audio along the south at the west
    for t in range(46, 100, 4):
        j39 = hz(0.5, 0.5, L32); j38 = hz(0.5, t, L14); W0 = j39[2] + 0.5
        out.append(dict(key=f"DH{t}", name="Diagonal on the north and south edges", W0=W0, Dmin=round(j38[3] + 0.5, 2), obs=[j38, j39],
                        holes=[[5, 14, HR], [W0 - 5, 14, HR], [5, 40, HR], [W0 - 5, 40, HR]]))
    return out
def refs(board): return [r for r in CY[board] if r not in ("J38", "J39") and not r.startswith("MH")]
def run(specs):
    fd, p = tempfile.mkstemp(dir=f"{S}/r10", suffix=".json"); os.close(fd); json.dump(specs, open(p, "w"))
    o = subprocess.run([BUN, f"{S}/r8/packb.ts", p], capture_output=True, text=True, check=True).stdout; os.remove(p); return json.loads(o)
def packs(board, g, W, D):
    z = [dict(name="all", rect=[0, 0, W, D], refs=refs(board))]
    return run([dict(board=board, W=W, D=D, obstacles=g["obs"], holes=g["holes"], zones=z)])[0]["all"] == []
def least(board, g):
    best = None
    for e in (0, 8, 16, 24, 32, 40):
        W = round(g["W0"] + e, 2)
        if W > 129.5: break
        lo, hi = int(-(-g["Dmin"] // 1)), 106
        if not packs(board, g, W, hi): continue
        while lo < hi:
            m = (lo + hi) // 2
            if packs(board, g, W, m): hi = m
            else: lo = m + 1
        if best is None or W * lo < best[0] * best[1]: best = (W, lo)
    return best
if __name__ == "__main__":
    A = arrangements()
    if sys.argv[1] == "list":
        for g in A: json.dump(g, open(f"{S}/r10/g{g['key']}.json", "w")); print(g["key"])
    else:
        g = json.load(open(sys.argv[1])); print(json.dumps(dict(key=g["key"], board=sys.argv[2], best=least(sys.argv[2], g))))
