"""Close-up renders of the five footprints KiCad DRC flags on the committed h7 Seed bench board, for an owner question.

What it draws: KiCad's own copper export of the committed board (kicad-cli pcb export svg), cropped to each part, with
marks added on top:
  - a black bar across every pad-to-pad gap that DRC reports as too close, labelled with DRC's own figure in mm;
  - a blue tick across the copper ring of every through-hole pad DRC reports as too thin, labelled in mm;
The figures in the labels are read from the DRC report (kicad-cli pcb drc --format json); the positions of the marks
are computed from the pad geometry KiCad reports (dump-pads.py). Nothing here edits the board.

Usage: python3 render.py <pads.json> <drc.json> <copper.svg> <overview.svg> <out-dir>
(make-renders.sh produces the inputs and runs this.)
Part of the h7 Seed bench board plan, Task 10, ruling R30.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
CLEARANCE_RULE = "0.25"
RING_RULE = "0.2"
PX_WIDTH = 2400

PARTS = {
    "J19": {
        "title": "J19 - the USB-C socket (GCT USB4085-GF-A)",
        "footprint": "Connector_USB:USB_C_Receptacle_GCT_USB4085",
        "margin": (5.2, 1.0),
    },
    "Q1": {"title": "Q1 - bypass relay switch (TN0702N3-G)", "footprint": "Package_TO_SOT_THT:TO-92_Inline", "margin": (1.3, 1.3)},
    "Q3": {"title": "Q3 - LED 1 switch (TN0702N3-G)", "footprint": "Package_TO_SOT_THT:TO-92_Inline", "margin": (1.3, 1.3)},
    "Q4": {"title": "Q4 - LED 2 switch (TN0702N3-G)", "footprint": "Package_TO_SOT_THT:TO-92_Inline", "margin": (1.3, 1.3)},
    "Q5": {"title": "Q5 - MIDI OUT switch (LP0701N3-G)", "footprint": "Package_TO_SOT_THT:TO-92_Inline", "margin": (1.3, 1.3)},
    "U15": {
        "title": "U15 - 5 V regulator for the codec (TPS7A4901DGNR, surface mount)",
        "footprint": "Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm",
        "margin": (1.4, 0.8),
    },
}


def run(cmd):
    subprocess.run(cmd, check=True)


def pad_ref(desc):
    """'PTH pad A1 [/GND] of J19' or 'Pad 1 [/5V_A] of U15 on F.Cu' -> ('J19', 'A1')."""
    m = re.search(r"[Pp]ad (\S+) \[.*\] of (\S+)", desc)
    if not m:
        raise SystemExit("cannot read a pad out of the DRC item " + repr(desc))
    return m.group(2), m.group(1)


def actual(desc):
    m = re.search(r"actual ([\d.]+) mm", desc)
    if not m:
        raise SystemExit("no 'actual' figure in DRC description " + repr(desc))
    return float(m.group(1))


def load_findings(drc):
    gaps, rings, holes = {}, {}, {}
    for v in drc["violations"]:
        items = v["items"]
        if v["type"] == "clearance" and len(items) == 2:
            (ra, na), (rb, nb) = pad_ref(items[0]["description"]), pad_ref(items[1]["description"])
            if ra == rb and ra in PARTS:
                gaps[(ra, tuple(sorted((na, nb))))] = actual(v["description"])
        elif v["type"] == "annular_width":
            r, n = pad_ref(items[0]["description"])
            p = items[0]["pos"]
            rings[(r, n, round(p["x"], 3), round(p["y"], 3))] = actual(v["description"])
        elif v["type"] == "hole_to_hole" and len(items) == 2:
            (ra, na), (rb, nb) = pad_ref(items[0]["description"]), pad_ref(items[1]["description"])
            if ra == rb:
                holes[(ra, tuple(sorted((na, nb))))] = actual(v["description"])
    return gaps, rings, holes


def fmt(x):
    return ("%.2f" % x).rstrip("0").rstrip(".") if x < 1 else "%.2f" % x


def text(x, y, s, size, color="#000", anchor="middle", weight="bold"):
    return (
        f'<text x="{x:.4f}" y="{y:.4f}" font-family="Arial, Helvetica, sans-serif" font-size="{size:.4f}" '
        f'font-weight="{weight}" fill="{color}" text-anchor="{anchor}" dominant-baseline="middle" '
        f'stroke="#fff" stroke-width="{size * 0.22:.4f}" paint-order="stroke">{s}</text>'
    )


def bar(x1, y1, x2, y2, color, w):
    """A measuring bar with end caps perpendicular to it."""
    out = [f'<line x1="{x1:.4f}" y1="{y1:.4f}" x2="{x2:.4f}" y2="{y2:.4f}" stroke="{color}" stroke-width="{w:.4f}"/>']
    cap = w * 3
    if abs(x2 - x1) >= abs(y2 - y1):
        for x in (x1, x2):
            out.append(f'<line x1="{x:.4f}" y1="{y1 - cap:.4f}" x2="{x:.4f}" y2="{y1 + cap:.4f}" stroke="{color}" stroke-width="{w * 0.7:.4f}"/>')
    else:
        for y in (y1, y2):
            out.append(f'<line x1="{x1 - cap:.4f}" y1="{y:.4f}" x2="{x1 + cap:.4f}" y2="{y:.4f}" stroke="{color}" stroke-width="{w * 0.7:.4f}"/>')
    return out


def span(a, b):
    """The straight gap between two pads' boxes: (x1, y1, x2, y2), horizontal or vertical."""
    ax0, ay0, ax1, ay1 = a["bbox"]
    bx0, by0, bx1, by1 = b["bbox"]
    if ax1 <= bx0 or bx1 <= ax0:
        left, right = (a, b) if ax1 <= bx0 else (b, a)
        y = (max(ay0, by0) + min(ay1, by1)) / 2
        return left["bbox"][2], y, right["bbox"][0], y
    top, bot = (a, b) if ay1 <= by0 else (b, a)
    x = (max(ax0, bx0) + min(ax1, bx1)) / 2
    return x, top["bbox"][3], x, bot["bbox"][1]


