"""Turn the copperhead draft of the VCO current drive into the committed page, and WRITE the op-lists
it applies into this directory so they are committed with it (TOOLING.md step 5.5).

The steps, in order, each refusing loudly rather than carrying on:

1. `01-place.json` - delete every wire, label, junction and no-connect copperhead drew and every
   power symbol this page does not keep, then move and orient what is left (`opgen.place_ops`).
   `akcli plan` first, then `akcli draw --apply`. **`--apply` is not optional and its absence is
   silent** (TOOLING.md step 4): without it akcli exits 0 having written nothing.
2. `draughting/pages/pins.py` - every placed pin's position, read from akcli and cross-checked
   against the sheet's own `lib_symbols`. The absolute coordinates of `akcli pins` are wrong
   (TOOLING.md step 4); this is the committed query that is not.
3. `02-wire.json` - the wires, junctions, no-connects, the two port labels and the title
   block (`opgen.Wiring`, driven by `layout.wire`). Applied the same way.
4. The direct text edits akcli 0.22.0 has no operation for: each wire's stroke, taken from the net
   copperhead drew it in on the DRAFT (`draughting/pages/net_strokes.py`); every Reference and
   Value restated as a literal; and the group rectangle and its caption.

usage: python3 repair.py <draft.kicad_sch> [<out.kicad_sch>]
   with no second argument it repairs the draft in place.
"""
import json
import pathlib
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[3]
AKCLI = ROOT / "draughting" / "venv-akcli" / "bin" / "akcli"
sys.path.insert(0, str(HERE))
import layout  # noqa: E402
import opgen  # noqa: E402

if not 2 <= len(sys.argv) <= 3:
    raise SystemExit("usage: python3 repair.py <draft.kicad_sch> [<out.kicad_sch>]")
draft = pathlib.Path(sys.argv[1]).resolve()
if not draft.is_file():
    raise SystemExit(f"repair: {draft} does not exist")
sheet = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) == 3 else draft
if sheet != draft:
    shutil.copyfile(draft, sheet)


def run(args):
    r = subprocess.run([str(a) for a in args], capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f"repair: {' '.join(str(a) for a in args)} exited {r.returncode}\n"
                         f"{r.stdout}\n{r.stderr}")
    return r.stdout


def apply(op_path):
    """Dry-run, then WRITE. `akcli draw --ops` without `--apply` exits 0 having written nothing."""
    run([AKCLI, "plan", sheet, "--ops", op_path])
    out = run([AKCLI, "draw", sheet, "--ops", op_path, "--apply"])
    print(f"applied {op_path.name}: {out.strip().splitlines()[-1] if out.strip() else 'no output'}")


# Copperhead's per-net wire strokes, read off the DRAFT before anything is deleted.
strokes = json.loads(run(["python3", ROOT / "draughting" / "pages" / "net_strokes.py", draft]))
for net, stroke in layout.UNDRAWN_STROKES.items():
    if net in strokes:
        raise SystemExit(f"repair: layout.UNDRAWN_STROKES names {net}, which the draft does draw")
    strokes[net] = stroke

# 0. UN-MIRROR the multi-unit instances copperhead mirrored, before akcli sees the sheet: there is
#    no akcli operation that reaches one unit of a multi-unit part. See layout.UNMIRROR_UNITS.
src, n = opgen.unmirror_units(sheet.read_text(), layout.UNMIRROR_UNITS)
sheet.write_text(src)
print(f"un-mirrored {n} unit instance(s): {', '.join(layout.UNMIRROR_UNITS)}")

# 1. place
place_path = HERE / "01-place.json"
place_path.write_text(opgen.place_ops(str(sheet), layout))
apply(place_path)

# 2. pins
pins_path = HERE / "pins.json"
pins_path.write_text(run(["python3", ROOT / "draughting" / "pages" / "pins.py", sheet]))

# 3. wire
intent_path = HERE / "intent.json"
if not intent_path.is_file():
    raise SystemExit(f"repair: {intent_path} is missing - it is the intent the draft was made from, "
                     "copied here by replay.sh, and every wire end is checked against it")
# The FULL intent - `drawingIntent()`'s own output, written by draft.ts in the same run - is passed
# as well as the draft intent. It is what binds a WITHHELD net's name and pin to the circuit model,
# and nothing else in this repair did: see opgen.Wiring._check_withheld for the measurement.
full_intent_path = ROOT / "build" / "draw" / f"{HERE.parent.name}.intent.json"
w = opgen.Wiring(pins_path, intent_path, layout.EXTRA_PINS, layout.LABEL_NETS, full_intent_path)
layout.wire(w)
wire_path = HERE / "02-wire.json"
wire_path.write_text(w.op_list(sheet.name, layout.TITLE, layout.DATE, layout.REV, layout.COMMENT1,
                               HERE / "02-wire.nets.json"))
apply(wire_path)

# 4. the text edits
src = sheet.read_text()
segs = json.loads((HERE / "02-wire.nets.json").read_text())
src, n = opgen.restroke(src, segs, strokes)
print(f"wire strokes: {n}")
src, n = opgen.set_fields(src, layout)
print(f"fields: {n} symbols")
src = opgen.set_rect(src, layout.RECT)
print(f"group rectangle: {layout.RECT}")
sheet.write_text(src)
print(f"sheet: {sheet}")
print(run(["shasum", "-a", "256", sheet]).strip())
