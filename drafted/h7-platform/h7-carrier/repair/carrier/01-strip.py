"""Write op-list 01 for the carrier page (cut one): strip the flat page down to its parts.

The starting point is the flat page with the owner's 2026-11-12 verdict,
`h7-carrier.generated-do-not-edit.kicad_sch` (sha256 c9355a88...), an existing page, so it is
repaired and not re-drafted (TOOLING.md step 5.5: "a repair of an existing page that skipped the
draft step"). Every part stays where the flat page put it (`flat/layout.py`); what a block page may
not carry goes:

- every power symbol (`#PWR..`): a power symbol joins every sheet of a hierarchy by name (TOOLING.md
  C3; CR-MODULE-PAGE-RAILS), so GND and the rails become wires ending in the block's hierarchical
  labels;
- every PWR_FLAG: GND's and 3V3_D's single flags are on the root (`../tools/pwr-flag-homes.ts`,
  CR-MODULE-PWR-FLAGS); VIN_MOD, VREF_A and VBUS carry no power input on this page and need none
  (measured: with the flat page's VBUS flag kept, a control copy without it reported the same two
  `power_pin_not_driven`, U1's VCC and GND, and nothing on VBUS; U2's VBUS pin 5 is `passive` in the
  embedded `Power_Protection:USBLC6-2SC6`);
- every wire, junction, label and no-connect, each deleted by uuid: `02-wire.py` redraws the whole
  page's wiring, so that one script holds all of it;
- R7's Value, 147R on the flat page, becomes the model's 162R (CR-CARRIER-DUMMY-LOADS, as re-applied
  at the loopback plan's Task 4).

Refuses a sheet whose parts are not the 31 the flat page holds.

usage: python3 01-strip.py <flat-sheet.kicad_sch> > 01-strip.json
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "draughting" / "measure"))
import kicad_sheet  # noqa: E402

PARTS = sorted(["J1", "J2", "J3", "J4", "J5", "J6", "J7", "J8", "F1", "U1", "U2", "R1", "R2", "R3", "R4", "R5",
                "R6", "R7", "R8", "C1", "C2", "C3", "C4", "TP1", "TP2", "TP3", "TP4", "TP5", "TP6", "TP7", "TP8"])
R7_VALUE = "162R"         # the model's value (circuits/h7-platform/carrier/cut-one.ts; CR-CARRIER-DUMMY-LOADS)

if len(sys.argv) != 2:
    raise SystemExit("usage: python3 01-strip.py <flat-sheet.kicad_sch>")
sheet = kicad_sheet.read(sys.argv[1])
refs = sorted({s.ref for s in sheet.symbols()})
parts = [r for r in refs if not r.startswith("#")]
if parts != PARTS:
    raise SystemExit(f"01-strip: the sheet's parts {parts} are not the flat page's {PARTS}; is this the flat page?")

ops = []
for w in sheet.wires():
    ops.append({"op": "delete_object", "uuid": w.uuid})
for lab in sheet.labels():
    ops.append({"op": "delete_object", "uuid": lab[6].kid("uuid").atoms[0]})
for j in sheet.junctions():
    ops.append({"op": "delete_object", "uuid": j[2]})
for n in sheet.no_connects():
    ops.append({"op": "delete_object", "uuid": n[2]})
for ref in refs:
    if ref.startswith("#"):
        ops.append({"op": "delete_component", "designator": ref})
ops.append({"op": "set_component_parameters", "designator": "R7", "value": R7_VALUE})
print(json.dumps({"protocol_version": 2, "target_format": "kicad", "target_file": "carrier.kicad_sch", "ops": ops},
                 indent=1))
