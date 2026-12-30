/**
 * THE h7 SEED STACK'S SIX MODULE BOARDS, POPULATED FROM THEIR APPROVED PAGES (plan 4 Task 3; G356 sets the controls board
 * aside). Each board is one KiCad board beside its pages, `drafted/h7-seed-stack/h7-seed-stack-<board>/<board>.kicad_pcb`,
 * populated by `make pcb-update` from the root's netlist. These tests read the COMMITTED boards.
 *
 * Two independent checks per board, as for the bench: KiCad's schematic parity against the pages, and the model check
 * (`boardAgainstModel`) against the stack's model, by connectivity.
 *
 * WHAT DRC IS NOT YET HELD TO. Task 4 drew the outline, locked the header (J38, J39) and added the standoff holes
 * (MH1-MH4, board-only footprints); until Task 6 places the parts, every other footprint is parked below the outline. So
 * beyond parity, each error DRC reports is put in one of three named classes and held there: a parked footprint's copper
 * at the board edge; a finding between two pads of ONE footprint (the TO-92's own 0.22 pad gap and 0.15 ring, which the
 * bench's G339 rules judge by the footprint's geometry, and which this stack's `.kicad_dru` takes up with the routing
 * criteria of Task 5); and a finding between TWO footprints, which only placement can settle. A finding in none of them
 * fails, and so does any finding that names an anchor.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { drawnBoardNetwork } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import { heightsOf } from "../../circuits/h7-seed-stack/layout/heights.ts"
import { boardRefs, LAID_OUT_BOARDS, STACK_MODEL_CONTEXT, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { stackPowerPatterns } from "../../drafted/h7-seed-stack/tools/board-settings.ts"
import { boardPath, loadPcbBoardConfig, schematicPath } from "../../tools/pcb/board-config.ts"
import { boardAgainstModel, readBoardFootprints } from "../../tools/pcb/board-model-check.ts"
import { compareBoardToNetlist } from "../../tools/pcb/board-netlist-compare.ts"
import { runDrc, type DrcReport } from "../../tools/pcb/drc.ts"
import type { ReportItem } from "../../tools/pcb/drc-report.ts"
import { verifyFabStandard } from "../../tools/pcb/fab-standard.ts"
import { modelPartitionJson, MODEL_PARTITION_FILE } from "../../tools/pcb/model-partition.ts"
import { isInClass, surveyNetClasses } from "../../tools/pcb/netclass-survey.ts"
import { defaultExportNetlist } from "../../tools/pcb/update-io.ts"
import { importNetlist } from "../../lib/kicad/netlist.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const dirOf = (board: LaidOutBoard): string => path.resolve(import.meta.dir, `../../drafted/h7-seed-stack/h7-seed-stack-${board.replace("_", "-")}`)

/** The footprint a DRC item names: "... of Q1" for a pad, "Footprint R10" for a body, undefined for the board itself. */
function footprintOf(description: string): string | undefined {
  return /^Footprint (\S+)$/.exec(description)?.[1] ?? / of (\S+)$/.exec(description)?.[1]
}

/** The footprints Task 4 locks or adds on every board: the header's two parts and the four standoff holes. */
const ANCHORS = new Set(["J38", "J39", "MH1", "MH2", "MH3", "MH4"])

/** Which named class an error is in, or undefined when it is in none. */
export function errorClass(v: ReportItem): "parked-at-edge" | "within-footprint" | "between-footprints" | undefined {
  const items = (v.items ?? []).map((i) => i.description)
  const refs = items.map((d) => footprintOf(d))
  if (refs.some((r) => r !== undefined && ANCHORS.has(r))) return undefined
  if (v.type === "copper_edge_clearance" && items.length === 2 && items.some((d) => d.endsWith("on Edge.Cuts"))) {
    return refs.some((r) => r !== undefined) ? "parked-at-edge" : undefined
  }
  if (refs.length === 0 || refs.length > 2 || refs.some((r) => r === undefined)) return undefined
  // One item (a pad's own ring) or two of one footprint is within it; two footprints is between them.
  return refs.length === 1 || refs[0] === refs[1] ? "within-footprint" : "between-footprints"
}

const WITHIN_FOOTPRINT_TYPES = new Set(["clearance", "annular_width"])

