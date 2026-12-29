"""akcli op-list writers for a ONE-PAGE board's repair, with the checks that make a wiring error
refuse here rather than reach the sheet.

This is the one-page sibling of `draughting/pages/page.py`, which does the same job for a block
page of a multi-page board and CANNOT be used here: its `place_ops` refuses any draft carrying a
power symbol or flag (a block page draws none, TOOLING.md C3) and its `Wiring` requires exactly
one label per hierarchical port. A one-page board draws power symbols, and its labels are LOCAL
ones: exactly one per net in `label_nets`, which is one net or several depending on the page - the
CMOS chaos LFO has one, the VCO current drive two. The checks below are carried over from it
deliberately - a segment that is not axis-aligned, a zero-length one, a segment ending inside
another, a pin on a wire's interior, and a wire end on a pin of a different net than the wire is
drawn for - because each of those is a defect no measurement in the verification set reports.

A SECOND COPY OF THIS FILE LIVES BESIDE THE VCO CURRENT DRIVE'S PAGE, AND TWO SIGHTINGS DO EARN
AUTOMATION. An earlier version of this paragraph cited `TOOLING.md`'s *"a class of repair earns
automation once it has been seen on two boards. One sighting is not a pattern"* as grounds for NOT
promoting the file, which inverts it: two is the threshold being met, not an exemption from it.
The copies survive this pass because promoting them means choosing a home and an import path for a
ONE-PAGE repair that `draughting/pages/` has no slot for, which is a change to shared tooling
rather than to these two pages - and the run-directory copies of `junction_audit.py` were promoted
only once they had converged byte-identical, which these have.

WHAT WAS ACTUALLY MISSING WAS A CHECK, and `tests/circuits/bench-repair-opgen-copies.test.ts` is
now it: it refuses unless every committed copy of this file is byte-identical. Until 2026-12-11
nothing detected divergence, so the two could drift apart silently - the defect this branch treats
as a defect everywhere else.

Coordinates are MILS, sheet coordinates (x east, y south), as akcli takes them.
"""
import json
import pathlib
import re
import sys
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "draughting" / "measure"))
import kicad_sheet  # noqa: E402

MIL = 0.0254


def mil(mm):
    """Millimetres to mils, refusing anything that is not a whole mil - every coordinate authored
    here is a multiple of 1.27 mm (50 mil), and a fractional one would be a typo."""
    v = mm / MIL
    if abs(v - round(v)) > 1e-6:
        raise SystemExit(f"opgen: {mm} mm is {v} mil, not a whole number of mils")
    return round(v)


def op_list(target, ops):
    return json.dumps({"protocol_version": 2, "target_format": "kicad", "target_file": target,
                       "ops": ops}, indent=1) + "\n"


def instance_key(ref, unit, units_of_ref):
    """`layout.PARTS`'s key for one placed instance: the reference for a single-unit part, and
    `<ref>:<unit>` for each unit of a multi-unit part."""
    return f"{ref}:{unit}" if units_of_ref > 1 else ref


def instance_keys(sheet):
    """[(key, Symbol)] for every symbol instance on the sheet, keyed as `instance_key` says."""
    units = {}
    for s in sheet.symbols():
        u = s.node.kid("unit")
        units.setdefault(s.ref, []).append((int(u.atoms[0]) if u is not None and u.atoms else 1, s))
    return [(instance_key(ref, unit, len(each)), s) for ref, each in units.items() for unit, s in each]


