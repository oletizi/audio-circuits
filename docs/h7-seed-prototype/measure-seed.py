"""Draw the measurement request put to the owner for plan 2 (the layout), and the readings taken from the
owner's photos.

Not to scale. The repository held no outline, USB-port or debug-connector position for the Daisy Seed, and
the spec forbids a remembered drawing ("the layout uses the fitted Seed's measured connector and
debug-connection positions, never a remembered drawing"), so every box is a placeholder labelled with a
letter. `measure-seed.svg` is the request; `measure-seed-readings.svg` carries the controller's reading of
each photo in `seed-photos/` (see seed-measurements.md), sent back to the owner to confirm.

Run: python3 -I docs/h7-seed-prototype/measure-seed.py, then rsvg-convert -w 1800 each .svg to .png.
"""
import pathlib

HERE = pathlib.Path(__file__).parent
W, H = 1000, 660

# The controller's readings of the owner's photos (seed-measurements.md); None = not measured yet.
READINGS = {
    "A": "51.51 long x 18.01 wide (photos 7, 4)",
    "B": "1.43 to the USB-end edge, 1.43 to the long edge (photos 6, 5)",
    "C": "micro-USB, sticks out 0.98 past the edge (photo 3)",
    "D": "2 x 5 pin header on this side; 15.27 from the USB-end edge to its far side? (photo 1)",
    "E": None,
    "F": None,
    "Dh": "3.56 high above the board? (photo 2)",
    "G": None,
    "H": None,
    "I": "Rev7, Seed 1.2 (printed)",
}


