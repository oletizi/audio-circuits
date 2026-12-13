"""Probe the pinned router's KiCad-oracle via ladders against the fab floor.

Used by tests/krt/via-floor-patch.test.ts. Two measures:

1. The gate's arithmetic. It installs the fab floor the way route.py's CLI does
   (fab_tiers.set_default_fab_tier) - once per approved route-fab-floor.txt
   given on the command line, read by the engine's own --fab-overrides parser,
   then with no overrides - and asks kicad_oracle._via_rung_below_fab_floor
   about the hard-coded 0.45 / 0.2 rung and the 0.8 / 0.4 nominal via on a
   parsed two-layer board.

2. The gate's wiring, by AST over the engine's kicad_oracle.py (fix round 1,
   review I-2 - a text match passed a guard that did not skip): every `for`
   whose iterable is a tuple literal containing (0.45, 0.2) must have, among
   the first three statements of its body, an `if` whose test is a call to
   _via_rung_below_fab_floor with the loop's own two target names as its
   arguments 2 and 3, and whose body ends in `continue`.

Usage (cwd = the engine checkout, .tools/krt):
    .venv/bin/python -B -I <this file> <board.kicad_pcb> [<route-fab-floor.txt> ...]
-B so no bytecode is written into the engine checkout. Prints one JSON object
on stdout. Writes nothing. `ladder_report(source)` is importable on its own,
so the AST check can be run against a mutated copy of the source elsewhere.
"""
import ast
import json
import os
import sys

GATE = '_via_rung_below_fab_floor'


def _is_045_rung(node):
    return (isinstance(node, ast.Tuple) and len(node.elts) == 2
            and all(isinstance(e, ast.Constant) for e in node.elts)
            and [e.value for e in node.elts] == [0.45, 0.2])


def _guards(stmt, names):
    """Is `stmt` `if GATE(<any>, names[0], names[1]): ...; continue`?"""
    if not isinstance(stmt, ast.If):
        return False
    call = stmt.test
    if not (isinstance(call, ast.Call) and isinstance(call.func, ast.Name)
            and call.func.id == GATE and len(call.args) == 3):
        return False
    args = call.args[1:]
    if not all(isinstance(a, ast.Name) for a in args):
        return False
    if [a.id for a in args] != list(names):
        return False
    return bool(stmt.body) and isinstance(stmt.body[-1], ast.Continue)


def ladder_report(source):
    """{'ladders_with_045_rung': n, 'guarded_ladders': m, 'unguarded': [line, ...]}"""
    ladders, guarded, unguarded = 0, 0, []
    for node in ast.walk(ast.parse(source)):
        if not isinstance(node, ast.For) or not isinstance(node.iter, ast.Tuple):
            continue
        if not any(_is_045_rung(e) for e in node.iter.elts):
            continue
        ladders += 1
        tgt = node.target
        names = ([e.id for e in tgt.elts]
                 if isinstance(tgt, ast.Tuple)
                 and all(isinstance(e, ast.Name) for e in tgt.elts) else [])
        if len(names) == 2 and any(_guards(s, names) for s in node.body[:3]):
            guarded += 1
        else:
            unguarded.append(node.lineno)
    return {'ladders_with_045_rung': ladders, 'guarded_ladders': guarded,
            'unguarded': unguarded}


def main():
    krt = os.getcwd()
    for sub in ('', 'py_router'):
        sys.path.insert(0, os.path.join(krt, sub))
    from kicad_parser import parse_kicad_pcb
    import fab_tiers
    import kicad_oracle

    pcb = parse_kicad_pcb(sys.argv[1])
    with open(kicad_oracle.__file__, encoding='utf-8') as f:
        out = ladder_report(f.read())
    out['gate_present'] = hasattr(kicad_oracle, GATE)
    if out['gate_present']:
        gate = getattr(kicad_oracle, GATE)
        cases = {}
        # Each floor file is parsed by the engine's own --fab-overrides reader
        # and installed under the default tier, as route.py's CLI does
        # (fab_tier_from_args: tier 'standard', overrides).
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


if __name__ == '__main__':
    main()
