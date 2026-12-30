"""G369 review fix S2 (2026-12-18): each stack intent's context.status given the rules and policy files' treatment. The
stale opening "DRAFT, NOT REVIEWED, NOT APPROVED ... APPROVAL.md beside the board will then carry its sha256." becomes
"APPROVED BY THE OWNER in G367 at sha256 <the board's G367 hash, from its APPROVAL.md>; THIS REVISION (G369 text)
AWAITS HIS VERDICT", keeping the drafting line. TEXT ONLY, run once on the intents at commit e3c36aa5, as run; a record,
not a tool to re-run (README.md: these scripts do not replay to the committed intents).

    python3 g369status.py        # from this directory
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../../../.."))

# Each board's floorplan-intent.json sha256 as G367 approved it (docs/known-gaps.md G367; the board's APPROVAL.md).
G367 = {
    "power": "9f60ac0532ec3fffe9115e66860a375807b16c28787b0fccd8a4b1d05ddafa09",
    "bypass": "36dca6431ba65926009062cab9f994ddee059657b1c96ab7e7abf5ce637e9048",
    "audio-in": "8490758a55e2cf0cd6c41aac8b593dbfa9771a683ef4e868151bf0493024cdec",
    "audio-out": "e6f7c8a13132dc226c0dcdb940a462690d4859874523226c92b0aa3934bafb54",
    "io": "5c26e2e4281cef1e0c9a698ddb36244807f4a376ff073ef3bd97ef9b6c69a3d2",
    "seed": "b3ae9f33eef3362ffea212f056cfc6679e0571500aaf8e558f9481239da1bf65",
}

OLD = ("DRAFT, NOT REVIEWED, NOT APPROVED. Drafted for plan 4 Task 5 step 1 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md) "
       "by the criteria drafter, who runs no layout. It binds nothing until a second agent has reviewed it and the owner has approved it; "
       "APPROVAL.md beside the board will then carry its sha256.")

esc = lambda s: json.dumps(s)[1:-1]

out = {}
for board, sha in G367.items():
    path = f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-{board}/floorplan-intent.json"
    approval = open(f"{ROOT}/drafted/h7-seed-stack/h7-seed-stack-{board}/APPROVAL.md", encoding="utf-8").read()
    if f"| floorplan-intent.json | `{sha}` |" not in approval:
        raise SystemExit(f"{board}: APPROVAL.md does not carry {sha} for floorplan-intent.json; nothing written")
    new = (f"APPROVED BY THE OWNER in G367 (docs/known-gaps.md) at sha256 {sha}. THIS REVISION (the owner's G369: this file's "
           "text brought into line with G369's part spacing, courtyards may touch, never overlap; no zone or other graded "
           "field changed) AWAITS HIS VERDICT. Drafted for plan 4 Task 5 step 1 "
           "(docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md) by the criteria drafter, who runs no layout.")
    text = open(path, encoding="utf-8").read()
    if text.count(esc(OLD)) != 1:
        raise SystemExit(f"{board}: the status opening matched {text.count(esc(OLD))} times, expected 1; nothing written")
    text = text.replace(esc(OLD), esc(new))
    json.loads(text)
    out[path] = text
for path, text in out.items():
    open(path, "w", encoding="utf-8").write(text)
    print(f"wrote {path}")
