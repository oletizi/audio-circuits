"""Room for a widened body at C13/C14 on boards/pt2399-core/pt2399-core.perfboard.vrt.

Input: the text of `veroroute --dump-board <vrt>` (argv[1]) and the KiCad footprint library dir (argv[2]).
Every part's body is a rectangle centred on its pins' centroid, oriented along its pin1->pin2 axis, sized from
its KiCad footprint's F.Fab outline (extent along and across that axis, measured from the pads' centroid in the
footprint's own frame). C13 and C14 are then given a candidate body of length L (along the lead axis) by
thickness T (across), and L is raised until a body meets another part's body or the other candidate.
Hole pitch 2.54 mm. The search stops at 20 mm; "limited by None" means nothing met within that.

Known overstatement, which only ever LOWERS the room it reports: R_Axial_DIN0207's F.Fab carries its lead lines
from pad to body, so a resistor's body here is 10.16 mm long, not 6.3 mm. No resistor is the nearest neighbour of
C13 or C14, so it does not move the figure.
Not measured: the stock's own edge (C14 sits on the last hole column); the h7 method reports an edge only for
information too.

Usage: veroroute --dump-board boards/pt2399-core/pt2399-core.perfboard.vrt > dump.txt
       python3 -I pt2399-core-allowance-measure.py dump.txt <KiCad footprints dir>
"""
import math
import re
import sys

PITCH = 2.54
FOOTPRINTS = {
    "C_Disc_D5.0mm_W2.5mm_P2.50mm": "Capacitor_THT.pretty",
    "CP_Radial_D5.0mm_P2.00mm": "Capacitor_THT.pretty",
    "CP_Radial_D5.0mm_P2.50mm": "Capacitor_THT.pretty",
    "CP_Radial_D6.3mm_P2.50mm": "Capacitor_THT.pretty",
    "R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal": "Resistor_THT.pretty",
    "DIP-16_W7.62mm": "Package_DIP.pretty",
    "PinHeader_1x05_P2.54mm_Vertical": "Connector_PinHeader_2.54mm.pretty",
}
DISC = "C_Disc_D5.0mm_W2.5mm_P2.50mm"
BY_REF = {"C2": "CP_Radial_D5.0mm_P2.00mm", "C3": "CP_Radial_D6.3mm_P2.50mm",
          "C7": "CP_Radial_D5.0mm_P2.50mm", "C10": "CP_Radial_D5.0mm_P2.50mm",
          "J1": "PinHeader_1x05_P2.54mm_Vertical", "U1": "DIP-16_W7.62mm"}
for n in (1, 4, 5, 6, 8, 9, 11, 12, 13, 14):
    BY_REF[f"C{n}"] = DISC
for n in range(1, 9):
    BY_REF[f"R{n}"] = "R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"
TARGETS = ("C13", "C14")


def top_level(text):
    """The footprint's direct children as (head, full text), by paren depth (no quoted parens in these files' graphics)."""
    out, depth, start = [], 0, None
    for i, ch in enumerate(text):
        if ch == "(":
            depth += 1
            if depth == 2:
                start = i
        elif ch == ")":
            if depth == 2 and start is not None:
                chunk = text[start:i + 1]
                out.append((re.match(r"\((\w+)", chunk).group(1), chunk))
            depth -= 1
    return out


def footprint_body(libdir, name):
    text = open(f"{libdir}/{FOOTPRINTS[name]}/{name}.kicad_mod").read()
    pads = {}
    for m in re.finditer(r'\(pad "(\d+)" thru_hole \w+\s*\(at ([-\d.]+) ([-\d.]+)', text):
        pads[m.group(1)] = (float(m.group(2)), float(m.group(3)))
    pts = []
    # Walk each top-level fp_* graphic on F.Fab and collect its geometry points.
    for kind, body in top_level(text):
        if kind not in ("fp_line", "fp_rect", "fp_circle", "fp_poly", "fp_arc") or '(layer "F.Fab")' not in body:
            continue
        xy = [(float(a), float(b)) for a, b in re.findall(r'\((?:start|end|center|mid|xy) ([-\d.]+) ([-\d.]+)\)', body)]
        if kind == "fp_circle":
            c = [float(v) for v in re.search(r'\(center ([-\d.]+) ([-\d.]+)\)', body).groups()]
            e = [float(v) for v in re.search(r'\(end ([-\d.]+) ([-\d.]+)\)', body).groups()]
            r = math.hypot(e[0] - c[0], e[1] - c[1])
            xy = [(c[0] - r, c[1] - r), (c[0] + r, c[1] + r), (c[0] - r, c[1] + r), (c[0] + r, c[1] - r)]
        pts.extend(xy)
    if not pts or "1" not in pads or "2" not in pads:
        raise SystemExit(f"{name}: no F.Fab outline or no pads 1 and 2; its body cannot be read")
    cx = sum(p[0] for p in pads.values()) / len(pads)
    cy = sum(p[1] for p in pads.values()) / len(pads)
    a, b = pads["1"], pads["2"]
    span = math.hypot(b[0] - a[0], b[1] - a[1])
    ux, uy = (b[0] - a[0]) / span, (b[1] - a[1]) / span
    along = max(abs((x - cx) * ux + (y - cy) * uy) for x, y in pts)
    across = max(abs(-(x - cx) * uy + (y - cy) * ux) for x, y in pts)
    return 2 * along, 2 * across