def place_ops(draft, layout):
    """Op-list 01: delete every wire, label, junction and no-connect copperhead drew and every
    power symbol the layout does not keep, then move and orient what is left.

    A MULTI-UNIT PART is placed unit by unit under its `<ref>:<unit>` key. akcli 0.22.0's
    `set_component_transform` takes no unit and acts on the first instance of a reference only, so
    every unit of such a part must stay at rotation 0, unmirrored, as copperhead drafts it;
    anything else is refused, naming the unit.
    """
    sheet = kicad_sheet.read(draft)
    keyed = instance_keys(sheet)
    drafted = dict(keyed)
    power = sorted(r for r, _ in keyed if r.startswith("#"))
    keep = set(layout.KEEP_POWER)
    unknown = sorted(keep - set(power))
    if unknown:
        raise SystemExit(f"place: layout.KEEP_POWER names {unknown}, which the draft does not carry; "
                         f"its power symbols are {power}. Is this the draft draft.ts wrote?")
    parts = {r for r, _ in keyed if not r.startswith("#")}
    want = {k for k in layout.PARTS if not k.startswith("#")}
    if parts != want:
        raise SystemExit(f"place: the draft's parts {sorted(parts)} are not layout.PARTS's {sorted(want)}")
    if set(layout.PARTS) != want | keep:
        raise SystemExit(f"place: layout.PARTS places {sorted(set(layout.PARTS))}, which is not the parts "
                         f"plus the kept power symbols {sorted(want | keep)}")

    ops = []
    for w in sheet.wires():
        ops.append({"op": "delete_object", "uuid": w.uuid})
    for lab in sheet.labels():
        ops.append({"op": "delete_object", "uuid": lab[6].kid("uuid").atoms[0]})
    for j in sheet.junctions():
        ops.append({"op": "delete_object", "uuid": j[2]})
    for n in sheet.no_connects():
        ops.append({"op": "delete_object", "uuid": n[2]})
    for ref in power:
        if ref not in keep:
            ops.append({"op": "delete_component", "designator": ref})
    for key, (x, y, rot, mirror) in layout.PARTS.items():
        if ":" not in key:
            ops.append({"op": "move_component", "designator": key, "x_mil": x, "y_mil": y})
            ops.append({"op": "set_component_transform", "designator": key, "rotation": rot, "mirror": mirror})
            continue
        ref, unit = key.split(":")
        unmirrored = drafted[key].node.kid("mirror") is None
        if (rot, mirror) != (0, "none") or drafted[key].rot != 0 or not unmirrored:
            raise SystemExit(f"place: {key} is a unit of a multi-unit part; akcli's set_component_transform "
                             "cannot reach one unit, so it must be drafted and placed at rotation 0, unmirrored")
        ops.append({"op": "move_component", "designator": ref, "x_mil": x, "y_mil": y, "unit": int(unit)})
    return op_list(pathlib.Path(draft).name, ops)


