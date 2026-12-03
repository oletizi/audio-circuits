"""Draw the measurement request put to the owner for plan 2 (the layout).

Not to scale. The repository holds no outline, USB-port or debug-connector position for the Daisy Seed,
and the spec forbids a remembered drawing ("the layout uses the fitted Seed's measured connector and
debug-connection positions, never a remembered drawing"), so every box here is a placeholder labelled with
a letter for the owner to measure. Run: python3 -I docs/h7-seed-prototype/measure-seed.py, then
rsvg-convert -w 1800 docs/h7-seed-prototype/measure-seed.svg -o docs/h7-seed-prototype/measure-seed.png
"""
import pathlib

OUT = pathlib.Path(__file__).with_name("measure-seed.svg")
W, H = 1000, 640
parts = []


def add(s):
    parts.append(s)


def text(x, y, s, size=15, weight="normal", anchor="start", fill="#111"):
    s = s.replace("&", "&amp;").replace("<", "&lt;")
    add(f'<text x="{x}" y="{y}" font-family="Helvetica, Arial, sans-serif" font-size="{size}" '
        f'font-weight="{weight}" text-anchor="{anchor}" fill="{fill}">{s}</text>')


def tag(x, y, letter):
    add(f'<circle cx="{x}" cy="{y}" r="13" fill="#c0392b"/>')
    text(x, y + 5, letter, size=15, weight="bold", anchor="middle", fill="#fff")


add(f'<rect width="{W}" height="{H}" fill="#ffffff"/>')
text(30, 38, "The Daisy Seed, seen from above (the side with the chips), USB end on the left. Not to scale.", 18, "bold")

# Seed board
bx, by, bw, bh = 120, 110, 620, 200
add(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="6" fill="#2e6b3a" stroke="#123" stroke-width="2"/>')
# pin rows
pitch = (bw - 80) / 19
for row, py in (("top", by + 22), ("bottom", by + bh - 22)):
    for i in range(20):
        px = bx + 40 + i * pitch
        add(f'<circle cx="{px:.1f}" cy="{py}" r="5" fill="#e8c35a" stroke="#6b5310"/>')
text(bx + 40, by + 52, "pin 1", 13, "bold", "middle", "#fff")
add(f'<circle cx="{bx + 40}" cy="{by + 22}" r="9" fill="none" stroke="#fff" stroke-width="2"/>')
text(bx + bw / 2, by + bh / 2 + 5, "Seed", 22, "bold", "middle", "#fff")

# USB connector at left end
ux, uy, uw, uh = bx - 34, by + bh / 2 - 26, 60, 52
add(f'<rect x="{ux}" y="{uy}" width="{uw}" height="{uh}" fill="#b8bcc2" stroke="#333" stroke-width="2"/>')
text(ux + uw / 2, uy + uh / 2 + 5, "USB", 13, "bold", "middle")

# debug connector, position unknown
dx, dy = bx + bw - 150, by + 70
add(f'<rect x="{dx}" y="{dy}" width="90" height="60" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 4"/>')
text(dx + 45, dy + 26, "debug", 13, "bold", "middle", "#fff")
text(dx + 45, dy + 44, "connector?", 13, "bold", "middle", "#fff")

# dimension lines for A
add(f'<line x1="{bx}" y1="{by - 30}" x2="{bx + bw}" y2="{by - 30}" stroke="#c0392b" stroke-width="2"/>')
add(f'<line x1="{bx + bw + 30}" y1="{by}" x2="{bx + bw + 30}" y2="{by + bh}" stroke="#c0392b" stroke-width="2"/>')
tag(bx + bw / 2, by - 30, "A")
tag(bx + bw + 30, by + bh / 2, "A")
# B: pin 1 to the two edges
add(f'<line x1="{bx}" y1="{by + 22}" x2="{bx + 40}" y2="{by + 22}" stroke="#f1c40f" stroke-width="3"/>')
add(f'<line x1="{bx + 40}" y1="{by}" x2="{bx + 40}" y2="{by + 22}" stroke="#f1c40f" stroke-width="3"/>')
tag(bx + 70, by - 2, "B")
tag(ux - 20, uy - 14, "C")
tag(dx + 110, dy - 8, "D")

# side view
sy = 380
text(30, sy, "The Seed from the side, sitting in its sockets on our board", 16, "bold")
add(f'<rect x="{bx}" y="{sy + 30}" width="{bw}" height="10" fill="#2e6b3a"/>')
add(f'<rect x="{bx - 34}" y="{sy + 14}" width="60" height="16" fill="#b8bcc2" stroke="#333"/>')
add(f'<rect x="{bx + 20}" y="{sy + 40}" width="{bw - 40}" height="12" fill="#222"/>')
for i in range(20):
    px = bx + 40 + i * pitch
    add(f'<line x1="{px:.1f}" y1="{sy + 52}" x2="{px:.1f}" y2="{sy + 70}" stroke="#e8c35a" stroke-width="3"/>')
text(bx + bw + 20, sy + 50, "black plastic on the Seed's pins", 13)
tag(bx + bw - 5, sy + 46, "F")
tag(bx + 200, sy + 64, "E")
text(bx + 220, sy + 68, "anything on this (bottom) side?", 13)

# list
ly = 500
items = [
    "A  The board's length and width.",
    "B  From the centre of pin 1 to the USB-end edge, and to the nearest long edge.",
    "C  The USB socket: micro-USB or USB-C; how far it sticks out past the edge; how high it sits.",
    "D  The debug connector: what it looks like, where it is from pin 1, which side, which way the cable leaves.",
    "E  Anything fitted on the bottom side.   F  Height of the black plastic strip on the pins.",
    "G  The USB cable and ST-Link plugs you will use: length and width of the plug body, straight or right-angle.",
    "H  Your 1590BB box: thickness of a side wall and of the back wall.     I  The revision printed on the Seed.",
]
for i, s in enumerate(items):
    text(30, ly + i * 20, s, 14)

OUT.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
               + "".join(parts) + "</svg>\n")
print(OUT)
