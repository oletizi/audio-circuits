/**
 * THE HEADLESS UPDATE SETS A FOOTPRINT'S FABRICATION ATTRIBUTES FROM ITS SYMBOL, as KiCad's own Update PCB from
 * Schematic does (`BOARD_NETLIST_UPDATER`, `pcbnew/netlist_reader/board_netlist_updater.cpp` at 10.0.5: "exclude
 * from BOM", "Do not place" and "exclude from position files", each set when the netlist carries the flag and
 * CLEARED when it does not).
 *
 * WHY. A library footprint may carry `exclude_from_bom` of its own - `Connector_Wire:SolderWire-*` and
 * `Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal` both do - while the symbol it is assigned to is in the BOM.
 * Loaded as-is, the board then disagrees with its schematic, and `kicad-cli pcb drc --schematic-parity` reports
 * `footprint_symbol_mismatch` "'Exclude from bill of materials' settings differ" on each such part (measured on the
 * h7 Seed prototype's J13, J15, J17 and J18, plan 2 Task 6d). The schematic is the authority, so the board follows it.
 *
 * Real pcbnew, on the empty pt2399-core board's bytes; the netlist is a fixture so each flag can be driven alone.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { cleanUpTempScratch } from "../support/temp-scratch.ts"
import { cleanUpToolScratch, fakeExport, netlistText, scratchCircuit, toolScratchDirs } from "../support/pcb-update.ts"
import { updateBoardFromSchematic } from "../../tools/pcb/update-from-schematic.ts"
import { footprintFile } from "../kicad/footprint-library.ts"

const PRE_EXISTING_TOOL_SCRATCH = new Set(toolScratchDirs())
afterAll(() => cleanUpToolScratch(PRE_EXISTING_TOOL_SCRATCH))
afterAll(cleanUpTempScratch)

/** Its library file carries `(attr exclude_from_pos_files exclude_from_bom)`, verified on disk by the first test. */
const WIRE_PADS = "Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm"
const RESISTOR = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"

function attributesOf(boardText: string, ref: string): readonly string[] {
  const footprint = children(parseSexpr(boardText), "footprint").find((fp) =>
    children(fp, "property").some((p) => p.atoms[0] === "Reference" && p.atoms[1] === ref))
  if (footprint === undefined) throw new Error(`no footprint ${ref} on the written board`)
  return [...(child(footprint, "attr")?.atoms ?? [])].sort()
}

test("a footprint's own library flags are cleared to the symbol's, and the symbol's flags are set", () => {
  const { board, schematic } = scratchCircuit()
  const netlist = netlistText(
    [
      { ref: "J1", value: "solder wire", footprint: WIRE_PADS },
      { ref: "R1", value: "10k", footprint: RESISTOR, flags: ["dnp", "exclude_from_bom", "exclude_from_pos_files"] },
    ],
    [{ name: "A", nodes: [{ ref: "J1", pin: "1" }, { ref: "R1", pin: "1" }] }],
  )
  updateBoardFromSchematic(board, { schematicPath: schematic, exportNetlist: fakeExport(netlist) })
  const text = fs.readFileSync(board, "utf8")
  // Not vacuous: the library file itself carries both exclude flags.
  const library = fs.readFileSync(footprintFile(WIRE_PADS), "utf8")
  expect([...(child(parseSexpr(library), "attr")?.atoms ?? [])].sort()).toEqual(["exclude_from_bom", "exclude_from_pos_files"])
  // ...and they are gone from the instance, because the symbol carries none.
  expect(attributesOf(text, "J1").filter((a) => a !== "through_hole" && a !== "smd")).toEqual([])
  expect(attributesOf(text, "R1")).toEqual(["dnp", "exclude_from_bom", "exclude_from_pos_files", "through_hole"])
})
