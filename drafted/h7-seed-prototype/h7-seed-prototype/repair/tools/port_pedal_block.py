"""Port one h7-pedal block's committed repair scripts (layout.py, 02-wire.py) to the h7-seed-prototype,
whose codec, codec_sup, sai_iso and adc_drv blocks are the pedal's blocks under other designators.

The reference map is not guessed: it pairs the two committed intents part by part, in the order
`drawingPages()` lists them, and refuses unless every pair has the same libId and value and every net
(name and pin set, after mapping) and no-connect agree, except the differences named in ALLOWED (each
with its reason). The scripts are then rewritten token by token: every reference in the map becomes
its seed designator in one simultaneous pass (so no reference is rewritten twice), and the page title
"h7-pedal: <block>" becomes "h7-seed-prototype: <block>". A reference in a comment that is NOT on the
block (another pedal page's part) is left as written and is the pedal's; the ported file's header says so.

usage: python3 port_pedal_block.py <block> <seed-intent.json> <pedal-repair-dir> <out-dir>
Writes <out-dir>/layout.py and <out-dir>/02-wire.py, and prints the map.
"""
import json
import pathlib
import re
import sys

# codec_sup: the seed ties Q_PFR's gate to GND inside the block (CR-SEED-PF-TRIP as amended in
# CR-SEED-BOARD, docs/h7-seed-prototype/decisions.md), where the pedal's gate is on PF_TRIP.
ALLOWED = {
    "codec_sup": {"GND": "Q5.1 joins GND", "PF_TRIP": "the pedal's PF_TRIP is gone"},
}

if len(sys.argv) != 5:
    raise SystemExit("usage: python3 port_pedal_block.py <block> <seed-intent.json> <pedal-repair-dir> <out-dir>")
block, seed_intent, pedal_dir, out_dir = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3]), pathlib.Path(sys.argv[4])
a = json.loads(seed_intent.read_text())
b = json.loads((pedal_dir / block / "intent.json").read_text())
if len(a["parts"]) != len(b["parts"]):
    raise SystemExit(f"port: {block} has {len(a['parts'])} parts on the seed and {len(b['parts'])} on the pedal")
seed_of = {}
for pa, pb in zip(a["parts"], b["parts"]):
    if (pa["libId"], pa["value"]) != (pb["libId"], pb["value"]):
        raise SystemExit(f"port: {pa['ref']} ({pa['libId']} {pa['value']}) is not {pb['ref']} ({pb['libId']} {pb['value']})")
    seed_of[pb["ref"]] = pa["ref"]
pedal_of = {v: k for k, v in seed_of.items()}


def to_pedal(pin):
    ref, number = pin.split(".", 1)
    return f"{pedal_of[ref]}.{number}"


na = {n["name"]: sorted(to_pedal(p) for p in n["pins"]) for n in a["nets"]}
nb = {n["name"]: sorted(n["pins"]) for n in b["nets"]}
allowed = ALLOWED.get(block, {})
for name in sorted(set(na) | set(nb)):
    if na.get(name) != nb.get(name) and name not in allowed:
        raise SystemExit(f"port: net {name} differs: seed {na.get(name)} pedal {nb.get(name)}")
    if na.get(name) != nb.get(name):
        print(f"allowed difference on {name}: {allowed[name]}")
if sorted(to_pedal(p) for p in a["noConnect"]) != sorted(b["noConnect"]):
    raise SystemExit(f"port: {block}'s no-connects differ")

token = re.compile(r"\b[A-Z]+[0-9]+\b")
HEADER = (f'# Ported from drafted/h7-platform/h7-pedal/repair/{block}/ by repair/tools/port_pedal_block.py: every\n'
          f'# reference on this block rewritten to its h7-seed-prototype designator; a reference in a comment to a\n'
          f'# part on another page is the PEDAL\'s, not this board\'s.\n')
out_dir.mkdir(parents=True, exist_ok=True)
for name in ("layout.py", "02-wire.py"):
    text = (pedal_dir / block / name).read_text()
    text = token.sub(lambda m: seed_of.get(m.group(0), m.group(0)), text)
    old_title = f'"h7-pedal: {block}"'
    if name == "layout.py":
        if text.count(old_title) != 1:
            raise SystemExit(f"port: {block}/layout.py does not carry its title {old_title} exactly once")
        text = text.replace(old_title, f'"h7-seed-prototype: {block}"')
    (out_dir / name).write_text(HEADER + text)
print("map:", " ".join(f"{k}->{v}" for k, v in seed_of.items()))
