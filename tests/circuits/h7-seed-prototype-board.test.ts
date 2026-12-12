/**
 * THE h7 SEED PROTOTYPE BOARD, AGAINST ITS SCHEMATIC AND AGAINST THE MODEL (plan 2, Task 6d).
 *
 * The board is ONE KiCad board beside the drawn schematic, `drafted/h7-seed-prototype/h7-seed-prototype/
 * h7-seed-prototype.kicad_pcb`, populated from the schematic's netlist (`make pcb-update`) with the footprints its
 * pages carry, and holding the main board and both hung footswitch boards as a snap-off panel. These tests read the
 * COMMITTED board: a board a person or a later step changed is checked as it is on disk.
 *
 * Two independent checks, and why both: KiCad's schematic parity compares the board with the pages; the model check
 * (`boardAgainstModel`) compares it with the canonical model the pages were drawn from, by connectivity, since the
 * board carries the schematic's net names. A fault the pages and the board shared would pass parity and fail here.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { BOARD_PARTITION, HUNG_BOARD_PARTS, HUNG_BOARD_REFS } from "../../circuits/h7-seed-prototype/layout/partition.ts"
import { H7_MODEL_CONTEXT } from "../../circuits/h7-seed-prototype/layout/model-boards.ts"
import { CROSS_BOARD_NETS } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { POWER_NETS } from "../../circuits/h7-seed-prototype/layout/net-classes.ts"
import { boardPath, loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { boardAgainstModel, netCorrespondence, readBoardFootprints } from "../../tools/pcb/board-model-check.ts"
import { modelParts } from "../../tools/pcb/model-board.ts"
import { modelPartitionJson, MODEL_PARTITION_FILE } from "../../tools/pcb/model-partition.ts"
import { verifyFabStandard } from "../../tools/pcb/fab-standard.ts"
import { isInClass, surveyNetClasses } from "../../tools/pcb/netclass-survey.ts"
import { runDrc, type DrcReport } from "../../tools/pcb/drc.ts"
import { verdictOf } from "../../tools/pcb/drc-policy.ts"
import { loadBoardGeometry } from "../../tools/pcb/geometry-source.ts"
import { compareBoardToNetlist } from "../../tools/pcb/board-netlist-compare.ts"
import { defaultExportNetlist } from "../../tools/pcb/update-io.ts"
import { importNetlist, type ImportedNetlist } from "../../lib/kicad/netlist.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { afterAll } from "bun:test"
import { pausedBoxTest } from "../support/box-paused.ts"

afterAll(cleanUpTempScratch)

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype")
const config = loadPcbBoardConfig(DIR)
const BOARD = boardPath(config)
const network = h7SeedPrototype()
const REFS = BOARD_PARTITION.panel
const BOARD_ONLY = ["MB1", "MB2", "MB3", "MB4", "MH1", "MH2", "MH3", "MH4", "MH5", "MH6", "MH7", "MH8"]

let drc: DrcReport | undefined
/** One real parity DRC run, shared: kicad-cli takes several seconds on 311 footprints. */
function report(): DrcReport {
  drc ??= runDrc(BOARD, { parity: "kicad", schematicPath: path.join(DIR, `${config.basename}.kicad_sch`) })
  return drc
}

describe("the partition", () => {
  test("the board's partition is the whole model, each designator once", () => {
    expect(new Set(REFS).size).toBe(REFS.length)
    expect([...REFS].sort()).toEqual(network.components.map((c) => DESIGNATORS[c.id] ?? `<${c.id}>`).sort())
    expect(REFS.length).toBe(299)
  })
  test("each hung board holds its footswitch and its lead's solder pads, by the model's ids", () => {
    expect(HUNG_BOARD_PARTS).toEqual({ fsw1: { panel_sw_fsw1: "SW7", panel_j_fsw1_hung: "J13" }, fsw2: { panel_sw_fsw2: "SW8", panel_j_fsw2_hung: "J15" } })
    expect(HUNG_BOARD_REFS).toEqual({ fsw1: ["J13", "SW7"], fsw2: ["J15", "SW8"] })
  })
})

