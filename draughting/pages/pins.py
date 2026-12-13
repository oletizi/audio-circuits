"""Query every placed pin's sheet position (mils) from akcli, after op-list 01 is applied.

Each pin point akcli reports is cross-checked against the sheet's own `lib_symbols` reading
(`draughting/measure/kicad_sheet.py`, which handles rotation but not mirror). Refuses on any
disagreement rather than choosing one.

THE MIRROR IS READ FROM THE INSTANCE, NOT FROM akcli, AND THAT DISTINCTION COST A WRONG DIAGNOSIS.
This file used to take `mirror` from `akcli component --json`, which reports ONE value for the
whole component. A multi-unit part is one akcli component and several sheet instances, and those
instances can carry DIFFERENT mirrors: copperhead drafted the VCO current drive's `U2` with unit 2
mirrored in x and units 1 and 3 unmirrored, and akcli reported `mirror: "none"` for the part. The
check then compared unit 2's unmirrored library positions against akcli's correctly mirrored ones
and refused, naming pins 5 and 6 as "at each other's positions".

**akcli was right and this check was wrong.** With each instance's own mirror applied, all eight of
`U2`'s pins agree exactly. The first repair of that defect added a `--prefer-lib` escape hatch to
take the LIBRARY's answer for named pins, on the theory that akcli had swapped them; that would
have written the WRONG positions into the page and wired an error amplifier's inputs backwards. It
is deleted rather than left as a stub, and this paragraph stands in its place, because the failure
worth recording is not the off-by-a-mirror - it is that a guard firing was read as evidence about
the tool it guards rather than about the guard.

What this file reports has always been akcli's numbers; the library reading only ever gated them.
So the old defect was a FALSE REFUSAL and never a wrong answer - except through `--prefer-lib`,
which existed for about an hour and was used on no committed page.

usage: python3 pins.py <sheet.kicad_sch>   -> JSON {ref: {pin_number: [x_mil, y_mil]}} on stdout
"""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
AKCLI = ROOT / "draughting" / "venv-akcli" / "bin" / "akcli"
sys.path.insert(0, str(ROOT / "draughting" / "measure"))
import kicad_sheet  # noqa: E402

path = sys.argv[1]
sheet = kicad_sheet.read(path)
out = {}
MM = 0.0254
for s in sheet.symbols():
    raw = subprocess.run([str(AKCLI), "component", path, s.ref, "--json"], check=True,
                         capture_output=True, text=True).stdout
    comp = json.loads(raw)
    pins = {}
    for p in comp["pins"]:
        pins[p["number"]] = [round(p["x_mil"]), round(p["y_mil"])]
    # THIS instance's mirror, off the sheet. See the header for why it is not akcli's.
    node = s.node.kid("mirror")
    mirror = node.atoms[0] if node is not None and node.atoms else "none"
    # Cross-check against the sheet's own library reading: the pins of this instance's own unit
    # (a multi-unit part is one akcli component holding every unit's pins, and one sheet instance
    # per unit; `kicad_sheet.instance_pins`).
    for lp in sheet.instance_pins(s):
        dx, dy = kicad_sheet.rotate(lp.sx, -lp.sy, s.rot)
        if mirror == "y":
            dx = -dx
        elif mirror == "x":
            dy = -dy
        x, y = round((s.x + dx) / MM), round((s.y + dy) / MM)
        got = pins.get(lp.number)
        if got is None or abs(got[0] - x) > 1 or abs(got[1] - y) > 1:
            raise SystemExit(
                f"pins.py: {s.ref} pin {lp.number} (unit instance at ({s.x}, {s.y}) rot {s.rot} "
                f"mirror {mirror}): akcli says {got}, the sheet's lib_symbols says {[x, y]}. "
                "Neither is assumed right. Check the instance's own (mirror ...) node first - "
                "akcli reports one mirror for a whole multi-unit component and the units can "
                "differ."
            )
    out.setdefault(s.ref, {}).update(pins)
print(json.dumps(out, indent=1, sort_keys=True))
