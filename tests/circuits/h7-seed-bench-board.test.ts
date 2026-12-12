/**
 * THE h7 SEED BENCH BOARD, POPULATED FROM ITS APPROVED PAGES (h7 Seed bench board plan, Task 7).
 *
 * The board is one KiCad board beside the pages, `drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb`,
 * populated by `make pcb-update` from the root's netlist with the footprints the pages carry. These tests read the
 * COMMITTED board, so a board a later step changed is checked as it is on disk.
 *
 * Two independent checks, as for the box version: KiCad's schematic parity compares the board with the pages; the
 * model check (`boardAgainstModel`) compares it with the bench's own model, by connectivity. A fault the pages and the
 * board shared would pass parity and fail the model check.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { benchLayoutData, BENCH_FRAME } from "../../circuits/h7-seed-bench/layout/layout-data.ts"
import { BENCH_HEIGHTS } from "../../circuits/h7-seed-bench/layout/heights.ts"
import { BOARD_PARTITION, H7_BENCH_MODEL_CONTEXT, MODEL_BOARD_SOURCE } from "../../circuits/h7-seed-bench/layout/model-boards.ts"
import { POWER_NETS } from "../../circuits/h7-seed-bench/layout/net-classes.ts"
import { benchSeedToBoard } from "../../circuits/h7-seed-bench/layout/seed.ts"
import { MOUNTING_HOLE_FOOTPRINT } from "../../circuits/h7-seed-bench/layout/board-geometry.ts"
import { boardPath, loadPcbBoardConfig, schematicPath } from "../../tools/pcb/board-config.ts"
import { boardAgainstModel, netCorrespondence, readBoardFootprints } from "../../tools/pcb/board-model-check.ts"
import { modelParts } from "../../tools/pcb/model-board.ts"
import { modelPartitionJson, MODEL_PARTITION_FILE } from "../../tools/pcb/model-partition.ts"
import { verifyFabStandard } from "../../tools/pcb/fab-standard.ts"
import { isInClass, surveyNetClasses } from "../../tools/pcb/netclass-survey.ts"
import { runDrc, type DrcReport } from "../../tools/pcb/drc.ts"
import { verdictOf } from "../../tools/pcb/drc-policy.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { benchRules, heightFor, heightRules, requireProfileHeights } from "../../tools/pcb/height-rules.ts"
import { compareBoardToNetlist } from "../../tools/pcb/board-netlist-compare.ts"
import { defaultExportNetlist } from "../../tools/pcb/update-io.ts"
import { importNetlist } from "../../lib/kicad/netlist.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const config = loadPcbBoardConfig(DIR)
const BOARD = boardPath(config)
const PROJECT = path.join(DIR, `${config.basename}.kicad_pro`)
const network = h7SeedBench()
const REFS = BOARD_PARTITION.bench
/** The board-only hardware Task 8's geometry step writes (CR-BENCH-MOUNTING). */
const BOARD_ONLY = ["MH1", "MH2", "MH3", "MH4"]

let drc: DrcReport | undefined
/** One real parity DRC run, shared: kicad-cli takes several seconds on the whole board. */
function report(): DrcReport {
  drc ??= runDrc(BOARD, { parity: "kicad", schematicPath: schematicPath(config) })
  return drc
}

describe("the board's declaration", () => {
  test("pcb-board.json names the bench's model, partition, geometry board, layout data and pour subject", () => {
    expect(config.basename).toBe("h7-seed-bench")
    expect(config.modelBoard).toBe("bench")
    expect(config.geometryBoard).toBe("bench")
    expect(config.model).toBe(path.resolve(DIR, "../../../circuits/h7-seed-bench/layout/model-boards.ts"))
    expect(config.layoutData).toBe(path.resolve(DIR, "../../../circuits/h7-seed-bench/layout/layout-data.ts"))
    expect(config.projectLibraries).toEqual({ h7_seed_bench: path.resolve(DIR, "../../../circuits/h7-seed-bench/footprints.pretty") })
    expect(MODEL_BOARD_SOURCE.partition).toEqual({ bench: REFS })
  })

  test("the pour subject is GND, 3V3_PROTO and U1, by the names the board carries", () => {
    const subject = config.pourSubject
    if (subject === undefined) throw new Error("pcb-board.json declares no pourSubject")
    const pairs = netCorrespondence(modelParts(network, DESIGNATORS, REFS, H7_BENCH_MODEL_CONTEXT), readBoardFootprints(BOARD))
    expect({ ...subject }).toEqual({ groundNet: pairs.get("GND") ?? "<GND unpaired>", supplyNet: pairs.get("power_3V3_PROTO") ?? "<3V3_PROTO unpaired>", icReference: "U1" })
    expect(DESIGNATORS["power_u_3v3"]).toBe("U1")
    const u1 = readBoardFootprints(BOARD).find((f) => f.ref === "U1")
    expect(u1?.pads.map((p) => p.net).sort()).toEqual(expect.arrayContaining([subject.groundNet, subject.supplyNet].sort()))
  })
})