describe("the board against the model", () => {
  pausedBoxTest("the board agrees with the whole model: parts, footprints, pads, connectivity, NC pads", () => {
    expect(boardAgainstModel(BOARD, network, DESIGNATORS, REFS, H7_MODEL_CONTEXT)).toEqual({
      missingParts: [], extraParts: [], footprintMismatches: [], missingPads: [], extraPads: [], padNetMismatches: [], ncConnected: [], exemptPadsNetted: [],
    })
    // Not vacuous: every model part is on the board, and the only other footprints are the named board hardware.
    const onBoard = readBoardFootprints(BOARD).map((f) => f.ref).sort()
    expect(onBoard).toEqual([...REFS, ...BOARD_ONLY].sort())
  })
  pausedBoxTest("the committed model partition is the model's, and two generations are byte-identical", () => {
    const first = modelPartitionJson(network, DESIGNATORS, REFS, H7_MODEL_CONTEXT)
    const second = modelPartitionJson(h7SeedPrototype(), DESIGNATORS, [...REFS].reverse(), H7_MODEL_CONTEXT)
    expect(second).toBe(first)
    expect(fs.readFileSync(path.join(DIR, MODEL_PARTITION_FILE), "utf8")).toBe(first)
  })
  test("the cross-board nets are exactly the nets a hung-board part shares with a main-board part", () => {
    const hung = new Set([...HUNG_BOARD_REFS.fsw1, ...HUNG_BOARD_REFS.fsw2])
    const footprints = readBoardFootprints(BOARD).filter((f) => !BOARD_ONLY.includes(f.ref))
    const netsOf = (keep: (ref: string) => boolean) => new Set(footprints.filter((f) => keep(f.ref)).flatMap((f) => f.pads.map((p) => p.net)).filter((n) => n !== ""))
    const onMain = netsOf((r) => !hung.has(r))
    const shared = [...netsOf((r) => hung.has(r))].filter((n) => onMain.has(n)).sort()
    expect(shared).toEqual(CROSS_BOARD_NETS.map((n) => n.net).sort())
  })
})

describe("the project's board settings", () => {
  test("the fab standard holds on the .kicad_pro, with exactly CR-SEED-POWER-NETCLASS's nets in Power", () => {
    verifyFabStandard(path.join(DIR, `${config.basename}.kicad_pro`))
    const pairs = netCorrespondence(modelParts(network, DESIGNATORS, REFS, H7_MODEL_CONTEXT), readBoardFootprints(BOARD))
    const power = new Set(POWER_NETS.map((n) => {
      const board = pairs.get(n)
      if (board === undefined) throw new Error(`Power net ${n} has no board net`)
      return board
    }))
    const survey = surveyNetClasses(BOARD)
    for (const net of Object.keys(survey.nets)) expect({ net, power: isInClass(survey, net, "Power") }).toEqual({ net, power: power.has(net) })
    expect(survey.classes["Power"]).toEqual({ trackWidthMm: 0.5, clearanceMm: 0.25, viaDiameterMm: 0.8 })
    expect(survey.classes["Default"]).toEqual({ trackWidthMm: 0.3, clearanceMm: 0.25, viaDiameterMm: 0.8 })
    // The patterns are the Power nets' schematic names, one each.
    const project: unknown = JSON.parse(fs.readFileSync(path.join(DIR, `${config.basename}.kicad_pro`), "utf8"))
    const settings = typeof project === "object" && project !== null && "net_settings" in project ? project.net_settings : undefined
    const patterns = typeof settings === "object" && settings !== null && "netclass_patterns" in settings ? settings.netclass_patterns : undefined
    if (!Array.isArray(patterns)) throw new Error("the .kicad_pro has no net_settings.netclass_patterns list")
    const named = patterns.map((p: unknown) => (typeof p === "object" && p !== null && "pattern" in p ? p.pattern : undefined))
    expect([...named].sort()).toEqual([...power].sort())
  })
})

describe("the board against the schematic's netlist, uncapped", () => {
  let netlist: ImportedNetlist | undefined
  /** The committed pages' netlist, exported with the real kicad-cli. */
  function pages(): ImportedNetlist {
    if (netlist !== undefined) return netlist
    const out = path.join(freshTempScratch("h7-board-netlist-"), "pages.net")
    defaultExportNetlist(path.join(DIR, `${config.basename}.kicad_sch`), out)
    netlist = importNetlist(fs.readFileSync(out, "utf8"))
    return netlist
  }
  test("every pin the netlist names is on its net on the board, and every netted pad is one it names: 824 of 824, no mismatch", () => {
    const result = compareBoardToNetlist(readBoardFootprints(BOARD), pages())
    expect(result.mismatches).toEqual([])
    expect(result.pins).toBe(824)
    expect(result.padKeys).toBe(824)
  }, 60000)
  test("control: one pad moved to the wrong net is reported", () => {
    const footprints = readBoardFootprints(BOARD).map((f) =>
      f.ref !== "C1" ? f : { ...f, pads: f.pads.map((p, i) => (i === 0 ? { ...p, net: "/GND_NOT_THIS" } : p)) })
    const moved = footprints.find((f) => f.ref === "C1")?.pads[0]
    if (moved === undefined) throw new Error("C1 has no pads")
    expect(compareBoardToNetlist(footprints, pages()).mismatches.map((m) => [m.ref, m.pad, m.board])).toContainEqual(["C1", moved.number, "/GND_NOT_THIS"])
  }, 60000)
})