def draw(readings):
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
    title = "The Daisy Seed, seen from above (the side with the chips), USB end on the left. Not to scale."
    text(30, 38, title, 18, "bold")

    bx, by, bw, bh = 120, 110, 620, 200
    add(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="6" fill="#2e6b3a" stroke="#123" stroke-width="2"/>')
    pitch = (bw - 80) / 19
    for py in (by + 22, by + bh - 22):
        for i in range(20):
            px = bx + 40 + i * pitch
            add(f'<circle cx="{px:.1f}" cy="{py}" r="5" fill="#e8c35a" stroke="#6b5310"/>')
    # The request (as sent) put pin 1 top-left; the owner's photos show "1" printed bottom-left with the
    # chips up and the USB end on the left, so the readings drawing puts it there.
    p1y = by + bh - 22 if readings is not None else by + 22
    text(bx + 40, p1y - 18 if readings is not None else p1y + 30, "pin 1", 13, "bold", "middle", "#fff")
    add(f'<circle cx="{bx + 40}" cy="{p1y}" r="9" fill="none" stroke="#fff" stroke-width="2"/>')
    text(bx + bw / 2, by + bh / 2 + 5, "Seed", 22, "bold", "middle", "#fff")

    ux, uy, uw, uh = bx - 34, by + bh / 2 - 26, 60, 52
    add(f'<rect x="{ux}" y="{uy}" width="{uw}" height="{uh}" fill="#b8bcc2" stroke="#333" stroke-width="2"/>')
    text(ux + uw / 2, uy + uh / 2 + 5, "USB", 13, "bold", "middle")

    known = readings is not None
    dx, dy = (bx + 110, by + 70) if known else (bx + bw - 150, by + 70)
    dash = "" if known else ' stroke-dasharray="6 4"'
    add(f'<rect x="{dx}" y="{dy}" width="90" height="60" fill="none" stroke="#fff" stroke-width="2"{dash}/>')
    text(dx + 45, dy + 26, "debug", 13, "bold", "middle", "#fff")
    text(dx + 45, dy + 44, "header" if known else "connector?", 13, "bold", "middle", "#fff")

    add(f'<line x1="{bx}" y1="{by - 30}" x2="{bx + bw}" y2="{by - 30}" stroke="#c0392b" stroke-width="2"/>')
    add(f'<line x1="{bx + bw + 30}" y1="{by}" x2="{bx + bw + 30}" y2="{by + bh}" stroke="#c0392b" stroke-width="2"/>')
    tag(bx + bw / 2, by - 30, "A")
    tag(bx + bw + 30, by + bh / 2, "A")
    edge = by + bh if readings is not None else by
    add(f'<line x1="{bx}" y1="{p1y}" x2="{bx + 40}" y2="{p1y}" stroke="#f1c40f" stroke-width="3"/>')
    add(f'<line x1="{bx + 40}" y1="{p1y}" x2="{bx + 40}" y2="{edge}" stroke="#f1c40f" stroke-width="3"/>')
    tag(bx + 70, by + bh + 18 if readings is not None else by - 2, "B")
    tag(ux - 20, uy - 14, "C")
    tag(dx + 110, dy - 8, "D")
    if known:
        add(f'<line x1="{bx}" y1="{dy + 75}" x2="{dx + 90}" y2="{dy + 75}" stroke="#f1c40f" stroke-width="3"/>')

    sy = 390
    text(30, sy, "The Seed from the side, sitting in its sockets on our board", 16, "bold")
    add(f'<rect x="{bx}" y="{sy + 30}" width="{bw}" height="10" fill="#2e6b3a"/>')
    add(f'<rect x="{bx - 34}" y="{sy + 14}" width="60" height="16" fill="#b8bcc2" stroke="#333"/>')
    if known:
        add(f'<rect x="{dx}" y="{sy + 8}" width="60" height="22" fill="#222"/>')
        tag(dx + 80, sy + 14, "D")
    add(f'<rect x="{bx + 20}" y="{sy + 40}" width="{bw - 40}" height="12" fill="#222"/>')
    for i in range(20):
        px = bx + 40 + i * pitch
        add(f'<line x1="{px:.1f}" y1="{sy + 52}" x2="{px:.1f}" y2="{sy + 70}" stroke="#e8c35a" stroke-width="3"/>')
    text(bx + bw + 20, sy + 50, "black plastic on the Seed's pins", 13)
    tag(bx + bw - 5, sy + 46, "F")
    tag(bx + 200, sy + 88, "E")
    text(bx + 220, sy + 92, "anything on this (bottom) side?", 13)

    ly = 510
    if readings is None:
        items = [
            "A  The board's length and width.",
            "B  From the centre of pin 1 to the USB-end edge, and to the nearest long edge.",
            "C  The USB socket: micro-USB or USB-C; how far it sticks out past the edge; how high it sits.",
            "D  The debug connector: what it looks like, where it is from pin 1, which side, which way the cable leaves.",
            "E  Anything fitted on the bottom side.   F  Height of the black plastic strip on the pins.",
            "G  The USB cable and ST-Link plugs you will use: length and width of the plug body, straight or right-angle.",
            "H  Your 1590BB box: thickness of a side wall and of the back wall.     I  The revision printed on the Seed.",
        ]
    else:
        def r(k):
            v = readings[k]
            return v if v is not None else "not measured yet"
        items = [
            "What I read from your photos, in mm (a ? marks a reading I am not sure of):",
            f"A  {r('A')}      B  {r('B')}",
            f"C  {r('C')}      I  {r('I')}",
            f"D  {r('D')};  {r('Dh')}",
            f"E  anything on the bottom side: {r('E')}      F  the black plastic strip: {r('F')}",
            f"G  your USB and ST-Link plugs: {r('G')}      H  your box's side and back wall thickness: {r('H')}",
        ]
    for i, s in enumerate(items):
        text(30, ly + i * 22, s, 14, "bold" if (readings is not None and i == 0) else "normal")

    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">' + "".join(parts) + "</svg>\n"


# measure-seed.svg/.png are the request exactly as sent, from this script at commit cfc2d217; they are not
# rewritten, so the committed request stays the bytes the owner saw. Only the readings are drawn here.
for name, readings in (("measure-seed-readings.svg", READINGS),):
    out = HERE / name
    out.write_text(draw(readings))
    print(out)
