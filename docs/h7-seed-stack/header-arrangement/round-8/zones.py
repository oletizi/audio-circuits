"""Task 5 round 8 (and round 9): the six stack boards' zones on arrangement 3 (G361), as functions of the socket spacing s
(columns between J38 and J39) and the board's W x D, packed by packz.ts (the zone-fit test's packing, one zone at a time).
Every figure is in a module board's own KiCad frame (anchors.ts): J38 along the west edge, J39 parallel s columns east,
column 1 north on both. The drafter's search, not a test: README.md says what it does and does not show.

READINGS of where the audio zones may go (round 9, the coordinator's S3):
  "a"  the round-8 zones: audio boards west of J39's courtyard at any depth; the switching boards' audio side the
       round-8 rectangle (x <= xM, y <= Ya).
  "b"  as "a", but every audio-board zone held west of J39's binding line (bxw39).
  "c"  every audio zone (audio boards, bypass relays, power vmid) inside the TRUE audio side, the points at least as near
       J38's pin field as J39's (locus below), and every switching zone outside it.
"""
import concurrent.futures as cf
import json, math, os, subprocess, tempfile

S = os.path.dirname(os.path.abspath(__file__))
BUN = os.path.expanduser("~/.bun/bin/bun")
P = 2.54
HB = 11.75          # bound-cap zone edge from a socket's outermost pad centre on that side (round 5's 18.0 - 6.27, rounded up)
GAP10 = 10.0        # rule (a): zones of two ICs on one rail at least this far apart
J38_PINS = (3.27, 3.27, 5.81, 3.27 + 13 * P)            # pad-centre box, x 3.27..5.81, y 3.27..36.29


def r2(v):
    return round(v, 2)


def box_dist(b, x, y):
    return math.hypot(max(b[0] - x, 0, x - b[2]), max(b[1] - y, 0, y - b[3]))


def geom(s):
    """Fixed geometry for spacing s (anchors.ts partPinBoardPoint, partCourtyard, holeColumns)."""
    j39x = 5.81 + P * s                       # J39 odd-row pin x; even row at j39x - 2.54
    g = dict(s=s, j39x=j39x)
    g["J38"] = [1.5, 1.5, 7.58, r2(3.27 + 13 * P + 1.77)]                       # 38.06
    g["J39"] = [r2(j39x - 4.31), 1.5, r2(j39x + 1.77), r2(3.27 + 31 * P + 1.77)]  # to 83.78
    g["J39_PINS"] = (j39x - P, 3.27, j39x, 3.27 + 31 * P)
    g["J39_SW_PADS"] = [(x, 3.27 + (c - 1) * P) for c in range(13, 33) for x in (j39x - P, j39x)]   # columns 13-32
    g["xA"], g["yA"] = g["J38"][2], g["J38"][3]
    g["xD"], g["xE"], g["yE"] = g["J39"][0], g["J39"][2], g["J39"][3]
    g["bx38"] = r2(5.81 + HB)                       # 17.56: a VA_PROTO bound cap's zone east of this ...
    g["by38"] = r2(3.27 + 13 * P + HB)             # 48.04: ... or south of this
    g["bxw39"] = r2(j39x - P - HB)                 # a J39-rail bound cap's zone west of this ...
    g["bxe39"] = r2(j39x + HB)                     # ... or east of this
    g["by39"] = r2(3.27 + 31 * P + HB)             # ... or south of this (93.76)
    g["xM"] = r2((5.81 + j39x - P) / 2)            # midline between J38's east pin row and J39's west pin row
    g["Ya"] = r2(3.27 + 13 * P + (g["xM"] - 5.81))  # round 8's rectangle: J38's last pin row + the same distance
    west = math.ceil((g["xA"] + 5.5) * 2) / 2
    east = math.floor((g["xD"] - 5.5) * 2) / 2
    if east - west < 9.0:
        return None
    g["holes"] = [[west, 14.0, 3.45], [east, 14.0, 3.45], [east, 40.0, 3.45], [west, 40.0, 3.45]]
    g["Wmin"] = r2(g["xE"] + 1.5)
    g["Dmin"] = r2(max(g["yE"] + 1.5, 45.0))
    return g


