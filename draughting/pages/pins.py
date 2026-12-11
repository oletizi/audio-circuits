"""Query every placed pin's sheet position (mils) from akcli, after op-list 01 is applied.

Each pin point akcli reports is cross-checked against the sheet's own `lib_symbols` reading
(`draughting/measure/kicad_sheet.py`, which handles rotation but not mirror, so the check covers
the unmirrored parts and the mirrored ones are checked by their x being the reflection). Refuses
on any disagreement rather than choosing one.

THE CROSS-CHECK HAS CAUGHT akcli OUT, which is the reason it refuses rather than picking a side.
On 2026-12-11, drafting the VCO current drive, akcli-kicad 0.22.0 reported `U2` pins 5 and 6 - the
two inputs of unit 2 of `Amplifier_Operational:TLC272` - AT EACH OTHER'S POSITIONS. Pins 1, 2 and 3
(unit 1), 7 (unit 2, on the axis) and 4 and 8 (unit 3) were all correct, so it is specifically the
off-axis pins of that second unit, reflected about the unit's own y. Had this gone through, the
page would have wired the error amplifier's `+` and `-` the wrong way round, which is a working
drawing of a circuit that oscillates instead of regulating.

`lib_symbols` is the authority where the two differ: it is what KiCad itself renders and exports
from, and `TOOLING.md` step 4 already says to read absolute positions from the sheet's own library
block rather than from akcli. `--prefer-lib` below is how a caller says so, pin by pin - never
wholesale, because the refusal is worth more than the convenience, and because the page's own
netlist export compared against the model (each page's `netcompare.ts`) is what actually settles
which position was right.

usage: python3 pins.py <sheet.kicad_sch> [--prefer-lib REF.PIN,REF.PIN,...]
       -> JSON {ref: {pin_number: [x_mil, y_mil]}} on stdout

`--prefer-lib` takes the sheet's `lib_symbols` position for exactly the pins named and refuses as
usual for every other disagreement. A named pin that does NOT disagree is itself an error: the
exception has outlived the defect it was declared for, and silently keeping it would hide the day
akcli is fixed.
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
prefer_lib = set()
rest = sys.argv[2:]
if rest:
    if len(rest) != 2 or rest[0] != "--prefer-lib":
        raise SystemExit(f"pins.py: unexpected arguments {rest}; usage is in the module docstring")
    prefer_lib = {token.strip() for token in rest[1].split(",") if token.strip()}
    for token in prefer_lib:
        if token.count(".") != 1:
            raise SystemExit(f"pins.py: --prefer-lib takes REF.PIN tokens; {token!r} is not one")
used_prefer = set()
sheet = kicad_sheet.read(path)
out = {}
MM = 0.0254
for s in sheet.symbols():
    raw = subprocess.run([str(AKCLI), "component", path, s.ref, "--json"], check=True,
                         capture_output=True, text=True).stdout
    comp = json.loads(raw)
    mirror = comp["mirror"]
    pins = {}
    for p in comp["pins"]:
        pins[p["number"]] = [round(p["x_mil"]), round(p["y_mil"])]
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
        token = f"{s.ref}.{lp.number}"
        agrees = got is not None and abs(got[0] - x) <= 1 and abs(got[1] - y) <= 1
        if token in prefer_lib:
            if agrees:
                raise SystemExit(
                    f"pins.py: --prefer-lib names {token}, and akcli AGREES with lib_symbols there "
                    f"({got}). The defect the exception was declared for is gone or was never at "
                    "this pin. Remove the token rather than carrying it."
                )
            used_prefer.add(token)
            pins[lp.number] = [x, y]
            print(f"pins.py: {token}: akcli says {got}, lib_symbols says {[x, y]}; "
                  "taking lib_symbols (--prefer-lib)", file=sys.stderr)
            continue
        if not agrees:
            raise SystemExit(f"pins.py: {s.ref} pin {lp.number}: akcli says {got}, lib_symbols says {[x, y]}")
    out.setdefault(s.ref, {}).update(pins)

unused = sorted(prefer_lib - used_prefer)
if unused:
    raise SystemExit(f"pins.py: --prefer-lib names pins this sheet has no instance of: {unused}")
print(json.dumps(out, indent=1, sort_keys=True))
