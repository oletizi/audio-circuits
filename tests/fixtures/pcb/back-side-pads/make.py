"""Build tests/fixtures/pcb/back-side-pads/board.kicad_pcb: KiCad 10's empty board with five surface-mount footprints
(U8, U11, U12, U13, Q2) copied byte for byte from the h7 Seed bench board as committed at 79604731, before G343 took
them off that board. The footprints are cut out by balanced parentheses, never by line patterns.

usage: python3 make_backside_fixture.py <source.kicad_pcb> <empty.kicad_pcb> <out.kicad_pcb>
"""
import re
import sys

REFS = ["U8", "U11", "U12", "U13", "Q2"]


def blocks(text, head):
    """Each top-level `(head` list in `text`, as (start, end) spans, by parenthesis depth."""
    out = []
    i = 0
    while True:
        i = text.find("\n\t(" + head + " ", i)
        if i < 0:
            return out
        start = i + 1
        depth = 0
        j = start
        while True:
            c = text[j]
            if c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
                if depth == 0:
                    break
            elif c == '"':
                j += 1
                while text[j] != '"':
                    if text[j] == "\\":
                        j += 1
                    j += 1
            j += 1
        out.append((start, j + 1))
        i = j


src = open(sys.argv[1], encoding="utf-8").read()
empty = open(sys.argv[2], encoding="utf-8").read()
found = {}
for s, e in blocks(src, "footprint"):
    body = src[s:e]
    m = re.search(r'\(property "Reference" "([^"]+)"', body)
    if m and m.group(1) in REFS:
        found[m.group(1)] = body
missing = [r for r in REFS if r not in found]
if missing:
    sys.exit(f"make_backside_fixture: {missing} not in {sys.argv[1]}")
end = empty.rstrip().rfind(")")
out = empty[:end] + "".join("\t" + found[r] + "\n" for r in REFS) + ")\n"
if out.count("(") != out.count(")"):
    sys.exit("make_backside_fixture: unbalanced output")
open(sys.argv[3], "w", encoding="utf-8").write(out)
print(f"wrote {sys.argv[3]}: {', '.join(REFS)}")