# ---------------------------------------------------------------- the true audio side (round 9, S4)
def audio_pt(g, x, y):
    """At least as near J38's pin field as J39's (pad-centre boxes)."""
    return box_dist(J38_PINS, x, y) <= box_dist(g["J39_PINS"], x, y) + 1e-9


def xb_of(g, y):
    """The east edge of the audio side at depth y: the greatest x with audio_pt (the side is monotone: shrinking west
    as y grows), to 0.01. -1 if no x >= 0 qualifies."""
    if not audio_pt(g, 0.0, y):
        return -1.0
    lo, hi = 0.0, g["j39x"]
    for _ in range(40):
        m = (lo + hi) / 2
        if audio_pt(g, m, y): lo = m
        else: hi = m
    return math.floor(lo * 100) / 100


def clip_audio(g, r):
    """An audio zone drawn in on the east until its south-east corner (its point farthest from J38) is on the audio side."""
    x1 = min(r[2], xb_of(g, r[3]))
    return [r[0], r[1], r2(x1), r[3]]


def push_switching(g, r):
    """A switching zone pushed east until its north-west corner (its point nearest J38) is off the audio side."""
    x0 = max(r[0], math.ceil(xb_of(g, r[1]) * 100) / 100 + 0.01) if audio_pt(g, r[0], r[1]) else r[0]
    return [r2(x0), r[1], r[2], r[3]]


def exposure(g, r):
    """How far a zone reaches past the true audio side: d(J38) - d(J39) at its south-east corner, > 0 when past."""
    return r2(box_dist(J38_PINS, r[2], r[3]) - box_dist(g["J39_PINS"], r[2], r[3]))


def to_sw_pads(g, r):
    """Least distance from a zone to a J39 pad centre in columns 13-32."""
    return r2(min(box_dist(r, x, y) for x, y in g["J39_SW_PADS"]))


sp = str.split
POWER = dict(pads=sp("TP1 TP2 TP3 TP4 TP5 TP6 TP7 TP8"), vcore=sp("U3 C7 C8 TP9"), vdiv=sp("R6 R7 R8 C6"),
             supply=sp("C1 C2 C3 C4 C5 D1 D2 R1 R2 R3 R4 R5 U1 U2"), vmid=sp("C6 C7 C8 R6 R7 R8 TP9 U3"))
IO = dict(spare=["J21"], mo=sp("C85 Q5 R120 R121 R122 R123 R124 R125 R126 R127 U18"), mi=sp("C86 D12 R128 R129 U19"),
          usb=sp("C87 C88 J20 R130 R131 R132 R133 R134"), ex=sp("C80 C81 C82 C83 C84 D10 D11 R111 R112 R113 R114 R115 R116 R117 R118 R119 U17"))
BYP = dict(k1=["K1"], k2=["K2"], drv=sp("D3 D4 D5 D6 Q1 R9 R10"))
# which zone names hold audio parts and which switching parts (the rest: neither, e.g. ground loops, expression)
AUDIO_ZONES = {"relay_in", "relay_out", "vmid", "vmid_divider"}
SWITCHING_ZONES = {"relay_driver", "rail_pads", "supply", "spare_header", "usb", "midi_in", "midi_out"}
AUDIO_BOARDS = ("audio-in", "audio-out")

# Audio groups: F the parts that meet the header pins first, N1/N2 a stage's networks (no IC, no bound cap), S1/S2 a
# stage's IC with its bound decoupling (and its test pads), O2 the second stage's output parts.
AIN_G = dict(F=sp("C9 C10 C14 C15 R11 R20"), N1=sp("C11 C12 C16 C17 R12 R13 R14 R21 R22 R23"), S1=sp("U4 C19 C20 TP16 TP17"),
             S2=sp("U5 C21 C22 TP18 TP19"), N2=sp("J8 J9 R15 R16 R17 R24 R25 R26 RV1 RV2"), O2=sp("C13 C18 R18 R19 R27 R28"))