def part_svg(ref, cfg, pads, gaps, rings, base_svg):
    mine = [p for p in pads if p["ref"] == ref and p["number"] != ""]
    mx_, my_ = cfg["margin"]
    x0 = min(p["bbox"][0] for p in mine) - mx_
    y0 = min(p["bbox"][1] for p in mine) - my_
    x1 = max(p["bbox"][2] for p in mine) + mx_
    y1 = max(p["bbox"][3] for p in mine) + my_
    w, h = x1 - x0, y1 - y0
    unit = max(w, h)
    fs = unit * 0.034
    lw = unit * 0.006
    signal = [p for p in mine if p["number"] != "SH"]
    cx = sum(p["x"] for p in signal) / len(signal)
    marks = []
    by_num = {}
    for p in mine:
        by_num.setdefault(p["number"], []).append(p)
    # pad names and nets
    for p in mine:
        net = p["net"] or "(no net)"
        side = -1 if p["x"] < cx else 1
        edge = p["bbox"][0] if side < 0 else p["bbox"][2]
        anchor = "end" if side < 0 else "start"
        if ref.startswith("Q"):
            marks.append(text(p["x"], p["bbox"][3] + fs * 1.0, "pin " + p["number"], fs * 0.9))
            marks.append(text(p["x"], p["bbox"][3] + fs * 2.1, net, fs * 0.62, weight="normal"))
        elif ref == "U15" and p["number"] == "9":
            marks.append(text(p["x"], p["y"], "pin 9", fs * 0.7, weight="normal"))
        elif ref == "U15":
            marks.append(text(edge + side * fs * 0.3, p["y"], "pin " + p["number"], fs * 0.7,
                              anchor=anchor, weight="normal"))
        elif ref == "J19" and p["number"] != "SH":
            marks.append(text(edge + side * fs * 2.2, p["y"], f"{p['number']}  {net}", fs * 0.42,
                              anchor=anchor, weight="normal"))
    # too-close gaps
    for (r, pair), val in sorted(gaps.items()):
        if r != ref:
            continue
        a, b = by_num[pair[0]][0], by_num[pair[1]][0]
        sx1, sy1, sx2, sy2 = span(a, b)
        marks += bar(sx1, sy1, sx2, sy2, "#000", lw * 1.2)
        mx, my = (sx1 + sx2) / 2, (sy1 + sy2) / 2
        if abs(sx2 - sx1) >= abs(sy2 - sy1):
            marks.append(text(mx, a["bbox"][1] - fs * 1.9, fmt(val), fs * 0.85))
        else:
            side = -1 if mx < cx else 1
            edge = a["bbox"][0] if side < 0 else a["bbox"][2]
            marks.append(text(edge + side * fs * 0.3, my, fmt(val), fs * 0.6, anchor="end" if side < 0 else "start"))
    # thin rings: a tick on every one; a label on the transistors' pads and on the USB socket's four slots
    for (r, num, px, py), val in sorted(rings.items()):
        if r != ref:
            continue
        cands = [p for p in by_num[num] if abs(p["x"] - px) < 0.01 and abs(p["y"] - py) < 0.01] or by_num[num]
        p = cands[0]
        bw, bh = p["bbox"][2] - p["bbox"][0], p["bbox"][3] - p["bbox"][1]
        dmin = min(p["drill"])
        if ref == "J19" and num != "SH":
            # round pad: tick toward the outside of its column, clear of the gap bars
            side = -1 if p["x"] < cx else 1
            ax, ay, bx, by = p["x"] + side * dmin / 2, p["y"], p["x"] + side * bw / 2, p["y"]
        elif bw <= bh:
            ax, ay, bx, by = p["x"] - dmin / 2, p["y"], p["bbox"][0], p["y"]
        else:
            ax, ay, bx, by = p["x"], p["y"] - dmin / 2, p["x"], p["bbox"][1]
        marks.append(f'<line x1="{ax:.4f}" y1="{ay:.4f}" x2="{bx:.4f}" y2="{by:.4f}" stroke="#1f5fd1" stroke-width="{lw * 2.2:.4f}"/>')
        if ref.startswith("Q"):
            marks.append(text(p["x"], p["bbox"][1] - fs * 0.6, "ring " + fmt(val), fs * 0.6, color="#1f5fd1"))
        elif ref == "J19" and num == "SH":
            marks.append(text(p["x"], p["bbox"][1] - fs * 0.6, "ring " + fmt(val), fs * 0.6, color="#1f5fd1"))
    svg = re.sub(r'width="[^"]*" height="[^"]*" viewBox="[^"]*"',
                 f'width="{PX_WIDTH}px" height="{PX_WIDTH * h / w:.0f}px" viewBox="{x0:.4f} {y0:.4f} {w:.4f} {h:.4f}"',
                 base_svg, count=1)
    return svg.replace("</svg>", "<g>" + "\n".join(marks) + "</g>\n</svg>")


