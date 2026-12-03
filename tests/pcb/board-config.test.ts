/**
 * `tools/pcb/board-config.ts` reads `<board dir>/pcb-board.json`, the one place
 * a board directory says which of its files the PCB tooling acts on. Nothing in
 * tools/pcb names a board any more; this is what replaced that.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { MOUNTING_FOOTPRINT } from "../../tools/pcb/mounting-hardware.ts"
import { mountingLibraryOf } from "../../tools/pcb/place-mounting-holes.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")
const PT2399 = path.join(REPO, "circuits/pt2399-core")

function scratchBoard(config: unknown): string {
  const dir = freshTempScratch("pcb-board-config-")
  fs.writeFileSync(path.join(dir, "pcb-board.json"), JSON.stringify(config))
  return dir
}

const COMPLETE = {
  basename: "demo",
  fabFloor: "floor.txt",
  projectLibraries: { demo_lib: "demo.pretty" },
}

test("loads pt2399-core's config, every path resolved against the board directory", () => {
  const config = loadPcbBoardConfig(PT2399)
  expect(config.dir).toBe(PT2399)
  expect(config.basename).toBe("pt2399-core")
  expect(config.intent).toBe(path.join(PT2399, "floorplan-intent.json"))
  expect(config.rules).toBe(path.join(PT2399, "placement-rules.json"))
  expect(config.policy).toBe(path.join(PT2399, "placement-policy.json"))
  expect(config.fabFloor).toBe(path.join(PT2399, "route-fab-floor.txt"))
  expect(config.projectLibraries).toEqual({ "pt2399-core": path.join(PT2399, "pt2399-core.pretty") })
})

test("optional intent, rules and policy stay absent when not declared", () => {
  const config = loadPcbBoardConfig(scratchBoard(COMPLETE))
  expect(config.intent).toBeUndefined()
  expect(config.rules).toBeUndefined()
  expect(config.policy).toBeUndefined()
  expect(config.projectLibraries).toEqual({ demo_lib: path.join(config.dir, "demo.pretty") })
})

test("refuses a config missing fabFloor, naming the key and the file", () => {
  const dir = scratchBoard({ basename: "demo", projectLibraries: {} })
  expect(() => loadPcbBoardConfig(dir)).toThrow(/fabFloor/)
  expect(() => loadPcbBoardConfig(dir)).toThrow(path.join(dir, "pcb-board.json"))
})

test("refuses a config missing basename or projectLibraries, naming the key", () => {
  expect(() => loadPcbBoardConfig(scratchBoard({ fabFloor: "f", projectLibraries: {} }))).toThrow(/basename/)
  expect(() => loadPcbBoardConfig(scratchBoard({ basename: "d", fabFloor: "f" }))).toThrow(/projectLibraries/)
})

test("refuses a key it does not know, rather than ignoring a typo", () => {
  expect(() => loadPcbBoardConfig(scratchBoard({ ...COMPLETE, fabflor: "x" }))).toThrow(/fabflor/)
})

test("refuses a key of the wrong type, and a directory with no pcb-board.json", () => {
  expect(() => loadPcbBoardConfig(scratchBoard({ ...COMPLETE, intent: 4 }))).toThrow(/intent/)
  expect(() => loadPcbBoardConfig(scratchBoard({ ...COMPLETE, projectLibraries: { a: 1 } }))).toThrow(/projectLibraries/)
  const empty = freshTempScratch("pcb-board-config-empty-")
  expect(() => loadPcbBoardConfig(empty)).toThrow(/pcb-board\.json/)
})

test("the mounting hole's library is found among a board's projectLibraries, and refused when absent", () => {
  const found = mountingLibraryOf(loadPcbBoardConfig(PT2399))
  expect(found.nickname).toBe("pt2399-core")
  expect(found.file).toBe(path.join(PT2399, "pt2399-core.pretty", `${MOUNTING_FOOTPRINT}.kicad_mod`))
  expect(() => mountingLibraryOf(loadPcbBoardConfig(scratchBoard(COMPLETE)))).toThrow(/exactly one of projectLibraries/)
})

test("a model-populated board names its model module (a path) and its board (a name), together or not at all", () => {
  const dir = scratchBoard({ ...COMPLETE, model: "../model.ts", modelBoard: "main" })
  const config = loadPcbBoardConfig(dir)
  expect(config.model).toBe(path.resolve(dir, "../model.ts"))
  expect(config.modelBoard).toBe("main")
  expect(() => loadPcbBoardConfig(scratchBoard({ ...COMPLETE, model: "../model.ts" }))).toThrow(/together/)
  expect(() => loadPcbBoardConfig(scratchBoard({ ...COMPLETE, modelBoard: "main" }))).toThrow(/together/)
})