AOUT_G = dict(F=sp("C23 C27 R29 R37"), N1=sp("R30 R38 R31 R39 RV3 RV4 J10 J11 R32 R33 R40 R41"), S1=sp("U6 C31 C32 TP20 TP21"),
              S2=sp("U7 C33 C34 TP22 TP23"), N2=sp("C24 C28 R34 R42 R45 R46 C35"), O2=sp("R35 R43 C25 C29 C26 C30 R36 R44"))
# partitions: (W1 groups, W2 groups, A groups, B groups); A holds one IC and its bound caps, B the other, 10 apart
AUDIO_PARTS = {
    "p0": (["F"], [], ["S1", "N1"], ["S2", "N2", "O2"]),
    "p1": (["F"], ["N1"], ["S1"], ["S2", "N2", "O2"]),
    "p2": (["F", "N1"], [], ["S1"], ["S2", "N2", "O2"]),
    "p3": (["F", "N1"], ["O2"], ["S1"], ["S2", "N2"]),
    "p4": (["F"], ["N1", "O2"], ["S1"], ["S2", "N2"]),
    "p5": (["F"], ["O2"], ["S2", "N2"], ["S1", "N1"]),
    "p6": (["F", "N1"], ["O2"], ["S2", "N2"], ["S1"]),
    "p7": (["F"], ["N2"], ["S1", "N1"], ["S2", "O2"]),
    "p8": (["F", "N1"], ["N2"], ["S1"], ["S2", "O2"]),
    "p9": (["F", "N1"], ["N2", "O2"], ["S1"], ["S2"]),
    "p10": (["F"], ["N1", "N2"], ["S1"], ["S2", "O2"]),
}


def audio_variants(G, g, W, D, reading):
    """W1 the strip beside J38 (west of bx38: no bound cap), A and B the two ICs' zones at least 10 apart, W2 the band
    between them (no IC, no bound cap). East bound: J39's courtyard ("a"), J39's binding line ("b"), or each zone drawn
    in to the true audio side ("c", where B's south edge is also searched, since the side narrows with depth)."""
    out = []
    xE = {"a": g["xD"], "b": min(g["xD"], g["bxw39"]), "c": g["xD"]}[reading]
    bx, by = g["bx38"], g["by38"]
    souths = [D] if reading != "c" else list(range(int(D), 40, -4))
    for pk, (w1, w2, a, b) in AUDIO_PARTS.items():
        f = lambda gs: [r for k in gs for r in G[k]]
        W1, W2, A_, B_ = f(w1), f(w2), f(a), f(b)
        for gb in (10.0, 12.0, 14.0, 17.0, 20.0, 24.0):
            if not W2 and gb > 10.0:
                continue
            for yS in souths:
                for y1 in range(16, int(yS) - 12, 2):
                    y0b = y1 + gb
                    if yS - y0b < 6: continue
                    xb = 0.0 if y0b >= by else bx
                    wy1 = y0b if xb == 0.0 else yS
                    v = [("W1", [0, 0, bx, wy1], W1), ("A", [bx, 0, xE, y1], A_)]
                    if W2: v.append(("W2", [bx, y1, xE, y0b], W2))
                    v.append(("B", [xb, y0b, xE, yS], B_))
                    out.append(v)
            if reading == "c":
                continue
            X = bx + 11
            while X + gb + 11 <= xE:
                v = [("W1", [0, 0, bx, D], W1), ("A", [bx, 0, X, D], A_)]
                if W2: v.append(("W2", [X, 0, X + gb, D], W2))
                v.append(("B", [X + gb, 0, xE, D], B_))
                out.append(v)
                X += 2
    if reading == "c":
        out = [[(n, clip_audio(g, r), f) for n, r, f in v] for v in out]
    return out


def bypass_variants(g, W, D):
    """Relays (audio) on the audio side; the driver (switching) on the digital side. relay_in north (columns 1-4),
    relay_out south of it (columns 9-12)."""
    xM, Ya = g["xM"], g["Ya"]
    out = []
    for yk in (17.24, 22.0, 26.0):
        out.append([("relay_in", [0, 0, xM, yk], BYP["k1"]), ("relay_out", [0, yk, xM, Ya], BYP["k2"]), ("relay_driver", [xM, 0, W, D], BYP["drv"])])
        out.append([("relay_in", [0, 0, xM, yk], BYP["k1"]), ("relay_out", [0, yk, xM, Ya], BYP["k2"]), ("relay_driver", [0, Ya, W, D], BYP["drv"])])
    return out