class Wiring:
    """Op-list 02, built from the pin points `draughting/pages/pins.py` reported after op-list 01.

    `intent` is the intent the page was drafted from: every wire end that lands on a pin is checked
    against the net the intent puts that pin on, so a wire drawn for one net cannot end on
    another's pin. `extra_pins` carries, as `{"REF.PIN": "NET"}`, every pin the intent does not
    list: the power symbols' and flags' pins (copperhead synthesises those symbols, so they are on
    the sheet and not in the intent) and the pins of any net the intent WITHHOLDS - a port reaching
    one pin, which copperhead refuses to draft. `label_nets` names the nets that must each carry
    exactly one label, on a wire drawn for that net.

    `full_intent_path` is `drawingIntent()`'s OWN output - the intent before anything is withheld -
    which `draft.ts` writes under `build/draw/` in the same run that produces the draft. It is read
    only to bind a WITHHELD net's name and pin to the circuit; see `_check_withheld`.
    """

    def __init__(self, pins_path, intent_path, extra_pins, label_nets, full_intent_path):
        self.pins = json.loads(pathlib.Path(pins_path).read_text())
        intent = json.loads(pathlib.Path(intent_path).read_text())
        self.pin_net = {}
        for net in intent["nets"]:
            for pin in net["pins"]:
                self.pin_net[pin] = net["name"]
        for pin, net in extra_pins.items():
            if pin in self.pin_net:
                raise SystemExit(f"wire: {pin} is on {self.pin_net[pin]} in the intent and also given as {net}")
            self.pin_net[pin] = net
        self.label_nets = sorted(label_nets)
        self._check_withheld(intent, extra_pins, full_intent_path)
        self.no_connect_pins = list(intent["noConnect"])
        self.segments = []   # ((x1, y1), (x2, y2), net)
        self.labels = []     # (name, (x, y), rotation)

    def _check_withheld(self, draft_intent, extra_pins, full_intent_path):
        """Bind each WITHHELD label net to the circuit model, which nothing else in this repair did.

        A label net absent from the draft intent is a withheld one - a port reaching one pin, which
        copperhead refuses to draft - and its name and its pin are declared a SECOND time in
        `layout.py` (`EXTRA_PINS`, `LABEL_NETS`), independently of `draft.ts`'s
        `WITHHELD_PORT_NETS`. Only `draft.ts`'s copy was bound to the model; nothing compared the
        two, so a name invented in `layout.py` reached the page unchallenged.

        MEASURED, 2026-12-11, which is why this exists: renaming the committed CMOS chaos LFO
        page's label to `WRONG_NAME` left `netcompare.ts` at 0 binding differences AND ERC at 0
        errors - indistinguishable from the correct page. `compareSheetToModel` reduces every net
        to a sorted MEMBER string and compares those (`lib/kicad/sheet-agreement.ts:223-225` and
        `:484`), so NET NAMES NEVER ENTER IT, and a one-pin net reads the same whatever its label
        says. The full intent is the only thing here that knows the model's own name for that net.
        """
        drafted = {net["name"] for net in draft_intent["nets"]}
        withheld = [n for n in self.label_nets if n not in drafted]
        if not withheld:
            return
        path = pathlib.Path(full_intent_path)
        if not path.is_file():
            raise SystemExit(
                f"wire: label_nets names {withheld}, which the draft intent does not carry, so each is a "
                f"WITHHELD port net - and the full intent is not at {path}. That file is drawn from the "
                "circuit model and is the only thing binding a withheld net's name and pin to the circuit: "
                "without it, the name in layout.py is checked against nothing. Run repair/draft.ts, or "
                "replay.sh which runs it, to write it, and re-run this.")
        full = {net["name"]: list(net["pins"]) for net in json.loads(path.read_text())["nets"]}
        self._check_full_intent_fresh(draft_intent, full, withheld, path)
        for name in withheld:
            if name not in full:
                raise SystemExit(
                    f"wire: label_nets names {name}, and the circuit has no such net ({path} lists "
                    f"{sorted(full)}). A label naming a net the model does not have is a net that exists only "
                    "on the page, and no netlist comparison reports it. Correct layout.py - or the circuit "
                    "changed, and this page has to be redrawn rather than relabelled.")
            pins = full[name]
            labelled = sorted(p for p, net in extra_pins.items() if net == name)
            if len(pins) != 1 or labelled != sorted(pins):
                raise SystemExit(
                    f"wire: {name} is withheld from the draft intent, which is only correct while the model "
                    f"reaches exactly one of its pins and layout.EXTRA_PINS puts its label on that pin. The "
                    f"model reaches {sorted(pins)}; EXTRA_PINS labels {labelled}. If the net has grown a "
                    "second endpoint, copperhead can draft it: drop it from draft.ts's WITHHELD_PORT_NETS "
                    "and from LABEL_NETS, and let a wire replace the label.")

    @staticmethod
    def _check_full_intent_fresh(draft_intent, full, withheld, path):
        """Refuse a STALE full intent, which is cheap here only because of how the two files relate.

        `draft.ts`'s `draftIntentOf` returns the full intent with the withheld nets FILTERED OUT and
        nothing else changed, so the two files agree exactly on every other net - by name and by pin
        list, in order. `replay.sh` compares the committed `intent.json` against the draft intent
        freshly derived from the model, which pins down the draft side; this pins the full side to
        it. A full intent left over from an older model therefore refuses here instead of quietly
        supplying an old name for the withheld net to be checked against.

        ITS LIMIT, stated because an absent file refusing loudly made it tempting to call the guard
        complete: THIS COMPARES NETS ONLY. A full intent whose nets are unchanged but whose
        components, values or pin numbers have moved is not detected here, and nothing else in this
        repair detects it either - the draft the repair edits comes from the same run, so the case
        only arises when `repair.py` is run by hand against a leftover `build/draw/` file.
        """
        expected = {net["name"]: list(net["pins"]) for net in draft_intent["nets"]}
        kept = {name: pins for name, pins in full.items() if name not in withheld}
        if kept != expected:
            only_full = sorted(set(kept) - set(expected))
            only_draft = sorted(set(expected) - set(kept))
            moved = sorted(n for n in set(kept) & set(expected) if kept[n] != expected[n])
            raise SystemExit(
                f"wire: {path} is STALE. Its nets, less the withheld {sorted(withheld)}, do not match the "
                f"draft intent this repair was given. Only in the full intent: {only_full}. Only in the "
                f"draft intent: {only_draft}. Same name, different pins: {moved}. One run of draft.ts writes "
                "both files and draftIntentOf only FILTERS the withheld nets out, so the two must agree on "
                "every other net - a difference means the full intent is left over from an older model, and "
                "it is what the withheld net's name is checked against. Re-run repair/draft.ts, or "
                "replay.sh which runs it.")

    def p(self, ref_pin):
        ref, pin = ref_pin.split(".")
        if ref not in self.pins or pin not in self.pins[ref]:
            raise SystemExit(f"wire: no pin {ref_pin} in pins.json")
        return tuple(self.pins[ref][pin])

    def path(self, net, *pts):
        """A polyline on one net, as straight segments; each point a REF.PIN or an (x, y) in mils."""
        xy = []
        for q in pts:
            if isinstance(q, str):
                if self.pin_net.get(q) != net:
                    raise SystemExit(f"wire: {q} is on {self.pin_net.get(q)}, not on {net}")
                xy.append(self.p(q))
            else:
                xy.append(tuple(int(v) for v in q))
        for a, b in zip(xy, xy[1:]):
            if a[0] != b[0] and a[1] != b[1]:
                raise SystemExit(f"wire: segment {a}-{b} on {net} is not axis-aligned")
            if a == b:
                raise SystemExit(f"wire: zero-length segment at {a} on {net}")
            self.segments.append((a, b, net))

    def label(self, name, at, rotation):
        self.labels.append((name, tuple(int(v) for v in at), rotation))

    def op_list(self, sheet_name, title, date, rev, comment1, nets_out):
        ends = Counter()
        for a, b, _ in self.segments:
            ends[a] += 1
            ends[b] += 1
        pin_at = {}
        for ref in self.pins:
            for number, xy in self.pins[ref].items():
                pin_at.setdefault(tuple(xy), []).append(f"{ref}.{number}")
        pin_points = Counter({pt: 1 for pt in pin_at})
        junctions = [pt for pt in sorted(set(ends)) if ends[pt] + pin_points.get(pt, 0) >= 3]

        def interior(pt, a, b):
            on_x = a[0] == b[0] == pt[0] and min(a[1], b[1]) < pt[1] < max(a[1], b[1])
            on_y = a[1] == b[1] == pt[1] and min(a[0], b[0]) < pt[0] < max(a[0], b[0])
            return on_x or on_y

        for a, b, net in self.segments:
            for pt in ends:
                if pt not in (a, b) and interior(pt, a, b):
                    raise SystemExit(f"wire: a segment ends at {pt}, inside segment {a}-{b} ({net}); split it there")
            for pt in pin_points:
                if interior(pt, a, b):
                    raise SystemExit(f"wire: a pin ({pin_at[pt]}) sits at {pt}, inside segment {a}-{b} ({net}); "
                                     "KiCad would join it")
            for pt in (a, b):
                for pin in pin_at.get(pt, []):
                    if self.pin_net.get(pin) != net:
                        raise SystemExit(f"wire: segment {a}-{b} drawn for {net} ends on {pin}, "
                                         f"which is on {self.pin_net.get(pin)}")
        # Two segments of DIFFERENT nets may not share a point: KiCad would join them and no
        # measurement in the verification set reports it.
        by_point = {}
        for a, b, net in self.segments:
            for pt in (a, b):
                by_point.setdefault(pt, set()).add(net)
        for pt, nets in by_point.items():
            if len(nets) > 1:
                raise SystemExit(f"wire: segments of {sorted(nets)} meet at {pt}")
        for name, at, _ in self.labels:
            if ends[at] != 1:
                raise SystemExit(f"wire: label {name} at {at} is not on exactly one wire end")
            under = [net for a, b, net in self.segments if at in (a, b)]
            if under != [name]:
                raise SystemExit(f"wire: label {name} at {at} sits on the end of a wire drawn for {under}")
        named = Counter(name for name, _, _ in self.labels)
        if sorted(named) != self.label_nets or any(n != 1 for n in named.values()):
            # NOT "per withheld net": a label_nets entry may be a withheld port net (no wire of its
            # own in the draft) or a net copperhead DID draft whose label names it where it leaves
            # the page. The VCO current drive has one of each. `_check_withheld` tells them apart.
            raise SystemExit(f"wire: the labels {dict(named)} are not exactly one per net in "
                             f"label_nets {self.label_nets}")

        ops = [{"op": "add_wire", "vertices": [list(a), list(b)]} for a, b, _ in self.segments]
        ops += [{"op": "add_junction", "at": list(pt)} for pt in junctions]
        ops += [{"op": "add_no_connect", "pin": pin} for pin in self.no_connect_pins]
        for name, (lx, ly), rot in self.labels:
            ops.append({"op": "add_net_label", "name": name, "at": [lx, ly], "scope": "local", "rotation": rot})
        ops.append({"op": "set_title_block", "title": title, "date": date, "rev": rev, "comment1": comment1})
        pathlib.Path(nets_out).write_text(json.dumps(
            [[a[0], a[1], b[0], b[1], net] for a, b, net in self.segments], indent=0) + "\n")
        return op_list(sheet_name, ops)