describe("the board against the model", () => {
  test("the board agrees with the model", () => {
    expect(new Set(REFS).size).toBe(REFS.length)
    expect([...REFS].sort()).toEqual(network.components.map((c) => DESIGNATORS[c.id] ?? `<${c.id}>`).sort())
    expect(boardAgainstModel(BOARD, network, DESIGNATORS, REFS, H7_BENCH_MODEL_CONTEXT)).toEqual({
      missingParts: [], extraParts: [], footprintMismatches: [], missingPads: [], extraPads: [], padNetMismatches: [], ncConnected: [], exemptPadsNetted: [],
    })
    // Not vacuous: every model part is on the board, and the only other footprints are the four mounting holes, KiCad
    // board-only hardware with no symbol (CR-BENCH-MOUNTING, Task 8's geometry step); every numbered pad carries a net -
    // a pad the model leaves unconnected carries KiCad's unconnected-(...) net.
    // The only unnumbered pads are U15's two (Texas_DGN0008D_VSSOP-8-1EP's F.Paste and F.Mask apertures over its
    // exposed pad, on no copper layer in the installed footprint), which no net can be on.
    const footprints = readBoardFootprints(BOARD)
    expect(footprints.map((f) => f.ref).sort()).toEqual([...REFS, ...BOARD_ONLY].sort())
    expect(footprints.filter((f) => f.boardOnly).map((f) => `${f.ref} ${f.fpid}`).sort()).toEqual(BOARD_ONLY.map((ref) => `${ref} ${MOUNTING_HOLE_FOOTPRINT}`))
    const parts = footprints.filter((f) => !f.boardOnly)
    expect(parts.flatMap((f) => f.pads.filter((p) => p.number !== "" && p.net === "").map((p) => `${f.ref}.${p.number}`))).toEqual([])
    // Each hole is one unnumbered NPTH pad on no net, which is what a drilled hole is.
    expect(footprints.filter((f) => f.boardOnly).map((f) => f.pads)).toEqual(BOARD_ONLY.map(() => [{ number: "", net: "" }]))
    expect(parts.flatMap((f) => f.pads.filter((p) => p.number === "").map(() => `${f.ref} ${f.fpid}`))).toEqual([
      "U15 Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm",
      "U15 Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm",
    ])
  })

  test("the committed model partition is the model's, and two generations are byte-identical", () => {
    const first = modelPartitionJson(network, DESIGNATORS, REFS, H7_BENCH_MODEL_CONTEXT)
    const second = modelPartitionJson(h7SeedBench(), DESIGNATORS, [...REFS].reverse(), H7_BENCH_MODEL_CONTEXT)
    expect(second).toBe(first)
    expect(fs.readFileSync(path.join(DIR, MODEL_PARTITION_FILE), "utf8")).toBe(first)
  })

  test("every pin of the pages' netlist is on its net on the board, and every netted pad is one it names", () => {
    const out = path.join(freshTempScratch("h7-bench-board-netlist-"), "pages.net")
    defaultExportNetlist(schematicPath(config), out)
    const result = compareBoardToNetlist(readBoardFootprints(BOARD), importNetlist(fs.readFileSync(out, "utf8")))
    expect(result.mismatches).toEqual([])
    expect(result.pins).toBe(result.padKeys)
  }, 60000)
})

