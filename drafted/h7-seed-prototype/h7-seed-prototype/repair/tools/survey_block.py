"""Print what a layout.py author needs about one block draft: each part (ref, unit, libId, value),
each pin's offset from the symbol origin in mils at rotation 0 unmirrored, in SHEET orientation
(x east, y south), with its number, name and type; then the intent's nets and no-connects, and the
ports (from ports.json if given). Read-only; it computes nothing that is committed.

usage: python3 survey_block.py <draft.kicad_sch> <intent.json> [<ports.json>]
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "draughting" / "measure"))
import kicad_sheet  # noqa: E402

sheet = kicad_sheet.read(sys.argv[1])
intent = json.loads(pathlib.Path(sys.argv[2]).read_text())
values = {p["ref"]: p["value"] for p in intent["parts"]}
pins = sheet.lib_pins()
seen = set()
for s in sorted(sheet.symbols(), key=lambda s: (s.ref, s.node.kid("unit").atoms[0] if s.node.kid("unit") else "1")):
    u = s.node.kid("unit")
    unit = int(u.atoms[0]) if u is not None and u.atoms else 1
    own = [p for p in pins.get(s.lib_id, []) if p.unit in (0, unit)]
    desc = " ".join(f"{p.number}({p.name},{p.kind})@{round(p.sx / 0.0254)},{round(-p.sy / 0.0254)}" for p in own)
    print(f"{s.ref}:{unit} {s.lib_id} {values.get(s.ref)} | {desc}")
print("NETS")
for n in intent["nets"]:
    print(f"  {n['name']}: {' '.join(n['pins'])}")
print("NC:", " ".join(intent["noConnect"]))
if len(sys.argv) > 3:
    print("PORTS")
    for p in json.loads(pathlib.Path(sys.argv[3]).read_text()):
        print(f"  {p['name']}: {' '.join(p['pins'])}")