def caption(png, title, lines, out):
    """Stack a title above and plain-words notes below a rendered crop."""
    w = int(subprocess.run(["magick", "identify", "-format", "%w", str(png)], check=True, capture_output=True, text=True).stdout)
    top = out.with_suffix(".top.png")
    bot = out.with_suffix(".bot.png")
    run(["magick", "-background", "white", "-fill", "black", "-font", FONT_BOLD, "-pointsize", str(int(w / 30)),
         "-size", f"{w - 80}x", f"caption:{title}", "-bordercolor", "white", "-border", "40x30", str(top)])
    run(["magick", "-background", "white", "-fill", "black", "-font", FONT, "-pointsize", str(int(w / 42)),
         "-size", f"{w - 80}x", "caption:" + "\n".join(lines), "-bordercolor", "white", "-border", "40x30", str(bot)])
    run(["magick", str(top), str(png), str(bot), "-append", "+repage", "-bordercolor", "#888", "-border", "2", str(out)])
    top.unlink()
    bot.unlink()


def notes(ref, cfg, gaps, rings, holes, pads):
    g = sorted({v for (r, _), v in gaps.items() if r == ref})
    n = sum(1 for (r, _) in gaps if r == ref)
    out = [f"Footprint on the board: {cfg['footprint']}"]
    if g:
        out.append(f"Black bars: {n} places where two copper pads are {' / '.join(fmt(x) for x in g)} mm apart. "
                   f"The board's rule asks for at least {CLEARANCE_RULE} mm between copper on different connections.")
    rv = sorted({v for (r, *_), v in rings.items() if r == ref})
    if rv:
        nr = sum(1 for (r, *_) in rings if r == ref)
        out.append(f"Blue ticks: {nr} holes whose copper ring is {' / '.join(fmt(x) for x in rv)} mm wide at its thinnest. "
                   f"The board's rule asks for at least {RING_RULE} mm; PCBWay publishes 0.254 mm for a part's hole (advanced, normal process).")
    hv = sorted({v for (r, _), v in holes.items() if r == ref})
    if hv:
        nh = sum(1 for (r, _) in holes if r == ref)
        out.append(f"Also, not drawn: {nh} pairs of drilled holes {' / '.join(fmt(x) for x in hv)} mm apart, edge to edge. "
                   f"The board asks for 0.5 mm (reported as a warning, not an error).")
    if ref == "U15":
        nets = {}
        for p in pads:
            if p["ref"] == ref and p["number"]:
                nets.setdefault(p["number"], p["net"] or "(no net)")
        out.append("Pins and their connections: " + "; ".join(f"{k} {nets[k]}" for k in sorted(nets, key=int)) + ".")
    out.append("Copper is red" + ("; white circles and slots are the drilled holes" if ref != "U15" else " (surface-mount pads, no holes)")
               + ("; the grey line is the board edge" if ref == "J19" else "") + ". Labels are in millimetres.")
    return out


