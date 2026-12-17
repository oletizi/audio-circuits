import json, collections
R = collections.defaultdict(dict)
for l in open('results.jsonl'):
    r = json.loads(l); R[r['key']][r['board']] = r['best']
for l in open('seed.txt'):
    k, j = l.split(' ', 1); j = json.loads(j); R[k[1:-5]]['seed'] = [j['W'], j['D']]
ROWS = [('N', '1. In line along the north edge'), ('P', '2. Parallel: digital socket along the north edge, audio socket behind it'),
        ('DV40', '3. Diagonal on the side edges: audio socket west at the north, digital socket east reaching the south'),
        ('DH46', '4. The diagonal turned: digital socket along the north edge, audio socket along the south at the west')]
BOARDS = ['power', 'bypass', 'audio-in', 'audio-out', 'io', 'seed']
S = 1.32; CW = 129.5 * S + 22; RH = 106 * S + 80
out = []
def T(x, y, s, size=12, w=400, fill='#222'):
    out.append(f'<text x="{x:.1f}" y="{y:.1f}" font-family="Helvetica,Arial" font-size="{size}" font-weight="{w}" fill="{fill}">{s}</text>')
def rect(ox, oy, r, attrs):
    out.append(f'<rect x="{ox + r[0] * S:.1f}" y="{oy + r[1] * S:.1f}" width="{(r[2] - r[0]) * S:.1f}" height="{(r[3] - r[1]) * S:.1f}" {attrs}/>')
def board(k, b, ox, oy):
    g = json.load(open(f'g{k}.json')); w, d = R[k][b]
    out.append(f'<rect x="{ox}" y="{oy}" width="{129.5 * S:.1f}" height="{106 * S:.1f}" fill="none" stroke="#ccc" stroke-dasharray="4 3"/>')
    T(ox, oy - 6, f'{b}  {w:.0f} x {d:.0f}', 12, 700)
    rect(ox, oy, [0, 0, w, d], 'fill="#f6efdc" stroke="#5a4a1a" stroke-width="1.6"')
    j38, j39 = g['obs']
    rect(ox, oy, j38, 'fill="#5b9bd5" stroke="#1f4e79" stroke-width="0.8"')
    rect(ox, oy, j39, 'fill="#9e9e9e" stroke="#444" stroke-width="0.8"')
    for h in g['holes']:
        out.append(f'<circle cx="{ox + h[0] * S:.1f}" cy="{oy + h[1] * S:.1f}" r="{3.5 * S:.1f}" fill="#e8a0a0" stroke="#c0392b"/>')
W = 6 * CW + 40; H = 4 * RH + 130
for i, (k, title) in enumerate(ROWS):
    oy = 30 + i * RH; tot = sum(a * b for a, b in R[k].values())
    T(20, oy + 12, f'{title}   (total area {tot:,.0f} mm²)', 15, 700)
    for j, b in enumerate(BOARDS): board(k, b, 20 + j * CW, oy + 44)
y = H - 70
out.append(f'<rect x="20" y="{y - 11}" width="14" height="11" fill="#5b9bd5" stroke="#1f4e79"/>'); T(40, y, 'blue: J38, the audio socket (2 x 14).   grey: J39, the digital socket (2 x 32).', 13)
out.append(f'<circle cx="27" cy="{y + 17}" r="6" fill="#e8a0a0" stroke="#c0392b"/>'); T(40, y + 22, 'red: the four standoff holes with washer keep-outs (pairs at depths 14 and 40).  dashed: the most the panel allows, 129.5 x 106.  Sizes in mm, width x depth.', 13)
T(40, y + 44, 'Each row is the least total area found for that arrangement. Every part packed in one zone per board, so each size is a lower bound.', 13)
open('arrangements.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{H:.0f}"><rect width="100%" height="100%" fill="white"/>' + ''.join(out) + '</svg>')
print(int(W), int(H))