def power_variants(g, W, D):
    """vmid on the audio side (its bound caps C7 C8 east of bx38 or south of by38); supply and rail pads on the digital
    side, the supply at least 10 from vmid (U2, U3 both on VA_PROTO); one ground loop per quadrant in a zone of its own."""
    xM, Ya, bx, by = g["xM"], g["Ya"], g["bx38"], g["by38"]
    out = []
    vms = [("V1", [bx, 5.5, xM, Ya], None)]
    if Ya - by > 10.5:
        vms.append(("V2", [0, by, xM, Ya], None))
    vms.append(("V1s", [bx, 5.5, xM, Ya], [0, 5.5, bx, Ya]))
    if Ya - by > 10.5:
        vms.append(("V2s", [0, by, xM, Ya], [0, 5.5, bx, by]))
    for vk, vr, dv in vms:
        VM = (lambda r: [("vmid", r, POWER["vmid"])]) if dv is None else (lambda r, dv=dv: [("vmid", r, POWER["vcore"]), ("vmid_divider", dv, POWER["vdiv"])])
        for t in (0.0, 4.0, 7.0, 10.0):
            v = [vr[0], vr[1], r2(xM - t), vr[3]]
            if v[2] - v[0] < 9.8:
                continue
            xs = r2(xM - t + GAP10)
            loops = [("ground_loop_nw", [0, 0, bx, 5.5], ["TP10"]), ("ground_loop_ne", [max(xs, W / 2), 0, W, 5.5], ["TP11"]),
                     ("ground_loop_sw", [0, D - 5.5, W / 2, D], ["TP12"]), ("ground_loop_se", [W / 2, D - 5.5, W, D], ["TP13"])]
            if xs < W - 12:
                for ys in range(14, int(D) - 20, 3):
                    out.append(loops + VM(v) + [("rail_pads", [xs, 5.5, W, ys], POWER["pads"]), ("supply", [xs, ys, W, D - 5.5], POWER["supply"])])
                    out.append(loops + VM(v) + [("supply", [xs, 5.5, W, ys], POWER["supply"]), ("rail_pads", [xs, ys, W, D - 5.5], POWER["pads"])])
            v2 = [vr[0], vr[1], xM, r2(min(Ya, vr[3]) - t)]
            ys = r2(max(Ya, v2[3] + GAP10))
            if D - 5.5 - ys > 12 and v2[3] - v2[1] > 11:
                loops2 = [("ground_loop_nw", [0, 0, bx, 5.5], ["TP10"]), ("ground_loop_ne", [max(xM, W / 2), 0, W, 5.5], ["TP11"]),
                          ("ground_loop_sw", [0, D - 5.5, W / 2, D], ["TP12"]), ("ground_loop_se", [W / 2, D - 5.5, W, D], ["TP13"])]
                out.append(loops2 + VM(v2) + [("rail_pads", [xM, 5.5, W, ys], POWER["pads"]), ("supply", [0, ys, W, D - 5.5], POWER["supply"])])
    return out