describe("KiCad's DRC with schematic parity", () => {
  test("DRC parity with the schematic is clean (unrouted)", () => {
    const r = report()
    expect(r.netlistComponents).toBe(REFS.length)
    expect(r.schematicParity.filter((p) => p.type !== "net_conflict")).toEqual([])
    // A net_conflict here is only KiCad 10.0.5's false one on an auto-named net (upstream
    // https://gitlab.com/kicad/code/kicad/-/work_items/26065, fixed for 10.0.9): its CLI parity netlist has no pin
    // for a pad on an auto-named net. Recorded, not suppressed: an item on a labelled net, or of any other
    // description, fails here, and the uncapped netlist comparison above does not depend on it.
    for (const item of r.schematicParity) {
      expect(item.description).toBe("No corresponding pin found in schematic")
      const net = item.items?.[0]?.description.match(/\[(.*)\] of /)?.[1] ?? "<no net>"
      expect({ net, auto: /^(Net|unconnected)-\(/.test(net) }).toEqual({ net, auto: true })
    }
    // 199 is KiCad's per-type cap (drc_engine.cpp ERROR_LIMIT), not the count, as on the box version's board. THIS
    // LINE IS EXPECTED TO FAIL once the pinned KiCad reaches 10.0.9, where the false conflicts go: then parity should
    // report none, so replace this block with an assertion that schematicParity is empty.
    expect(r.schematicParity.length).toBe(199)
    // Unplaced and unrouted (the outline, holes and Seed pair written by Task 8's geometry step, every other part parked off the board): the policy's verdict is
    // not a pass, and nothing here reads it as one; the parity half is what this test holds.
    expect(verdictOf(r, { routed: false }).pass).toBe(false)
  }, 180000)
})

describe("the project's board settings", () => {
  test("the fab standard holds on the .kicad_pro", () => {
    verifyFabStandard(PROJECT)
    const pairs = netCorrespondence(modelParts(network, DESIGNATORS, REFS, H7_BENCH_MODEL_CONTEXT), readBoardFootprints(BOARD))
    const power = new Set(POWER_NETS.map((n) => {
      const board = pairs.get(n)
      if (board === undefined) throw new Error(`Power net ${n} has no board net`)
      return board
    }))
    expect(power.size).toBe(POWER_NETS.length)
    const survey = surveyNetClasses(BOARD)
    for (const net of Object.keys(survey.nets)) expect({ net, power: isInClass(survey, net, "Power") }).toEqual({ net, power: power.has(net) })
    expect(survey.classes["Power"]).toEqual({ trackWidthMm: 0.5, clearanceMm: 0.25, viaDiameterMm: 0.8 })
    expect(survey.classes["Default"]).toEqual({ trackWidthMm: 0.3, clearanceMm: 0.25, viaDiameterMm: 0.8 })
    const project: unknown = JSON.parse(fs.readFileSync(PROJECT, "utf8"))
    const settings = typeof project === "object" && project !== null && "net_settings" in project ? project.net_settings : undefined
    const patterns = typeof settings === "object" && settings !== null && "netclass_patterns" in settings ? settings.netclass_patterns : undefined
    if (!Array.isArray(patterns)) throw new Error("the .kicad_pro has no net_settings.netclass_patterns list")
    const named = patterns.map((p: unknown) => (typeof p === "object" && p !== null && "pattern" in p ? p.pattern : undefined))
    expect([...named].sort()).toEqual([...power].sort())
  }, 60000)
})

describe("the layout data", () => {
  test("the layout data loads as the bench profile", () => {
    const j1 = { x: 100, y: 60, rotation: 90, side: "top" } as const
    const data = layoutData(benchLayoutData(j1), "benchLayoutData")
    if (data.bench === undefined) throw new Error("benchLayoutData did not load as the bench profile")
    expect(data.box).toBeUndefined()
    expect(data.bench).toEqual({ thickness: 1.6, tolerance: 1.0, fittedFace: "top", source: BENCH_FRAME.source })
    // the Seed's three, then J19's plug (CR-BENCH-USB-RECEPTACLE, Task 9 fix round 1)
    expect(data.volumes.map((v) => v.name)).toEqual(["Seed body", "USB-C plug (straight)", "debug cable connector", "J19 USB-C plug (straight)"])
    expect(data.outlines.map((o) => o.name)).toEqual(["Daisy Seed"])
    const rules = heightRules(data.heights, "benchLayoutData heights")
    expect(() => requireProfileHeights(rules, benchRules(data.bench), "benchLayoutData heights")).not.toThrow()
    // The Seed's plan is the Seed at the pose the sockets are at: its corners carried by the same placement.
    const corner = benchSeedToBoard(j1, { x: 0, y: 0, z: 0 })
    expect(data.outlines[0]?.polygon[0]?.x).toBeCloseTo(corner.x, 4)
    expect(data.outlines[0]?.polygon[0]?.y).toBeCloseTo(corner.y, 4)
  })

  test("every part footprint on the board has a height on record or an open one, and none is listed that the board lacks", () => {
    // Board-only hardware (the mounting holes) is not a part with a body: the height check reports it as hardware and
    // asks no height of it (tools/pcb/height-check.ts), so it is not listed.
    const onBoard = [...new Set(readBoardFootprints(BOARD).filter((f) => !f.boardOnly).map((f) => f.fpid))].sort()
    const listed = [...Object.keys(BENCH_HEIGHTS.partHeights), ...Object.keys(BENCH_HEIGHTS.openHeights)].sort()
    expect(listed).toEqual(onBoard)
    const rules = heightRules(BENCH_HEIGHTS, "BENCH_HEIGHTS")
    for (const fp of Object.keys(BENCH_HEIGHTS.partHeights)) expect(heightFor(rules, fp).source.length).toBeGreaterThan(0)
  })
})
