"""Probe the pinned router's KiCad-oracle via ladders against the fab floor.

Used by tests/krt/via-floor-patch.test.ts. It installs the fab floor the way
route.py's CLI does (fab_tiers.set_default_fab_tier) - once per approved
route-fab-floor.txt given on the command line, then with no overrides - and asks the engine's own rung
gate, kicad_oracle._via_rung_below_fab_floor, about the hard-coded 0.45 / 0.2
rung and the 0.8 / 0.4 nominal via on a parsed two-layer board. It also counts,
in the engine's kicad_oracle.py source, the via ladders that carry the
hard-coded rung and the ones guarded by that gate.

Usage (cwd = the engine checkout, .tools/krt):
    .venv/bin/python -I <this file> <board.kicad_pcb> [<route-fab-floor.txt> ...]
Prints one JSON object on stdout. Writes nothing.
"""
import json
import os
import re
import sys

krt = os.getcwd()
for sub in ('', 'py_router'):
    sys.path.insert(0, os.path.join(krt, sub))

from kicad_parser import parse_kicad_pcb  # noqa: E402
import fab_tiers  # noqa: E402
import kicad_oracle  # noqa: E402

pcb = parse_kicad_pcb(sys.argv[1])
out = {'gate_present': hasattr(kicad_oracle, '_via_rung_below_fab_floor')}
src = open(kicad_oracle.__file__, encoding='utf-8').read()
out['ladders_with_045_rung'] = len(re.findall(r'\(0\.45, 0\.2\)\):', src))
out['guarded_ladders'] = len(re.findall(
    r'if _via_rung_below_fab_floor\(pcb_data, _?vs, _?vd\):', src))
if out['gate_present']:
    gate = kicad_oracle._via_rung_below_fab_floor
    cases = {}
    # Each floor file given after the board is parsed by the engine's own
    # --fab-overrides reader and installed under the default tier, as
    # route.py's CLI does (fab_tier_from_args: tier 'standard', overrides).
    floors = [(os.path.basename(os.path.dirname(p)), 'standard',
               fab_tiers.parse_fab_overrides(p)) for p in sys.argv[2:]]
    for name, tier, overrides in floors + [('no_overrides', 'standard',
                                            None)]:
        fab_tiers.set_default_fab_tier(tier, overrides)
        cases[name] = {
            'rung_045_020_below': bool(gate(pcb, 0.45, 0.2)),
            'via_080_040_below': bool(gate(pcb, 0.8, 0.4)),
        }
    out['cases'] = cases
print(json.dumps(out, sort_keys=True))
