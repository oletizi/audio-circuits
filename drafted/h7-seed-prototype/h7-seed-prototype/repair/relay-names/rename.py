"""Step 6 of the h7-seed-prototype drawing (2026-12-14, owner decision G351): the bypass relay's two KiCad names.

KiCad 10.0.5's `Relay:G6K-2` and `Relay_THT:Relay_DPDT_Omron_G6K-2P-Y` are held in the h7-platform libraries as
`h7-platform:G6K-2` and `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`, because later KiCad libraries renamed the symbol and
renumbered the footprint's pads (circuits/h7-platform/footprint-library.ts). This rewrites one sheet in place:

  - every occurrence of the two old names becomes the new one (the symbol instances' lib_id, the embedded library
    symbol's name, the Footprint fields);
  - the embedded library symbols are put back in copperhead's order, which the rename changes ("h7-platform:G6K-2"
    sorts before "h7-platform:PESD12VL1BA" where "Relay:G6K-2" sorted after it). That order is JavaScript's
    `a.localeCompare(b)` on the lib ids (draughting/copperhead/src/kicad/emit.ts, `libSymbols` sorted before writing),
    so the sort is done by node with that same call rather than imitated here: it is not a case-blind byte order
    ("h7_seed_bench:..." sorts before "h7-platform:...", which lowercase byte order reverses). The first version of this
    script used lowercase byte order; the bench's own replay caught it on 2026-12-14.

It refuses a sheet whose embedded symbols are not already in that order, or that names neither old name, so it moves
nothing but the renamed block. Why a script and not a fresh draft: ../replay.sh reaches this board's pages from the model
only at commit ac7bf585 (../REPLAY.md), so, like step 5 (../footprints/replay.sh), this step starts from the previous
committed bytes (TOOLING.md step 5.5).

usage: python3 rename.py <sheet.kicad_sch>
"""
import json
import re
import subprocess
import sys

OLD_NEW = (
    ("Relay_THT:Relay_DPDT_Omron_G6K-2P-Y", "h7_platform:Relay_DPDT_Omron_G6K-2P-Y"),
    ("Relay:G6K-2", "h7-platform:G6K-2"),
)
OPEN = "\t(lib_symbols\n"


def blocks_of(text: str, path: str) -> tuple[int, int, list[str]]:
    start = text.index(OPEN) + len(OPEN)
    end = text.index("\n\t)\n", start) + 1
    body = text[start:end]
    starts = [m.start() for m in re.finditer(r'^\t\t\(symbol "', body, re.M)]
    if not starts or starts[0] != 0:
        sys.exit(f"rename.py: {path}: lib_symbols does not start with a symbol block")
    return start, end, [body[a:b] for a, b in zip(starts, starts[1:] + [len(body)])]


def name(block: str) -> str:
    m = re.match(r'\t\t\(symbol "([^"]+)"', block)
    assert m is not None
    return m.group(1)


def copperhead_order(names: list[str]) -> list[str]:
    """The names sorted as copperhead sorts lib_symbols: JavaScript's localeCompare, run by node."""
    run = subprocess.run(
        ["node", "-e", "process.stdout.write(JSON.stringify(JSON.parse(process.argv[1]).sort((a, b) => a.localeCompare(b))))", json.dumps(names)],
        capture_output=True, text=True,
    )
    if run.returncode != 0:
        sys.exit(f"rename.py: node could not sort the lib ids: {run.stderr.strip()}")
    return json.loads(run.stdout)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: python3 rename.py <sheet.kicad_sch>")
    path = sys.argv[1]
    with open(path, encoding="utf-8", newline="") as f:
        text = f.read()
    if not any(old in text for old, _ in OLD_NEW):
        sys.exit(f"rename.py: {path} names neither old relay name; nothing to rename")
    _, _, before = blocks_of(text, path)
    names = [name(b) for b in before]
    if names != copperhead_order(names):
        sys.exit(f"rename.py: {path}: its embedded symbols are not in copperhead's order ({names}); re-sorting would move more than the relay")
    for old, new in OLD_NEW:
        text = text.replace(old, new)
    start, end, blocks = blocks_of(text, path)
    order = copperhead_order([name(b) for b in blocks])
    blocks.sort(key=lambda b: order.index(name(b)))
    text = text[:start] + "".join(blocks) + text[end:]
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


if __name__ == "__main__":
    main()
