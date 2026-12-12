"""Compare the pin geometry of the symbols copperhead vendored against the installed KiCad library.

`kicad-cli sch erc` reports `lib_symbol_mismatch` for three of this page's symbols - `TLC272`,
`1N4148` and `2N3904`. THIS IS THE CHECK THAT SAYS WHETHER THAT MATTERS, and it is a tool rather
than a sentence in `RECORD.md` because the answer changes when either library does.

What a mismatch means: the sheet embeds its own `lib_symbols` copy of every symbol, copperhead
fills that from its vendored `sym-lib-cache/`, and KiCad compares the embedded copy against the
installed library. The installed library defines all three of these as `(extends "...")` ALIASES -
`TLC272` extends `LM2904`, `1N4148` extends `1N4001`, `2N3904` extends `Q_NPN_EBC` - while the
vendored cache expands each one inline. The bodies therefore differ textually.

THE PINS ARE THE ONLY PART OF A SYMBOL THAT CARRIES A CIRCUIT CLAIM: which number sits where is
what decides whether a wire reaches the base or the collector. This script resolves the installed
alias to its base symbol and compares pin number, position and orientation. Run it whenever that
warning count changes.

IT EXITS NON-ZERO WHEN ANY GEOMETRY DIFFERS. Until 2026-12-11 it printed `PIN GEOMETRY DIFFERS` and
exited 0, and `verify.sh` read it through a `grep` pipeline that would have discarded the status
anyway - so the one check that says whether a `lib_symbol_mismatch` matters could have said it
matters and been passed over twice. That is the false-green class this repository treats as its
worst, in the script written to rule one out.

usage: python3 symbol_pins.py <sym-lib-cache-dir>
   e.g. python3 symbol_pins.py build/draw/vco-current-drive/sym-lib-cache
exit: 0 if every symbol's pin geometry is identical, 1 if any differs.
"""
import re
import sys
import pathlib

INST = pathlib.Path("/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols")
VEND = pathlib.Path(sys.argv[1])


def body(text, name):
    m = re.search(r'\n\t?\(symbol "%s"\n' % re.escape(name), text)
    if m is None:
        raise SystemExit(f"no top-level symbol {name!r}")
    j = re.search(r'\n\t?\(symbol "', text[m.end():])
    j = m.end() + j.start() if j else -1
    return text[m.start(): j if j > 0 else len(text)]


def pins(text, name):
    out = []
    for m in re.finditer(
        r'\(pin \w+ \w+\s*\n\s*\(at ([-\d.]+) ([-\d.]+) (\d+)\)(?:.|\n)*?\(number "([^"]+)"',
        body(text, name),
    ):
        out.append((m.group(4), m.group(1), m.group(2), m.group(3)))
    return sorted(out)


differing = []
for lib, name in (("Amplifier_Operational", "TLC272"), ("Diode", "1N4148"), ("Transistor_BJT", "2N3904")):
    i = (INST / f"{lib}.kicad_sym").read_text()
    v = (VEND / f"{lib}.kicad_sym").read_text()
    resolved = name
    ext = re.search(r'\(extends "([^"]+)"\)', body(i, name))
    if ext:
        resolved = ext.group(1)
    a, b = pins(i, resolved), pins(v, name)
    note = f' (installed {name} extends "{resolved}")' if resolved != name else ""
    print(f"{lib}:{name}{note}")
    print(f"  installed : {a}")
    print(f"  copperhead: {b}")
    print("  PIN GEOMETRY IDENTICAL" if a == b else "  PIN GEOMETRY DIFFERS")
    if a != b:
        differing.append(f"{lib}:{name}")

if differing:
    raise SystemExit(
        f"symbol_pins.py: PIN GEOMETRY DIFFERS for {', '.join(differing)}. The page's embedded "
        "lib_symbols and the installed library disagree about where a pin number sits, which is a "
        "circuit claim and not a cosmetic difference: a wire that reached the base on one may reach "
        "the collector on the other. Compare the two lists printed above, and do not treat the "
        "page's lib_symbol_mismatch warnings as benign until they agree again.")
