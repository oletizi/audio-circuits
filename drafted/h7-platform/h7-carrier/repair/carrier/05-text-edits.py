"""The carrier page's direct text edits - what akcli 0.22.0 has no operation for.

Grown from the flat page's `flat/03-text-edits.py`. Every part's fields are the flat page's and are
not touched (no part moved; R7's Value text is the model's, set by op-list 01).

1. WIRE STROKE. akcli's add_wire writes `(stroke (width 0) (type default))`. Each wire takes the
   stroke copperhead drew its net in on the flat page's draft (`flat/net_strokes.json`, the record
   the flat page was restroked from), found through the net 02-wire.py drew it for (its sidecar).
   Refuses a wire the sidecar does not name, and a net with no stroke there.
2. THE GROUP RECTANGLE, resized to the content (TOOLING.md repair class 8), which now reaches the
   page's west edge (GND), its top (VBUS) and east of the breakouts (GND, VBUS).
3. THE CAPTION: its text becomes the model's caption for this page (`PAGE_GROUPS`,
   `circuits/h7-platform/carrier-board.ts`: "H7 bring-up carrier, cut one", the text the block's
   intent carries), and it moves with the rectangle.

usage: python3 05-text-edits.py <sheet.kicad_sch> <02-wire.nets.json>
"""
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
if len(sys.argv) != 3:
    raise SystemExit("usage: python3 05-text-edits.py <sheet> <02-wire.nets.json>")
path = pathlib.Path(sys.argv[1])
segs = json.loads(pathlib.Path(sys.argv[2]).read_text())
strokes = json.loads((HERE / "flat" / "net_strokes.json").read_text())
src = path.read_text()
MIL = 0.0254


def mm(v):
    return f"{round(v * MIL, 4):g}"


# 1. Wire strokes ---------------------------------------------------------------------------
NEW_STROKE = "(stroke (width 0) (type default))"
want = {}
for x1, y1, x2, y2, net in segs:
    if net not in strokes:
        raise SystemExit(f"05-text-edits: net {net} has no stroke in flat/net_strokes.json")
    want[frozenset({(mm(x1), mm(y1)), (mm(x2), mm(y2))})] = strokes[net]
wire_re = re.compile(r'\(wire \(pts \(xy ([-\d.]+) ([-\d.]+)\) \(xy ([-\d.]+) ([-\d.]+)\)\) '
                     + re.escape(NEW_STROKE))
done = 0


def restroke(m):
    global done
    key = frozenset({(f"{float(m.group(1)):g}", f"{float(m.group(2)):g}"),
                     (f"{float(m.group(3)):g}", f"{float(m.group(4)):g}")})
    if key not in want:
        raise SystemExit(f"05-text-edits: wire {m.group(0)} is not in the 02 sidecar")
    done += 1
    return m.group(0).replace(NEW_STROKE, want[key])


src = wire_re.sub(restroke, src)
if done != len(segs) or src.count("(wire") != len(segs):
    raise SystemExit(f"05-text-edits: restroked {done} wires, the sidecar has {len(segs)}, "
                     f"the sheet has {src.count('(wire')} '(wire' tokens")
print(f"wire strokes: {done}")

# 2. Group rectangle ------------------------------------------------------------------------
RECT = (13.97, 15.24, 261.62, 170.18)
rect_re = re.compile(r'\(rectangle \(start [-\d.]+ [-\d.]+\) \(end [-\d.]+ [-\d.]+\)\n'
                     r'\t\t\(stroke \(width 0\.3\) \(type dash\)')
if len(rect_re.findall(src)) != 1:
    raise SystemExit("05-text-edits: expected exactly one group rectangle in copperhead's form")
src = rect_re.sub(f'(rectangle (start {RECT[0]:g} {RECT[1]:g}) (end {RECT[2]:g} {RECT[3]:g})\n'
                  '\t\t(stroke (width 0.3) (type dash)', src)
print(f"group rectangle: {RECT}")

# 3. Caption --------------------------------------------------------------------------------
CAPTION = "H7 bring-up carrier, cut one"
cap_re = re.compile(r'\(text "H7 bring-up carrier" \(at [-\d.]+ [-\d.]+ 0\)')
if len(cap_re.findall(src)) != 1:
    raise SystemExit("05-text-edits: expected exactly one group caption, the flat page's")
src = cap_re.sub(f'(text "{CAPTION}" (at {RECT[0] + 2:g} {RECT[1] + 2:g} 0)', src)
print(f"caption: {CAPTION}")

path.write_text(src)
