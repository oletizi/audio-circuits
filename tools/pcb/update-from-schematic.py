"""The `pcbnew` half of the headless "Update PCB from Schematic".

WHAT THIS IS. KiCad's GUI menu item Tools > Update PCB from Schematic is driven
by `BOARD_NETLIST_UPDATER`, a class the SWIG bindings do not expose - the
expression `[n for n in dir(pcbnew) if 'NETLIST' in n.upper()]` is empty - and
`kicad-cli` has no equivalent verb (its `pcb` surface is only
`{drc,export,import,render,upgrade}`). The bindings DO expose every primitive
the updater needs, so this script does the updater's job with those primitives
and lets KiCad itself write the board file. That is deliberate: nothing here
hand-authors footprint s-expressions.

WHY PYTHON AT ALL. Only because `pcbnew` lives inside KiCad's bundled
interpreter. This file is therefore as thin as it can be: it reads an
instruction file, makes the calls, saves the board, and prints a one-line JSON
summary. It VALIDATES NOTHING and contains no fallbacks - every refusal lives in
`tools/pcb/update-from-schematic.ts`, which is where this repository's tests
run, and that TypeScript half re-reads the written file rather than believing
the summary printed below.

Usage: python3 update-from-schematic.py <instructions.json>
"""
import json
import sys

import pcbnew


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: update-from-schematic.py <instructions.json>")
    with open(sys.argv[1]) as handle:
        spec = json.load(handle)

    board = pcbnew.LoadBoard(spec["boardIn"])

    for item in spec["footprints"]:
        footprint = pcbnew.FootprintLoad(item["libraryDir"], item["footprintName"])
        if footprint is None:
            raise SystemExit(
                "pcbnew.FootprintLoad returned nothing for %s in %s, although the TypeScript half "
                "found that file on disk" % (item["footprintName"], item["libraryDir"])
            )
        # FootprintLoad returns a footprint whose FPID has an EMPTY library
        # nickname, which schematic parity reports as "<Name> doesn't match
        # footprint given by symbol (<Lib>:<Name>)" - a real mismatch that is
        # NOT a "Missing footprint", so a weak check sails past it. Setting the
        # netlist's full Library:Name string is the cure.
        footprint.SetFPIDAsString(item["fpid"])
        footprint.SetReference(item["reference"])
        footprint.SetValue(item["value"])
        # The schematic's own fields, already filtered by the TypeScript half
        # (Reference, Value and Footprint are set by their own calls above).
        # Without them parity reports "Field 'Description' differs" and
        # "Field 'Datasheet' differs" - again not a "Missing footprint".
        for name, value in item["fields"].items():
            footprint.SetField(name, value)
        footprint.SetPath(pcbnew.KIID_PATH(item["path"]))
        # The symbol's fabrication flags, each SET when the netlist carries it and CLEARED when it does not, as
        # KiCad's own BOARD_NETLIST_UPDATER does (board_netlist_updater.cpp at 10.0.5). A library footprint can
        # carry exclude_from_bom of its own (Connector_Wire:SolderWire-*, the SJ1-3523N); left alone, parity
        # reports "'Exclude from bill of materials' settings differ" against a symbol that is in the BOM.
        attributes = footprint.GetAttributes()
        for flag, bit in (
            ("dnp", pcbnew.FP_DNP),
            ("exclude_from_bom", pcbnew.FP_EXCLUDE_FROM_BOM),
            ("exclude_from_pos_files", pcbnew.FP_EXCLUDE_FROM_POS_FILES),
        ):
            attributes = attributes | bit if flag in item["flags"] else attributes & ~bit
        footprint.SetAttributes(attributes)
        # KNOWN, NOT CHANGED HERE: pcbnew.FromMM truncates (int(mm * 1e6)), so a staging-grid figure whose float product
        # falls just short of its nanometre count lands 1 nm low. kicad_nm.nm is the nearest nanometre and is what
        # footprint-poses.py uses for poses that are read back exactly (CR-BENCH-ANCHOR-NANOMETRE). This is the populate
        # grid every footprint is later moved off, and switching it would change the bytes of re-populated committed
        # boards (and so every size-search identity bound to them), so it is left for a change that re-populates them.
        footprint.SetPosition(pcbnew.VECTOR2I(pcbnew.FromMM(item["xMm"]), pcbnew.FromMM(item["yMm"])))
        board.Add(footprint)

    for net in spec["nets"]:
        info = pcbnew.NETINFO_ITEM(board, net["name"], net["code"])
        board.Add(info)
        for member in net["members"]:
            footprint = board.FindFootprintByReference(member["ref"])
            if footprint is None:
                raise SystemExit("no footprint on the board for reference %s" % member["ref"])
            # EVERY pad of that number, not only the first. FindPadByNumber
            # returns ONE pad, so a footprint that repeats a number (a 6 mm
            # push button's 1, 1, 2, 2; a USB-C shell's four SH lugs; an
            # exposed pad split in two) was left with its other pads on no
            # net. integration/pcb/board-model-check.test.ts turned red on that.
            pads = [pad for pad in footprint.Pads() if pad.GetNumber() == member["pin"]]
            if not pads:
                raise SystemExit("footprint %s has no pad %s" % (member["ref"], member["pin"]))
            for pad in pads:
                pad.SetNet(info)

    pcbnew.SaveBoard(spec["boardOut"], board)

    netted = sum(1 for fp in board.Footprints() for pad in fp.Pads() if pad.GetNetCode() > 0)
    print(json.dumps({"footprints": len(board.Footprints()), "nettedPads": netted}))


main()