def overview(pads_doc, base_svg, out_dir):
    fps = pads_doc["footprints"]
    ex0, ey0, ex1, ey1 = pads_doc["edge"]
    x0 = min(f["bbox"][0] for f in fps) - 4
    y0 = min(min(f["bbox"][1] for f in fps), ey0) - 4
    x1 = max(max(f["bbox"][2] for f in fps), ex1) + 4
    y1 = max(f["bbox"][3] for f in fps) + 4
    w, h = x1 - x0, y1 - y0
    fs = w * 0.03
    marks = [f'<rect x="{ex0:.3f}" y="{ey0:.3f}" width="{ex1 - ex0:.3f}" height="{ey1 - ey0:.3f}" fill="none" '
             f'stroke="#000" stroke-width="{w * 0.004:.3f}"/>',
             text((ex0 + ex1) / 2, ey0 + fs * 1.4, "board outline (150 x 108 mm)", fs * 0.8)]
    by_ref = {f["ref"]: f for f in fps}
    for ref in PARTS:
        b = by_ref[ref]["bbox"]
        pad = 1.5
        marks.append(f'<rect x="{b[0] - pad:.3f}" y="{b[1] - pad:.3f}" width="{b[2] - b[0] + 2 * pad:.3f}" '
                     f'height="{b[3] - b[1] + 2 * pad:.3f}" fill="none" stroke="#e000a0" stroke-width="{w * 0.006:.3f}"/>')
        ly = b[1] - pad - fs * 0.7
        marks.append(text((b[0] + b[2]) / 2, ly, ref, fs, color="#e000a0"))
    svg = re.sub(r'width="[^"]*" height="[^"]*" viewBox="[^"]*"',
                 f'width="2400px" height="{2400 * h / w:.0f}px" viewBox="{x0:.4f} {y0:.4f} {w:.4f} {h:.4f}"',
                 base_svg, count=1)
    svg = svg.replace("</svg>", "<g>" + "\n".join(marks) + "</g>\n</svg>")
    src = out_dir / "overview.svg.tmp"
    src.write_text(svg)
    raw = out_dir / "overview.raw.png"
    run(["rsvg-convert", "-b", "white", "-o", str(raw), str(src)])
    src.unlink()
    out = out_dir / "overview.png"
    caption(raw, "Where the five parts are on the committed bench board (before placement)", [
        "Pink boxes: J19, Q1, Q3, Q4, Q5 and U15. Black rectangle: the board outline. Blue: through-hole pads; "
        "red: surface-mount pads.",
        "J19 (USB-C) is already fixed at its place on the board edge, as are the Seed's two socket rows (J1, J2) "
        "and the mounting holes. Q1, Q3, Q4, Q5 and U15, like every other part on this committed board, are still "
        "parked below the outline, waiting for the placer to put them on the board.",
        "Drawn from KiCad's copper and outline export of drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb.",
    ], out)
    raw.unlink()
    return out


def main():
    pads_doc = json.loads(Path(sys.argv[1]).read_text())
    drc = json.loads(Path(sys.argv[2]).read_text())
    base = Path(sys.argv[3]).read_text()
    over = Path(sys.argv[4]).read_text()
    out_dir = Path(sys.argv[5])
    gaps, rings, holes = load_findings(drc)
    made = []
    for ref, cfg in PARTS.items():
        if not any(r == ref for (r, _) in gaps) and not any(k[0] == ref for k in rings):
            raise SystemExit(f"DRC reports nothing for {ref}: the report or the board is not the one this script expects")
        svg = part_svg(ref, cfg, pads_doc["pads"], gaps, rings, base)
        src = out_dir / f"{ref}.svg.tmp"
        src.write_text(svg)
        raw = out_dir / f"{ref}.raw.png"
        run(["rsvg-convert", "-b", "white", "-o", str(raw), str(src)])
        src.unlink()
        out = out_dir / f"{ref.lower()}.png"
        caption(raw, cfg["title"], notes(ref, cfg, gaps, rings, holes, pads_doc["pads"]), out)
        raw.unlink()
        made.append(out)
    q = [out_dir / f"q{n}.png" for n in (1, 3, 4, 5)]
    tr = out_dir / "transistors-q1-q3-q4-q5.png"
    run(["magick", "montage", *map(str, q), "-tile", "2x2", "-geometry", "+20+20", "-background", "white", str(tr)])
    for p in q:
        p.unlink()
    made = [m for m in made if m not in q] + [tr]
    made.append(overview(pads_doc, over, out_dir))
    for m in made:
        print(m)


if __name__ == "__main__":
    main()
