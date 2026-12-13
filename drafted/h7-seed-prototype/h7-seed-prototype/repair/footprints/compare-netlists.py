"""Compare two kicadxml netlist exports of the h7 Seed prototype root as sets (Task 6c of plan 2).

Every component is reduced to everything the export says about it, and every net to its name and member set.
The comparison reports what differs. Footprint differences are allowed (the step's purpose); the Value of J13 and
J15 is allowed (controller ruling R15, CR-SEED-FSW-WIRE-PADS); anything else is printed and exits non-zero. The
<design> header (date, source path, tool) is not compared.

usage: python3 -I compare-netlists.py <before.xml> <after.xml>
"""
import sys
import xml.etree.ElementTree as ET

VALUE_ALLOWED = {"J13", "J15"}


def components(root):
    out = {}
    for comp in root.find("components"):
        ref = comp.get("ref")
        if ref in out:
            sys.exit(f"compare-netlists.py: {ref} appears twice in one export")
        rec = {}
        for child in comp:
            if child.tag == "fields":
                for f in child:
                    rec[("field", f.get("name"))] = f.text or ""
            elif child.tag == "property":
                rec[("property", child.get("name"))] = child.get("value")
            else:
                rec[(child.tag, None)] = (tuple(sorted(child.attrib.items())), (child.text or "").strip())
        out[ref] = rec
    return out


def nets(root):
    return {
        (n.get("name"), frozenset((m.get("ref"), m.get("pin"), m.get("pinfunction"), m.get("pintype")) for m in n))
        for n in root.find("nets")
    }


def kind(key):
    tag, name = key
    if tag == "footprint" or (tag == "field" and name == "Footprint"):
        return "footprint"
    if tag == "value" or (tag == "field" and name == "Value"):
        return "value"
    return "other"


def main(before_path, after_path):
    a, b = ET.parse(before_path).getroot(), ET.parse(after_path).getroot()
    ca, cb = components(a), components(b)
    bad = []
    if set(ca) != set(cb):
        bad.append(f"component sets differ: only before {sorted(set(ca) - set(cb))}, only after {sorted(set(cb) - set(ca))}")
    counts = {"footprint": 0, "value": 0}
    for ref in sorted(set(ca) & set(cb)):
        for key in sorted(set(ca[ref]) | set(cb[ref]), key=str):
            x, y = ca[ref].get(key), cb[ref].get(key)
            if x == y:
                continue
            k = kind(key)
            if k == "footprint" or (k == "value" and ref in VALUE_ALLOWED):
                counts[k] += 1
            else:
                bad.append(f"{ref} {key}: {x!r} -> {y!r}")
    na, nb = nets(a), nets(b)
    if na != nb:
        bad.append(f"net sets differ: {len(na - nb)} only before, {len(nb - na)} only after")
    with_fp = sum(1 for r in cb.values() if (r.get(("footprint", None)) or ((), ""))[1])
    print(f"components {len(ca)} -> {len(cb)}; nets {len(na)} -> {len(nb)} (equal as sets: {na == nb}); "
          f"components with a footprint after: {with_fp}; footprint-entry differences {counts['footprint']}; "
          f"value-entry differences (J13/J15 only) {counts['value']}; other differences {len(bad)}")
    for line in bad:
        print("  DIFFERS:", line)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("usage: python3 -I compare-netlists.py <before.xml> <after.xml>")
    main(sys.argv[1], sys.argv[2])