def io_variants(g, W, D):
    """Everything switching on the digital side; the expression block (slow nets) anywhere west of J39's binding line.
    The bound caps C82 (VREF_A), C85 and C86 (V_MIDI) in zones clear of J39's pads by HB on one side (x <= bxw39,
    x >= bxe39 or y >= by39); midi_out and midi_in 10 apart (U18, U19 both on V_MIDI)."""
    Ya, bxw, bxe = g["Ya"], g["bxw39"], g["bxe39"]
    out = []
    ex_n = ("expression", [0, 0, bxw, Ya], IO["ex"])
    if D - Ya > 12:
        for yu in range(10, int(D) - 10, 4):
            right = [("spare_header", [bxw, 0, W, yu], IO["spare"]), ("usb", [bxw, yu, W, D], IO["usb"])]
            for xm in range(10, int(bxw) - 8, 3):
                out.append([ex_n, ("midi_out", [0, Ya, xm, D], IO["mo"]), ("midi_in", [xm + GAP10, Ya, bxw, D], IO["mi"])] + right)
                out.append([ex_n, ("midi_in", [0, Ya, xm, D], IO["mi"]), ("midi_out", [xm + GAP10, Ya, bxw, D], IO["mo"])] + right)
            if W - bxe > 11:
                out.append([ex_n, ("midi_out", [0, Ya, bxw, D], IO["mo"]), ("spare_header", [bxw, 0, bxe, yu], IO["spare"]),
                            ("usb", [bxw, yu, bxe, D], IO["usb"]), ("midi_in", [bxe, 0, W, D], IO["mi"])])
    if D - Ya > 12:
        for x1 in range(12, int(bxw) - 4, 2):
            for x2 in range(x1 + 10, int(bxw) - 8, 2):
                out.append([ex_n, ("spare_header", [bxw, 0, W, D], IO["spare"]), ("midi_out", [0, Ya, x1, D], IO["mo"]),
                            ("usb", [x1, Ya, x2, D], IO["usb"]), ("midi_in", [x2, Ya, bxw, D], IO["mi"])])
            if W - bxe > 11:
                out.append([ex_n, ("spare_header", [bxw, 0, W, Ya], IO["spare"]), ("midi_out", [0, Ya, x1, D], IO["mo"]),
                            ("usb", [x1, Ya, bxe, D], IO["usb"]), ("midi_in", [bxe, Ya, W, D], IO["mi"])])
    if W - bxe > 11:
        ex = ("expression", [0, 0, bxw, D], IO["ex"])
        for ym in range(14, int(D) - 20, 4):
            for yu in range(10, int(D) - 10, 6):
                out.append([ex, ("spare_header", [bxw, 0, bxe, yu], IO["spare"]), ("usb", [bxw, yu, bxe, D], IO["usb"]),
                            ("midi_out", [bxe, 0, W, ym], IO["mo"]), ("midi_in", [bxe, ym + GAP10, W, D], IO["mi"])])
    return out


def side_c(g, v):
    """Reading "c" on a switching board: audio zones drawn into the true audio side, switching zones pushed off it."""
    out = []
    for n, r, f in v:
        if n in AUDIO_ZONES: r = clip_audio(g, r)
        elif n in SWITCHING_ZONES: r = push_switching(g, r)
        out.append((n, r, f))
    return out


def variants(board, g, W, D, reading="a"):
    if board == "audio-in": return audio_variants(AIN_G, g, W, D, reading)
    if board == "audio-out": return audio_variants(AOUT_G, g, W, D, reading)
    gen = {"bypass": bypass_variants, "power": power_variants, "io": io_variants}[board]
    # The split line Ya is searched at the round-8 rectangle's south edge and 10 shallower, 10 and 20 deeper, under every
    # reading alike. Under "a" and "b" an audio zone is then held to the rectangle (its south edge at most the
    # rectangle's), so a deeper split only moves the switching zones south; under "c" each zone is drawn into, or pushed
    # off, the true side.
    out = []
    for dy in (0.0, -10.0, 10.0, 20.0):
        ya = g["Ya"] + dy
        if ya < 20 or ya > D - 15: continue
        for v in gen(dict(g, Ya=r2(ya)), W, D):
            out.append(side_c(g, v) if reading == "c" else side_a(g, v))
    return out


def side_a(g, v):
    """Readings "a" and "b" on a switching board: an audio zone held to the round-8 rectangle (x <= xM, y <= Ya)."""
    return [(n, [r[0], r[1], min(r[2], g["xM"]), min(r[3], g["Ya"])] if n in AUDIO_ZONES else r, f) for n, r, f in v]


def ok_rects(v):
    return all(r[2] - r[0] > 2 and r[3] - r[1] > 2 for _, r, _ in v)


CACHE = {}
EDGE, GAP = 0.5, 2.0