def parse_pins(dump):
    pins = {}
    for line in dump.splitlines():
        m = re.match(r"PIN (\S+) (\S+) AT (\d+),(\d+)$", line)
        if m:
            pins.setdefault(m.group(1), {})[m.group(2)] = (int(m.group(3)) * PITCH, int(m.group(4)) * PITCH)
    return pins


def rect(pins, length, thickness):
    cx = sum(p[0] for p in pins.values()) / len(pins)
    cy = sum(p[1] for p in pins.values()) / len(pins)
    a, b = pins["1"], pins["2"]
    span = math.hypot(b[0] - a[0], b[1] - a[1])
    ux, uy = (b[0] - a[0]) / span, (b[1] - a[1]) / span
    return (cx, cy, ux, uy, length / 2, thickness / 2)


def corners(r):
    cx, cy, ux, uy, hl, ht = r
    vx, vy = -uy, ux
    return [(cx + sx * hl * ux + sy * ht * vx, cy + sx * hl * uy + sy * ht * vy)
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def separated(r1, r2):
    """Separating-axis test for two oriented rectangles; True when they do not overlap (touching counts as meeting)."""
    c1, c2 = corners(r1), corners(r2)
    for r in (r1, r2):
        for ax in ((r[2], r[3]), (-r[3], r[2])):
            p1 = [x * ax[0] + y * ax[1] for x, y in c1]
            p2 = [x * ax[0] + y * ax[1] for x, y in c2]
            if max(p1) < min(p2) - 1e-9 or max(p2) < min(p1) - 1e-9:
                return True
    return False


def gap(r1, r2):
    """Least distance between two rectangles that do not overlap (axis-aligned here: every part is at 0 or 90 deg)."""
    c1, c2 = corners(r1), corners(r2)
    xs1, ys1 = [p[0] for p in c1], [p[1] for p in c1]
    xs2, ys2 = [p[0] for p in c2], [p[1] for p in c2]
    dx = max(0.0, max(min(xs1), min(xs2)) - min(max(xs1), max(xs2)))
    dy = max(0.0, max(min(ys1), min(ys2)) - min(max(ys1), max(ys2)))
    return math.hypot(dx, dy)


def main():
    dump = open(sys.argv[1]).read()
    libdir = sys.argv[2]
    pins = parse_pins(dump)
    if set(pins) != set(BY_REF):
        raise SystemExit(f"parts in dump {sorted(pins)} differ from the footprint map {sorted(BY_REF)}")
    for name in sorted(set(BY_REF.values())):
        print(f"footprint {name}: F.Fab body {footprint_body(libdir, name)[0]:.3f} along x {footprint_body(libdir, name)[1]:.3f} across")
    others = {ref: rect(p, *footprint_body(libdir, BY_REF[ref])) for ref, p in pins.items() if ref not in TARGETS}
    for ref in TARGETS:
        print(f"{ref} pins {pins[ref]}")

    def room(thickness, solo):
        """Largest L that keeps every target body clear; solo=True widens one target with the other at its footprint body."""
        results = {}
        for ref in TARGETS:
            lo, hi = 0.0, 20.0
            for _ in range(60):
                mid = (lo + hi) / 2
                bodies = {ref: rect(pins[ref], mid, thickness)}
                for other in TARGETS:
                    if other != ref:
                        bodies[other] = (rect(pins[other], *footprint_body(libdir, DISC)) if solo
                                         else rect(pins[other], mid, thickness))
                ok = all(separated(bodies[ref], r) for o, r in others.items()) and all(
                    separated(bodies[ref], bodies[o]) for o in bodies if o != ref)
                lo, hi = (mid, hi) if ok else (lo, mid)
            limiter = None
            bodies = {ref: rect(pins[ref], hi + 1e-6, thickness)}
            for other in TARGETS:
                if other != ref:
                    bodies[other] = (rect(pins[other], *footprint_body(libdir, DISC)) if solo
                                     else rect(pins[other], hi + 1e-6, thickness))
            for o, r in list(others.items()) + [(o, bodies[o]) for o in bodies if o != ref]:
                if not separated(bodies[ref], r):
                    limiter = o
            results[ref] = (lo, limiter)
        return results

    for thickness, solo, label in ((3.5, False, "both at T 3.50 (FG16)"), (3.5, True, "one at T 3.50, other at footprint body"),
                                   (2.5, False, "both at T 2.50 (footprint W)")):
        for ref, (length, limiter) in room(thickness, solo).items():
            print(f"room {label}: {ref} L max {length:.3f} mm, limited by {limiter}")

    fg = {ref: rect(pins[ref], 5.5, 3.5) for ref in TARGETS}
    for ref in TARGETS:
        near = sorted((gap(fg[ref], r), o) for o, r in others.items())[:3]
        mate = [o for o in TARGETS if o != ref][0]
        status = "clear" if separated(fg[ref], fg[mate]) else "OVERLAP"
        print(f"{ref} at FG16 5.50 x 3.50: nearest other bodies " + ", ".join(f"{o} {g:.3f}" for g, o in near)
              + f"; FG16 {mate} {status}")
        print(f"  {ref} body corners {[(round(x, 3), round(y, 3)) for x, y in corners(fg[ref])]}")


main()
