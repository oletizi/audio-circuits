"""Pull every ruling block out of the SDD ledger into one document, verbatim.

Run:  python3 -I extract-rulings.py ledger.md RULINGS.md

WHY THIS IS A SCRIPT AND NOT A HAND-WRITTEN FILE. `RULINGS.md` is a derived artifact, and
this repository's rule is that a derived artifact is regenerated and compared by content
rather than trusted. Re-run this against `ledger.md` and you get the same file; if you do
not, one of the two was edited by hand and that is a finding.

WHAT A BLOCK IS. A ruling block is anchored on a line containing "Ruling". Because a ruling
is often a CONTINUATION line of a bullet or a table row, the block is walked BACKWARDS to
the start of its own bullet, row or paragraph first - an earlier version of this script did
not, and emitted blocks that began mid-sentence, losing the subject of the ruling. It then
runs forward to the next bullet, row or heading.

A match that is only a heading (for instance a "### Rulings" section title) carries no
decision and is skipped.
"""
import re
import sys

if len(sys.argv) != 3:
    raise SystemExit("usage: python3 -I extract-rulings.py <ledger.md> <out.md>")

LEDGER, OUT = sys.argv[1], sys.argv[2]

with open(LEDGER, encoding="utf-8") as fh:
    lines = fh.readlines()


def is_block_start(line):
    return bool(
        line.startswith("#")
        or line.startswith("- ")
        or line.startswith("* ")
        or line.startswith("| ")
        or line.strip() == ""
    )


def only_heading(text):
    body = [ln for ln in text.splitlines() if ln.strip()]
    return len(body) == 1 and body[0].lstrip().startswith("#")


blocks = []
consumed = set()
for idx, line in enumerate(lines):
    if "Ruling" not in line or idx in consumed:
        continue

    start = idx
    while start > 0 and not is_block_start(lines[start]):
        start -= 1
    if lines[start].strip() == "":
        start += 1

    end = max(idx, start) + 1
    while end < len(lines) and not is_block_start(lines[end]):
        end += 1

    text = "".join(lines[start:end]).rstrip() + "\n"
    if only_heading(text):
        continue
    consumed.update(range(start, end))
    blocks.append((start + 1, text))

blocks.sort(key=lambda b: b[0])

header = """# The decision record: every ruling, in the order it was made

**This is not findings and nothing here binds.** It is the record `CLAUDE.md` asks for -
*what was ruled, why, and what it would cost if wrong*. A ruling is a decision an agent took
on the owner's behalf while the plan was running, rather than stopping the plan to ask. He
reads this to find the ones that were wrong and rework them; that is the whole purpose, and
a ruling that died with a gitignored workspace would have been a decision made in secret.

Derived from `ledger.md` by `extract-rulings.py`, committed beside this file so the
extraction can be re-run and compared rather than trusted. Each block cites the `ledger.md`
line it came from - read around that line for the surrounding context, the measurements, and
the review exchange that produced it.

**ONE OF THE RULINGS BELOW WAS LATER FOUND WRONG, and it is corrected in place rather than
deleted.** R2 claimed the spec's 64:1 rate-spread figure implied an 8K stop. It does not: the
spec's own worst-case formula over its own mandated 500K pot and 10K stop gives 64.26, and
the 51:1 the code returns is the nominal ratio - a different quantity. The ruling's ACTION
was right and only its cause was wrong, which is the worse half, and the wrong cause reached
a test comment and a pushed commit message. **A decision record that silently drops its own
errors is not a record**, which is why it is still here with the strike attached.

**A second wrong call of the same session is NOT in this file**, because it was a parked
minor rather than a ruling: a claim that a symbol count moved on a page the owner had already
approved, taken from another agent's report without being derived, and refuted by
measurement. It is struck in `ledger.md` - search there for `h7-seed-prototype`. Said here
because "the wrong calls are the ones below" would otherwise read as complete, and it is not.

"""

with open(OUT, "w", encoding="utf-8") as fh:
    fh.write(header)
    fh.write("%d ruling blocks.\n\n---\n\n" % len(blocks))
    for lineno, text in blocks:
        fh.write("### ledger.md:%d\n\n%s\n---\n\n" % (lineno, text))

print("%d blocks -> %s" % (len(blocks), OUT))