# --- the direct text edits akcli 0.22.0 has no operation for -------------------------------
#
# Adapted from `draughting/pages/text_edits.py`, which cannot be called here for the same reason
# `page.py` cannot: it accounts for every symbol instance as a part plus a one-line
# `power:PWR_FLAG`, and this page's power symbols are copperhead's own, in copperhead's block
# form. The three edits are the same three, in the same order, with the same refusals.

NEW_STROKE = "(stroke (width 0) (type default))"
_WIRE_RE = re.compile(r'\(wire \(pts \(xy ([-\d.]+) ([-\d.]+)\) \(xy ([-\d.]+) ([-\d.]+)\)\) '
                      + re.escape(NEW_STROKE))
_SYM_RE = re.compile(r'\n\t\(symbol\n\t\t\(lib_id "([^"]+)"\)\n\t\t\(at ([-\d.]+) ([-\d.]+) (\d+)\)')
_PROP_RE = re.compile(r'\(property "(Reference|Value)" "([^"]*)" \(at [-\d.]+ [-\d.]+ \d+\)\n'
                      r'(\t+)\(effects \(font \(size 1\.27 1\.27\)\)( \(justify [a-z ]+\))?( hide)?\)')
_MIRROR_RE = re.compile(r'\n\t\t\(at [-\d.]+ [-\d.]+ \d+\)(?: \(mirror ([xy])\)|\n\t\t\(mirror ([xy])\))?\n')
_REF_RE = re.compile(r'\(property "Reference" "([^"]+)"')
_UNIT_RE = re.compile(r'\n\t\t\(unit (\d+)\)')


