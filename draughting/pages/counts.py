"""Counts for the verification table: symbols (parts, power symbols and PWR_FLAGs, told apart by
lib_id), placed pins, wires, total wire
length, wire corners (exactly two wire ends meeting at a right angle, no pin,
no other wire through), junctions, distinct wire strokes.

usage: python3 counts.py <sheet.kicad_sch>
"""
import collections
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "draughting" / "measure"))
import kicad_sheet  # noqa: E402

sheet = kicad_sheet.read(sys.argv[1])
symbols = sheet.symbols()
# By lib_id, not by reference prefix: akcli names a PWR_FLAG `#PWR0n`, so a prefix test counted
# the h7-module power page's two flags as power symbols (Task 7a review, M4).
#
# TWO LIBRARY NAMES, because copperhead synthesises its power symbols into a library of its OWN,
# `copperhead_power:`, and not into KiCad's `power:`. Until 2026-12-11 only `power:` was matched,
# so a copperhead-drafted page reported "0 power, 0 flags" while counting those symbols among its
# PARTS. The failure is the silent kind this repository keeps a catalogue of: a count that is wrong
# rather than a check that refuses, and it reads as a page with no power symbols on it at all.
# Found while measuring the CMOS chaos LFO page, whose five kept power symbols appeared nowhere in
# the counts. A page drawn with KiCad's own `power:` library is unaffected.
#
# WHICH PAGES THIS CHANGED IS A SET, NOT A SENTENCE, AND THE EARLIER VERSION OF THIS COMMENT GOT IT
# WRONG - it said "the six committed Pultec pages, the staged preamp page and the h7 carrier
# draft". There are FIVE committed Pultec pages under `drafted/`, and `drafted/h7-platform/
# h7-carrier/carrier.kicad_sch` is UNCHANGED: it matches the text `copperhead_power:` only inside
# its own `lib_symbols` cache and carries zero instances of such a symbol, which is exactly the
# distinction this counter is about. The criterion, which does not go stale, is: a page's output
# changes iff it holds at least one SYMBOL INSTANCE whose lib_id names a library in POWER_LIBS.
# To re-derive the set rather than trust a list:
#   for f in $(git ls-files '*.kicad_sch'); do python3 draughting/pages/counts.py "$f"; done
#
# The match is EXACT MEMBERSHIP of the library part of the lib_id in POWER_LIBS - not a suffix
# match, which is what this comment used to call it. A third drafter with a third library name is
# still missed, and that is the remaining hole; it is a hole in the whitelist, not in the test.
POWER_LIBS = ("power", "copperhead_power")


def _power_lib(lib_id):
    return lib_id.split(":", 1)[0] in POWER_LIBS


flags = [s for s in symbols if _power_lib(s.lib_id) and s.lib_id.endswith(":PWR_FLAG")]
power = [s for s in symbols if _power_lib(s.lib_id) and not s.lib_id.endswith(":PWR_FLAG")]
parts = [s for s in symbols if not _power_lib(s.lib_id)]
pins = sheet.pin_points_by_ref()
part_pins = [p for p in pins if not p[2].startswith("#")]
wires = sheet.wires()
pin_points = sheet.pin_points()

ends = collections.defaultdict(list)
for w in wires:
    ends[(w.x1, w.y1)].append(w)
    ends[(w.x2, w.y2)].append(w)
corners = 0
for (x, y), ws in ends.items():
    if len(ws) != 2 or (x, y) in pin_points:
        continue
    if any(w.interior(x, y) for w in wires):
        continue
    if ws[0].horizontal != ws[1].horizontal:
        corners += 1

strokes = collections.Counter((w.width, w.colour) for w in wires)

# Wire groups joined end-to-wire (a wire end on another wire, end or interior),
# which on this page - no labels, junctions at every tee - is one group per net
# drawn as wire. Strokes per group should be one.
parent = list(range(len(wires)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


for i, a in enumerate(wires):
    for j, b in enumerate(wires):
        if i < j and any(b.contains(x, y) for x, y in ((a.x1, a.y1), (a.x2, a.y2))) or \
                i < j and any(a.contains(x, y) for x, y in ((b.x1, b.y1), (b.x2, b.y2))):
            parent[find(i)] = find(j)
groups = collections.defaultdict(set)
for i, w in enumerate(wires):
    groups[find(i)].add((w.width, w.colour))
print(f"wire groups {len(groups)}; groups with more than one stroke {sum(1 for g in groups.values() if len(g) > 1)}")
print(f"symbols {len(symbols)} ({len(parts)} parts, {len(power)} power, {len(flags)} flags)")
print(f"placed pins {len(pins)} ({len(part_pins)} on parts)")
print(f"wires {len(wires)}; total length {sum(w.length for w in wires):.2f} mm")
print(f"wire corners {corners}")
print(f"junctions {len(sheet.junctions())}")
print(f"distinct wire strokes {len(strokes)}: {sorted(strokes.items(), key=str)}")