describe("KiCad's DRC with schematic parity", () => {
  test("parity: no missing, extra or mismatched footprint; every finding is 10.0.5's false net_conflict on an auto-named net", () => {
    const r = report()
    expect(r.netlistComponents).toBe(299)
    expect(r.schematicParity.filter((p) => p.type !== "net_conflict")).toEqual([])
    // Upstream https://gitlab.com/kicad/code/kicad/-/work_items/26065, fixed for 10.0.9: the CLI's parity netlist has
    // no pin for a pad on an auto-named net. RECORDED, NOT SUPPRESSED: the policy below still fails on them, and an
    // item on a labelled net, or of any other description, fails this test.
    for (const item of r.schematicParity) {
      expect(item.description).toBe("No corresponding pin found in schematic")
      const net = item.items?.[0]?.description.match(/\[(.*)\] of /)?.[1] ?? "<no net>"
      expect({ net, auto: /^(Net|unconnected)-\(/.test(net) }).toEqual({ net, auto: true })
    }
    // 199 is KiCad's per-type cap (drc_engine.cpp ERROR_LIMIT), not the count (407, decisions.md "Findings recorded
    // for the controller"). THIS LINE IS EXPECTED TO FAIL once the pinned KiCad reaches 10.0.9, where the false
    // conflicts go: then parity should report none, so replace this block with an assertion that schematicParity is
    // empty and drop the auto-named-net loop above. The uncapped comparison below does not depend on either.
    expect(r.schematicParity.length).toBe(199)
    expect(verdictOf(r, { routed: false }).pass).toBe(false)
  }, 120000)

  test("DRC: no malformed outline, nothing in a keep-out, no courtyard overlap", () => {
    const r = report()
    expect(r.violations.filter((v) => v.type === "invalid_outline" || v.type === "items_not_allowed")).toEqual([])
    // The six pot/button alternatives (R18) and the three wall-jack pairs (R19) are allowed by the board's .kicad_dru,
    // pair by pair. The three pot/pot terminal collisions of layout B (RV5/RV8, RV6/RV9, RV7/RV10) went with the
    // owner's quarter turn of RV5, RV6, RV9 and RV10 (docs/known-gaps.md G324).
    const pairs = r.violations.filter((v) => v.type === "courtyards_overlap")
      .map((v) => (v.items ?? []).map((i) => i.description.replace(/^Footprint /, "")).sort().join("/")).sort()
    expect(pairs).toEqual([])
  }, 120000)

  test("the soldered lead's nets show as unconnected between boards, and the allowance names them", async () => {
    const geometry = await loadBoardGeometry(config)
    if (geometry.crossBoard === undefined) throw new Error("the board's geometry declares no crossBoard")
    const verdict = verdictOf(report(), { routed: false, crossBoard: geometry.crossBoard })
    // Unrouted: GND's ratsnest reaches each hung board's switch from the main board. J13 and J15 are still parked, so
    // the switched lines' gaps run to the parked block, which is on no board and is NOT expected.
    // A gap is between two boards, unordered: KiCad lists an unconnected item's two pads in whichever order its
    // ratsnest gives, and moving unrelated GND pads (G324's pot turn) flipped J1/SW7's to "main to fsw1". So each gap's
    // two boards are compared sorted.
    const unordered = (g: string): string => {
      const m = /^(.*): (\S+) to (\S+) \(/.exec(g)
      if (m === null || m[1] === undefined || m[2] === undefined || m[3] === undefined) throw new Error(`not a cross-board gap label: ${g}`)
      return `${m[1]}: ${[m[2], m[3]].sort().join(" / ")}`
    }
    expect(verdict.expectedCrossBoard.map(unordered).sort()).toEqual(["/GND: fsw1 / main", "/GND: fsw2 / main"])
  }, 120000)
})