def _mm(v):
    return f"{round(v * MIL, 4):g}"


def restroke(src, segs, strokes):
    """Every wire akcli added takes the stroke copperhead drew its net in on the draft
    (`draughting/pages/net_strokes.py`), found through the net the 02 sidecar says it was drawn
    for. Refuses a wire the sidecar does not name and a net with no stroke."""
    want = {}
    for x1, y1, x2, y2, net in segs:
        if net not in strokes:
            raise SystemExit(f"text: net {net} has no stroke on the draft and none in layout.UNDRAWN_STROKES")
        want[frozenset({(_mm(x1), _mm(y1)), (_mm(x2), _mm(y2))})] = strokes[net]
    done = [0]

    def one(m):
        key = frozenset({(f"{float(m.group(1)):g}", f"{float(m.group(2)):g}"),
                         (f"{float(m.group(3)):g}", f"{float(m.group(4)):g}")})
        if key not in want:
            raise SystemExit(f"text: wire {m.group(0)} is not in the 02 sidecar")
        done[0] += 1
        return m.group(0).replace(NEW_STROKE, want[key])

    src = _WIRE_RE.sub(one, src)
    if done[0] != len(segs) or src.count("(wire") != len(segs):
        raise SystemExit(f"text: restroked {done[0]} wires, the sidecar has {len(segs)}, "
                         f"the sheet has {src.count('(wire')} '(wire' tokens")
    return src, done[0]