for (const board of LAID_OUT_BOARDS) {
  describe(`the ${board} board`, () => {
    const dir = dirOf(board)
    const config = loadPcbBoardConfig(dir)
    const pcb = boardPath(config)
    const network = drawnBoardNetwork(board)
    const refs = boardRefs(board)
    let drc: DrcReport | undefined
    const report = (): DrcReport => (drc ??= runDrc(pcb, { parity: "kicad", schematicPath: schematicPath(config) }))

    test("pcb-board.json names the stack's model module for this board", () => {
      expect(config.modelBoard).toBe(board)
      expect(config.model).toBe(path.resolve(dir, `../../../circuits/h7-seed-stack/layout/model-boards/${board.replace("_", "-")}.ts`))
    })

    test("the board agrees with its model", () => {
      expect(boardAgainstModel(pcb, network, STACK_DESIGNATORS, refs, STACK_MODEL_CONTEXT)).toEqual({
        missingParts: [], extraParts: [], footprintMismatches: [], missingPads: [], extraPads: [], padNetMismatches: [], ncConnected: [], exemptPadsNetted: [],
      })
      // Not vacuous: every model part is on the board and nothing else is but the four standoff holes (Task 4), and every
      // numbered pad carries a net.
      const footprints = readBoardFootprints(pcb)
      expect(footprints.map((f) => f.ref).sort()).toEqual([...refs, "MH1", "MH2", "MH3", "MH4"].sort())
      expect(footprints.flatMap((f) => f.pads.filter((p) => p.number !== "" && p.net === "").map((p) => `${f.ref}.${p.number}`))).toEqual([])
    })

    test("the committed model partition is the model's", () => {
      expect(fs.readFileSync(path.join(dir, MODEL_PARTITION_FILE), "utf8")).toBe(modelPartitionJson(network, STACK_DESIGNATORS, refs, STACK_MODEL_CONTEXT))
    })

    test("every pin of the pages' netlist is on its net on the board", () => {
      const out = path.join(freshTempScratch("h7-stack-board-netlist-"), "pages.net")
      defaultExportNetlist(schematicPath(config), out)
      const result = compareBoardToNetlist(readBoardFootprints(pcb), importNetlist(fs.readFileSync(out, "utf8")))
      expect(result.mismatches).toEqual([])
      expect(result.pins).toBe(result.padKeys)
    }, 60000)

    test("DRC parity with the schematic is clean (unrouted), and every other error is in a named class", () => {
      const r = report()
      expect(r.netlistComponents).toBe(refs.length)
      expect(r.schematicParity).toEqual([])
      const errors = r.violations.filter((v) => v.severity === "error")
      expect(errors.filter((v) => errorClass(v) === undefined).map((v) => `${v.type}: ${v.description}`)).toEqual([])
      expect(errors.filter((v) => v.type === "invalid_outline")).toEqual([])
      expect(errors.filter((v) => errorClass(v) === "within-footprint" && !WITHIN_FOOTPRINT_TYPES.has(v.type)).map((v) => v.type)).toEqual([])
    }, 180000)

    test("the fab standard holds on the .kicad_pro, and Power is exactly the board's Power nets", () => {
      const project = path.join(dir, `${config.basename}.kicad_pro`)
      verifyFabStandard(project)
      const out = path.join(freshTempScratch("h7-stack-board-power-"), "pages.net")
      defaultExportNetlist(schematicPath(config), out)
      const power = new Set(stackPowerPatterns(board, importNetlist(fs.readFileSync(out, "utf8"))))
      const survey = surveyNetClasses(pcb)
      for (const net of Object.keys(survey.nets)) expect({ net, power: isInClass(survey, net, "Power") }).toEqual({ net, power: power.has(net) })
      expect(survey.classes["Power"]).toEqual({ trackWidthMm: 0.5, clearanceMm: 0.25, viaDiameterMm: 0.8 })
      expect(survey.classes["Default"]).toEqual({ trackWidthMm: 0.3, clearanceMm: 0.25, viaDiameterMm: 0.8 })
    }, 60000)

    test("every footprint on the board has a sourced height, and none is listed that the board lacks", () => {
      // The standoff holes stand nothing: the spacer through each is the standoff itself (`frame.ts` STANDOFF).
      const onBoard = [...new Set(readBoardFootprints(pcb).filter((f) => !/^MH\d$/.test(f.ref)).map((f) => f.fpid))].sort()
      const heights = heightsOf(board)
      expect(Object.keys(heights).sort()).toEqual(onBoard)
      for (const h of Object.values(heights)) expect(h.source.length).toBeGreaterThan(20)
    })
  })
}