def usable(z, zones, W, D):
    x0, y0, x1, y1 = z
    def meets(e):
        for q in zones:
            if q is z: continue
            if e == "x0" and abs(q[2] - x0) < 1e-6 and q[1] < y1 and q[3] > y0: return True
            if e == "x1" and abs(q[0] - x1) < 1e-6 and q[1] < y1 and q[3] > y0: return True
            if e == "y0" and abs(q[3] - y0) < 1e-6 and q[0] < x1 and q[2] > x0: return True
            if e == "y1" and abs(q[1] - y1) < 1e-6 and q[0] < x1 and q[2] > x0: return True
        return False
    h = GAP / 2
    return (r2(max(x0 + (h if meets("x0") else 0), EDGE)), r2(max(y0 + (h if meets("y0") else 0), EDGE)),
            r2(min(x1 - (h if meets("x1") else 0), W - EDGE)), r2(min(y1 - (h if meets("y1") else 0), D - EDGE)))


def _run(jobs):
    fd, p = tempfile.mkstemp(suffix=".json"); os.close(fd)
    json.dump(jobs, open(p, "w"))
    try:
        out = subprocess.run([BUN, f"{S}/packz.ts", p], capture_output=True, text=True, check=True).stdout
    finally:
        os.remove(p)
    return json.loads(out)


def pack_keys(board, g, keys):
    todo = [k for k in keys if (board, g["s"], k) not in CACHE]
    if todo:
        jobs = [dict(board=board, u=list(k[0]), refs=list(k[1]), obstacles=[g["J38"], g["J39"]], holes=g["holes"]) for k in todo]
        n = max(1, min(8, len(jobs) // 20 + 1))
        chunks = [jobs[i::n] for i in range(n)]
        kch = [todo[i::n] for i in range(n)]
        with cf.ThreadPoolExecutor(n) as ex:
            for ks, res in zip(kch, ex.map(_run, chunks)):
                for k, m in zip(ks, res): CACHE[(board, g["s"], k)] = m
    return {k: CACHE[(board, g["s"], k)] for k in keys}


def variant_keys(v, W, D):
    rects = [tuple(r2(x) for x in r) for _, r, _ in v]
    return [(usable(r, rects, W, D), tuple(f)) for r, (_, _, f) in zip(rects, v)]


def first_pack(board, g, W, D, reading="a"):
    """The first variant whose every zone packs, or None."""
    vs = [v for v in variants(board, g, W, D, reading) if ok_rects(v)]
    allk = [variant_keys(v, W, D) for v in vs]
    uniq = list(dict.fromkeys(k for ks in allk for k in ks if k[0][2] - k[0][0] > 0 and k[0][3] - k[0][1] > 0))
    res = pack_keys(board, g, uniq)
    for v, ks in zip(vs, allk):
        if all(k in res and res[k] == [] for k in ks):
            return v
    return None


def least_depth(board, g, W, reading="a", Dmax=106):
    """The least depth at width W, by bisection between MIN_DEPTH and Dmax. ASSUMES MONOTONE PACKING: that a board which
    packs at depth D also packs at every depth above D. The zone shapes grow with D, but the greedy packing is not
    proven monotone, so a depth below the one returned could pack where a depth between them does not; the zone-fit
    test checks only the depth one mm less."""
    lo = math.ceil(g["Dmin"] - 1e-9)
    if first_pack(board, g, W, Dmax, reading) is None:
        return None
    hi = Dmax
    while lo < hi:
        m = (lo + hi) // 2
        if first_pack(board, g, W, m, reading) is not None: hi = m
        else: lo = m + 1
    return lo


def least(board, g, widths, reading="a"):
    """The least W x D over `widths` (1 mm steps), each at its least depth; a width whose area at the least depth the
    board can have already exceeds the best is skipped, which cannot change the result."""
    best = None
    dmin = math.ceil(g["Dmin"] - 1e-9)
    for W in widths:
        if best is not None and W * dmin >= best[0] * best[1]:
            continue
        d = least_depth(board, g, W, reading)
        if d is not None and (best is None or W * d < best[0] * best[1]):
            best = (W, d)
    if best is None:
        return None
    return dict(W=best[0], D=best[1], zones=[[n, [r2(x) for x in r], f] for n, r, f in first_pack(board, g, best[0], best[1], reading)])