def _instance_blocks(src):
    """Every symbol instance as (start, end, x_mm, y_mm, rot), read in copperhead's block form.

    REFUSES IF THE COUNT DISAGREES WITH THE `(lib_id` TOKENS. A sheet holds symbols in TWO textual
    forms - copperhead's indented block and akcli's one-liner - and a parser written against one
    silently drops the other (SKILL.md, the trap index). Every caller here edits instances, so a
    silent drop is an edit that did not happen while the tool reported success.
    """
    blocks = []
    for m in _SYM_RE.finditer(src):
        start = m.start() + 1
        depth, i = 0, start
        while True:
            c = src[i]
            if c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
                if depth == 0:
                    break
            i += 1
        blocks.append((start, i + 1, float(m.group(2)), float(m.group(3)), int(m.group(4))))
    if len(blocks) != src.count("(lib_id "):
        raise SystemExit(f"text: read {len(blocks)} symbol instances in copperhead's block form, and the "
                         f"sheet has {src.count('(lib_id ')} '(lib_id' tokens - a second textual form is "
                         "present and this edit would silently skip it (SKILL.md, the trap index)")
    return blocks


def unmirror_units(src, keys):
    """Remove the `(mirror ...)` node from the named `REF:UNIT` instances, before anything else runs.

    WHY THIS IS A TEXT EDIT AND NOT AN OP. akcli 0.22.0's `set_component_transform` takes a
    DESIGNATOR and cannot reach one unit of a multi-unit part, so there is no operation that
    un-mirrors a single unit; `place_ops` refuses such a unit rather than silently placing it at a
    transform it cannot control. copperhead mirrors a unit when its own placement wants the inputs
    the other way up - it drafted this circuit's `U2` with unit 2 mirrored in x - and a repair that
    re-places everything has no use for that choice.

    It runs FIRST, before `place_ops`, so every later step sees the sheet in the one transform it
    can reason about: rotation 0, unmirrored.

    Refuses a key that is not mirrored, so the list cannot outlive the draft that needed it.
    """
    out, last, seen = [], 0, set()
    blocks = _instance_blocks(src)
    units_of = {}
    for start, end, _, _, _ in blocks:
        r = _REF_RE.search(src[start:end]).group(1)
        units_of[r] = units_of.get(r, 0) + 1
    for start, end, _, _, _ in blocks:
        text = src[start:end]
        reference = _REF_RE.search(text).group(1)
        unit = _UNIT_RE.search(text)
        key = instance_key(reference, int(unit.group(1)) if unit else 1, units_of[reference])
        if key not in keys:
            continue
        m = _MIRROR_RE.search(text)
        if m is None:
            raise SystemExit(f"unmirror: {key}'s placement line is not in the expected form")
        if not (m.group(1) or m.group(2)):
            raise SystemExit(f"unmirror: {key} is named in layout.UNMIRROR_UNITS and the draft does "
                             "not mirror it. Drop the entry rather than carrying it: a draft that "
                             "stopped mirroring it is the thing you want to notice.")
        seen.add(key)
        # Rebuild the placement line without its mirror node, keeping everything else byte for byte.
        line = m.group(0)
        at_end = line.index(")") + 1
        out.append(src[last:start + m.start()])
        out.append(line[:at_end] + "\n")
        last = start + m.end()
    missing = sorted(set(keys) - seen)
    if missing:
        raise SystemExit(f"unmirror: layout.UNMIRROR_UNITS names instances this sheet has not got: {missing}")
    out.append(src[last:])
    return "".join(out), len(seen)


