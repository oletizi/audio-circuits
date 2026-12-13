"""Write arrangement variants of a draft intent by reassigning each part's group.

Group assignment is copperhead's main lever (TOOLING.md step 2); nothing else in the intent is
touched, so a difference between two variants' measurements is a difference the grouping made.

usage: python3 make_variants.py <draft-intent.json> <out-dir> <variant-name> <group>=<REF,REF,...> ...
"""
import json
import pathlib
import sys

intent_path, out_dir, variant = sys.argv[1], sys.argv[2], sys.argv[3]
assignments = []
for arg in sys.argv[4:]:
    group, refs = arg.split("=", 1)
    assignments.append((group, [r.strip() for r in refs.split(",") if r.strip()]))

intent = json.load(open(intent_path))
group_of = {}
for group, refs in assignments:
    for ref in refs:
        if ref in group_of:
            raise SystemExit(f"{ref} named in two groups: {group_of[ref]} and {group}")
        group_of[ref] = group

refs_in_intent = {p["ref"] for p in intent["parts"]}
missing = sorted(refs_in_intent - set(group_of))
extra = sorted(set(group_of) - refs_in_intent)
if missing:
    raise SystemExit(f"these parts were given no group: {missing}")
if extra:
    raise SystemExit(f"these groups name parts the intent does not have: {extra}")

intent["parts"] = [dict(p, group=group_of[p["ref"]]) for p in intent["parts"]]
intent["hints"] = dict(intent.get("hints", {}), groupOrder=[g for g, _ in assignments])

out = pathlib.Path(out_dir) / f"{variant}.intent.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(intent, indent=2) + "\n")
counts = {g: sum(1 for p in intent["parts"] if p["group"] == g) for g, _ in assignments}
print(f"wrote {out}: {len(intent['parts'])} parts in {len(counts)} group(s) {counts}")
