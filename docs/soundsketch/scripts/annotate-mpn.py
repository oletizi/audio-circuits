"""Add MPN/Manufacturer fields and hand-build exclusions to SoundSketch's KiCad files.

Text edits only, so the files stay in KiCad 9 format (no KiCad 10 re-save).
Source of part numbers: hardware/pcbway/DaisySeedPedal125b-mod_BOM_PCBWay.xlsx
(columns Designator / Manufacturer / Mfg Part #). Run from hardware/pcb/:

    python3 -I annotate-mpn.py xlsx-rows.py   (paths as needed; see docs/soundsketch/README.md)
"""
import glob, re, subprocess, sys, uuid

XLSX = "../pcbway/DaisySeedPedal125b-mod_BOM_PCBWay.xlsx"
# Hand-built per build-notes.txt: toggles, pots, footswitch and LED wire
# headers, and the power wire pads. Excluded from the assembly BOM and from
# the placement file.
HAND = {"SW1", "SW2", "SW3", "POT1", "POT2", "POT3", "POT4", "POT5", "POT6",
        "FS1", "FS2", "LED1", "LED2", "Pwr_9v1", "Pwr_Gnd1"}

rows = subprocess.run(["python3", "-I", sys.argv[1], XLSX], capture_output=True, text=True, check=True).stdout
PARTS = {}
for line in rows.splitlines():
    f = [x.strip() for x in line.split("|")]
    if len(f) > 5 and f[0].isdigit():
        for d in f[1].split(","):
            d = d.strip()
            assert d not in PARTS, d
            PARTS[d] = (f[3], f[4])  # (manufacturer, mpn)
assert len(PARTS) == 61, len(PARTS)
assert not (set(PARTS) & HAND)


def esc(v):
    return v.replace("\\", "\\\\").replace('"', '\\"')


def blocks(s, start_re):
    """Yield (start, end) of top-level blocks opened by start_re, closed by '\n\t)'."""
    for m in re.finditer(start_re, s):
        a = m.start()
        b = s.index("\n\t)", a + 1) + 3
        yield a, b


def edit_blocks(s, start_re, fn):
    out, last = [], 0
    for a, b in blocks(s, start_re):
        out.append(s[last:a]); out.append(fn(s[a:b])); last = b
    out.append(s[last:])
    return "".join(out)


def after_description(blk, insert):
    m = re.search(r'\n\t\t\(property "Description" "[^"]*"\n(?:\t\t\t.*\n)*?\t\t\)', blk)
    assert m, blk[:200]
    return blk[:m.end()] + insert + blk[m.end():]


# ---- schematic ----
seen_sch = set()
def sch_symbol(blk):
    m = re.search(r'\(project "DaisySeedPedal125b"\n\t*\(path "[^"]+"\n\t*\(reference "([^"]+)"', blk)
    if not m:
        return blk
    ref = m.group(1)
    if ref in HAND:
        assert blk.count("(in_bom yes)") == 1, ref
        blk = blk.replace("(in_bom yes)", "(in_bom no)")
        seen_sch.add(ref)
    elif ref in PARTS:
        assert '(property "MPN"' not in blk and '(property "Manufacturer"' not in blk, ref
        at = re.search(r"\n\t\t\(at ([-\d.]+) ([-\d.]+) [-\d.]+\)", blk)
        mfr, mpn = PARTS[ref]
        props = "".join(
            f'\n\t\t(property "{k}" "{esc(v)}"\n\t\t\t(at {at.group(1)} {at.group(2)} 0)\n'
            f"\t\t\t(effects\n\t\t\t\t(font\n\t\t\t\t\t(size 1.27 1.27)\n\t\t\t\t)\n\t\t\t\t(hide yes)\n\t\t\t)\n\t\t)"
            for k, v in (("MPN", mpn), ("Manufacturer", mfr)))
        blk = after_description(blk, props)
        seen_sch.add(ref)
    return blk

for f in sorted(glob.glob("*.kicad_sch")):
    s = open(f).read()
    n = edit_blocks(s, r"\n\t\(symbol\n", sch_symbol)
    if n != s:
        open(f, "w").write(n)

# ---- board ----
seen_pcb = set()
def pcb_footprint(blk):
    ref = re.search(r'\(property "Reference" "([^"]+)"', blk).group(1)
    if ref in HAND:
        m = re.search(r"\n\t\t\(attr ([^)]*)\)", blk)
        attrs = m.group(1).split()
        for a in ("exclude_from_pos_files", "exclude_from_bom"):
            if a not in attrs:
                attrs.append(a)
        blk = blk[:m.start()] + f"\n\t\t(attr {' '.join(attrs)})" + blk[m.end():]
        seen_pcb.add(ref)
    elif ref in PARTS:
        mfr, mpn = PARTS[ref]
        layer = "B.Fab" if '(layer "B.Cu")' in blk[:300] else "F.Fab"
        props = "".join(
            f'\n\t\t(property "{k}" "{esc(v)}"\n\t\t\t(at 0 0 0)\n\t\t\t(layer "{layer}")\n\t\t\t(hide yes)\n'
            f'\t\t\t(uuid "{uuid.uuid4()}")\n\t\t\t(effects\n\t\t\t\t(font\n\t\t\t\t\t(size 1.27 1.27)\n'
            f"\t\t\t\t\t(thickness 0.15)\n\t\t\t\t)\n\t\t\t)\n\t\t)"
            for k, v in (("MPN", mpn), ("Manufacturer", mfr)))
        blk = after_description(blk, props)
        seen_pcb.add(ref)
    return blk

s = open("Soundsketch.kicad_pcb").read()
open("Soundsketch.kicad_pcb", "w").write(edit_blocks(s, r'\n\t\(footprint "', pcb_footprint))

want = set(PARTS) | HAND
print("schematic missing:", sorted(want - seen_sch))
print("board missing:", sorted(want - seen_pcb))
