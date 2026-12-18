"""G369 (2026-12-18): the six stack intents' prose brought into line with the owner's G369, which replaced G315's 2 mm
part spacing on these boards with industry practice (courtyards may touch, never overlap; placement-rules.json
separation.part_to_part). TEXT ONLY, run once on the committed intents (state at commit ae2ed8ff), as run; a record, not
a tool to re-run. Every replacement is a whole-sentence string match inside a JSON string value, made on the raw file
so no other byte moves; each must match where the board's text has it, and the script refuses otherwise.

A sentence that stated 2.0 as the spacing IN FORCE now says G369's; a figure a zone or bound was DERIVED at keeps its
2.0 and says "derived at G315's 2.0, kept under G369". No zone, coordinate, member list or tolerance is touched.

    python3 g369text.py          # from this directory
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../../../.."))
BOARDS = ["power", "bypass", "audio-in", "audio-out", "io", "seed"]

# (old, new, boards it must match on: None = every board)
EDITS = [
    ("Kept from them: G315's 2 mm, G359's heights by courtyard,",
     "Kept from them: G315's 2 mm (since replaced by G369: courtyards may touch, never overlap; placement-rules.json "
     "separation.part_to_part), G359's heights by courtyard,",
     None),
    ("are obstacles the zone-fit packing keeps every courtyard 2.0 from.",
     "are obstacles the zone-fit packing kept every courtyard 2.0 from when the zones were drawn (derived at G315's 2.0, "
     "kept under G369; the packing now holds them at the rules' part gap).",
     ["power", "audio-in", "audio-out", "io"]),
    ("plus half the 2.0 gap and the 0.5 edge clearance (5.1), rounded up to 0.5.",
     "plus half the 2.0 gap and the 0.5 edge clearance (5.1), rounded up to 0.5 (derived at G315's 2.0, kept under G369).",
     ["power"]),
    ("(46.5, 40; 3.45 and G315's 2.0 reach y 45.45 there).",
     "(46.5, 40; 3.45 and G315's 2.0 reach y 45.45 there; derived at G315's 2.0, kept under G369).",
     ["seed"]),
    ("which is the spacing this stack keeps (placement-rules.json separation.part_to_part), so the derivation applies as made.",
     "which was this stack's spacing until G369 (placement-rules.json separation.part_to_part): derived at G315's 2.0, kept "
     "under G369, under which the same two rows sit closer (courtyards may touch; the placer holds them 0.25 apart), so 10.0 "
     "stays feasible.",
     None),
    ("overlap_area is not budgeted: part spacing is G315's 2 mm, held by",
     "overlap_area is not budgeted: part spacing is G369's, courtyards may touch, never overlap (G315's 2 mm until G369), held by",
     None),
    ("and G315's 2 mm (placement-rules.json separation.part_to_part) are the shared rules file's,",
     "and the part spacing, G369's courtyards touch, never overlap (G315's 2 mm until G369; placement-rules.json "
     "separation.part_to_part), are the shared rules file's,",
     None),
]

esc = lambda s: json.dumps(s)[1:-1]

out = {}
for board in BOARDS:
    path = f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-{board}/floorplan-intent.json"
    text = open(path, encoding="utf-8").read()
    for old, new, on in EDITS:
        n = text.count(esc(old))
        want = 1 if on is None or board in on else 0
        if on is not None and board in on:
            want = max(n, 1)
        if n != want:
            raise SystemExit(f"{board}: {old[:60]!r} matched {n} times, expected {want}; nothing written")
        text = text.replace(esc(old), esc(new))
    json.loads(text)
    out[path] = text
for path, text in out.items():
    open(path, "w", encoding="utf-8").write(text)
    print(f"wrote {path}")