def set_fields(src, layout):
    """Every instance's Reference and Value as literals from `layout.FIELDS` (offsets in mm from
    the symbol's origin, and a justification), never copied from the draft, and every field
    horizontal: field angle = symbol rotation mod 180 (TOOLING.md repair class 5 - a field renders
    horizontal when symbol rotation + field angle is a multiple of 180). A hidden field stays
    hidden. Refuses a part not at `layout.PARTS`'s place."""
    blocks = _instance_blocks(src)

    units_of = {}
    for start, end, _, _, _ in blocks:
        r = _REF_RE.search(src[start:end]).group(1)
        units_of[r] = units_of.get(r, 0) + 1

    out, last, seen = [], 0, set()
    for start, end, x, y, rot in blocks:
        text = src[start:end]
        reference = _REF_RE.search(text).group(1)
        unit = _UNIT_RE.search(text)
        key = instance_key(reference, int(unit.group(1)) if unit else 1, units_of[reference])
        if key not in layout.PARTS:
            raise SystemExit(f"text: {key} is on the sheet and not in layout.PARTS")
        mm_ = _MIRROR_RE.search(text)
        if mm_ is None:
            raise SystemExit(f"text: {key}'s placement line is not in the expected form")
        mirror = mm_.group(1) or mm_.group(2) or "none"
        px, py, prot, pmirror = layout.PARTS[key]
        if (round(x / MIL), round(y / MIL), rot, mirror) != (px, py, prot, pmirror):
            raise SystemExit(f"text: {key} is at {(round(x / MIL), round(y / MIL), rot, mirror)}, "
                             f"not layout.PARTS's {layout.PARTS[key]}")
        if key not in layout.FIELDS:
            raise SystemExit(f"text: layout.FIELDS has no placement for {key}")
        # KiCad applies a justification in the SYMBOL's frame, so a part at rotation 90 or 180, or
        # mirrored left to right, renders a "left" field right-justified. FIELDS says how a field
        # should READ, so the swap is applied here (carried from draughting/pages/text_edits.py).
        swap = (rot in (90, 180)) != (mirror == "y")
        flip = {"left": "right", "right": "left"} if swap else {}
        plan = {f: (x + dx, y + dy, rot % 180, flip.get(just, just))
                for f, (dx, dy, just) in layout.FIELDS[key].items()}

        def one(m, plan=plan):
            fx, fy, a, justify = plan[m.group(1)]
            just = f" (justify {justify})" if justify else ""
            return (f'(property "{m.group(1)}" "{m.group(2)}" (at {round(fx, 3):g} {round(fy, 3):g} {a})\n'
                    f'{m.group(3)}(effects (font (size 1.27 1.27)){just}{m.group(5) or ""})')

        new, n = _PROP_RE.subn(one, text)
        if n != 2:
            raise SystemExit(f"text: {key} has {n} Reference/Value fields in the expected form, not 2")
        seen.add(key)
        out.append(src[last:start])
        out.append(new)
        last = end
    out.append(src[last:])
    if seen != set(layout.PARTS):
        raise SystemExit(f"text: layout.PARTS places {sorted(set(layout.PARTS) - seen)}, which the sheet lacks")
    return "".join(out), len(seen)


def set_rect(src, rect):
    """The group rectangle and its caption, to `layout.RECT` (TOOLING.md repair class 8: there is
    no akcli op for a group rectangle). The caption's TEXT is copperhead's; only its place moves."""
    rect_re = re.compile(r'\(rectangle \(start [-\d.]+ [-\d.]+\) \(end [-\d.]+ [-\d.]+\)\n'
                         r'\t\t\(stroke \(width 0\.3\) \(type dash\)')
    if len(rect_re.findall(src)) != 1:
        raise SystemExit("text: expected exactly one group rectangle in copperhead's form")
    src = rect_re.sub(f'(rectangle (start {rect[0]:g} {rect[1]:g}) (end {rect[2]:g} {rect[3]:g})\n'
                      '\t\t(stroke (width 0.3) (type dash)', src)
    cap_re = re.compile(r'\n\t\(text "([^"]*)" \(at [-\d.]+ [-\d.]+ 0\)(?=\n)')
    if len(cap_re.findall(src)) != 1:
        raise SystemExit("text: expected exactly one group caption")
    return cap_re.sub(lambda m: f'\n\t(text "{m.group(1)}" (at {rect[0] + 2:g} {rect[1] + 2:g} 0)', src)
