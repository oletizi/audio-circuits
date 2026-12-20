import math, re, sys

pcb = open(sys.argv[1]).read()
tmpl = sys.argv[2]


def world(ox, oy, rot, lx, ly):
    t = math.radians(rot)
    return ox + lx * math.cos(t) + ly * math.sin(t), oy - lx * math.sin(t) + ly * math.cos(t)


parts = {}
for m in re.finditer(r'\n\t\(footprint "([^"]+)"', pcb):
    start = m.start()
    nxt = pcb.find('\n\t(footprint "', start + 5)
    block = pcb[start: nxt if nxt > 0 else len(pcb)]
    ref = dict(re.findall(r'\(property "([^"]+)" "([^"]*)"', block)).get('Reference', '')
    if not re.match(r'^(POT\d|SW\d|LED\d|J[2459]|FS\d)$', ref):
        continue
    at = re.search(r'\n\t\t\(at ([-\d.]+) ([-\d.]+)(?: ([-\d.]+))?\)', block)
    ox, oy, rot = float(at.group(1)), float(at.group(2)), float(at.group(3) or 0)
    circles = []
    for c in re.finditer(r'\(fp_circle\s*\(center ([-\d.]+) ([-\d.]+)\)\s*\(end ([-\d.]+) ([-\d.]+)\)', block):
        cx, cy, ex, ey = map(float, c.groups())
        circles.append((math.hypot(ex - cx, ey - cy), cx, cy))
    pads = [(float(a), float(b)) for a, b in re.findall(r'\(pad "[^"]*" \w+ \w+\s*\(at ([-\d.]+) ([-\d.]+)', block)]
    if circles:
        r, lx, ly = max(circles)
        how = f'circle r{r:.2f}'
    else:
        lx = sum(p[0] for p in pads) / len(pads)
        ly = sum(p[1] for p in pads) / len(pads)
        how = 'pad centroid'
    wx, wy = world(ox, oy, rot, lx, ly)
    parts[ref] = (wx, wy, how)

holes = []
for line in open(tmpl):
    f = line.split()
    if len(f) == 4:
        holes.append((len(holes) + 1, f[0], float(f[1]), float(f[2]), float(f[3])))

face = [h for h in holes if h[1] == 'A']
pot_holes = [h for h in face if h[2] == 8.0]
hcx = sum(h[3] for h in pot_holes) / len(pot_holes)
hcy = sum(h[4] for h in pot_holes) / len(pot_holes)
pots = [parts[f'POT{i}'] for i in range(1, 7)]
bcx = sum(p[0] for p in pots) / 6
bcy = sum(p[1] for p in pots) / 6

print(f'aligned on pot centroid: board ({bcx:.3f},{bcy:.3f}) = template ({hcx:.3f},{hcy:.3f}); board y flipped')
print('part    board->template xy        how            nearest face hole              offset')
for ref in sorted(parts):
    wx, wy, how = parts[ref]
    tx, ty = wx - bcx + hcx, -(wy - bcy) + hcy
    best = min(face, key=lambda h: math.hypot(h[3] - tx, h[4] - ty))
    d = math.hypot(best[3] - tx, best[4] - ty)
    print(f'{ref:6} ({tx:8.3f},{ty:8.3f})  {how:14} hole {best[0]:2} d{best[2]:5} ({best[3]:7.3f},{best[4]:7.3f})  {d:6.3f}')
print('\nside holes (C, E) y vs jack y in template frame:')
for h in holes:
    if h[1] in 'CE':
        print(h)
