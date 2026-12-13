"""Put named units of multi-unit parts back to rotation 0, unmirrored, in a make-draw draft, IN PLACE.

The bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/unit_transform.py`), its code unchanged and this
paragraph added, for the h7 Seed stack's boards (plan 2, Tasks 4-8), whose audio_out and io drafts are the bench's;
"this board" below is the bench.

Why: `draughting/pages/page.py`'s `place_ops` places a multi-unit part unit by unit with akcli's
`move_component`, and akcli 0.22.0's `set_component_transform` takes no unit, so a unit copperhead's
placement search turned or mirrored cannot be turned back by an op-list (`place_ops` refuses such a
unit, naming it). copperhead turned or mirrored some units on this board's drafts (audio_out's U6
units 1 and 2 mirrored top to bottom; io's U17 unit 3 turned 180). This edits only those instances'
own `(at x y r)` rotation and `(mirror ...)` line in copperhead's block form, before op-list 01; the
part's position is set by op-list 01 and its fields by `text_edits.py`, so nothing else depends on
what is changed here. Refuses unless each named instance is found exactly once and its edit lands.

usage: python3 unit_transform.py <draft.kicad_sch> <REF:UNIT> [<REF:UNIT> ...]
"""
import pathlib
import re
import sys

if len(sys.argv) < 3:
    raise SystemExit("usage: python3 unit_transform.py <draft.kicad_sch> <REF:UNIT> [<REF:UNIT> ...]")
path = pathlib.Path(sys.argv[1])
src = path.read_text()
TAB = chr(9)
NL = chr(10)
for key in sys.argv[2:]:
    ref, unit = key.split(":")
    # A placed instance in copperhead's block form: (lib_id ...), (at x y r), optional (mirror m), (unit n),
    # then its properties, the first being its Reference.
    pat = re.compile(
        r"(" + NL + TAB + TAB + r"\(lib_id \"[^\"]+\"\)" + NL + TAB + TAB + r"\(at [-\d.]+ [-\d.]+ )(\d+)(\)" + NL + r")"
        + r"((?:" + TAB + TAB + r"\(mirror [xy]\)" + NL + r")?)"
        + r"(" + TAB + TAB + r"\(unit " + unit + r"\)" + NL + r"(?:[^" + NL + r"]*" + NL + r"){0,6}?"
        + TAB + TAB + r"\(property \"Reference\" \"" + ref + r"\")")
    hits = pat.findall(src)
    if len(hits) != 1:
        raise SystemExit(f"unit_transform: {key} found {len(hits)} times in {path}; expected exactly once")
    src, n = pat.subn(lambda m: m.group(1) + "0" + m.group(3) + m.group(5), src)
    if n != 1:
        raise SystemExit(f"unit_transform: {key} was not rewritten")
    print(f"unit_transform: {key} set to rotation 0, unmirrored")
path.write_text(src)
