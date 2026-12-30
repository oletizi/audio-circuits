/**
 * The bench board's junction groups (plan Task 3; CR-BENCH-JUNCTION-IDS, CR-BENCH-PIN-NAMES, CR-BENCH-OFF-BOARD-PARTS,
 * CR-BENCH-JUNCTION-SYMBOLS in docs/h7-seed-bench/decisions.md).
 *
 * Held here: the sixteen groups and their pins in pad order; every jack contact the fork puts on a net has a pad and none it
 * leaves NC does (read from the fork-point snapshot, not typed); the junction designators and the retired ones; no panel part
 * left on the board; no PTV09A-6 or PJ-057AH footprint left in the bench's library; and the junction symbols.
 *
 * The 64-combination population sweep is the board test's (integration/circuits/h7-seed-bench.test.ts), run on the new ids.
 */
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"
import { DESIGNATORS, h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { parseCanonical } from "../../circuits/h7-seed-bench/equivalence.ts"
import { H7_SEED_BENCH_LIBRARY } from "../../circuits/h7-seed-bench/footprint-library.ts"
import { JUNCTION_FOOTPRINTS } from "../../circuits/h7-seed-bench/junction-footprints.ts"
import {
  H7_SEED_BENCH_SYMBOL_LIBRARY, JUNCTION_SYMBOLS, junctionSymbolLibrary,
} from "../../circuits/h7-seed-bench/junction-symbols.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { testPointIds } from "../../circuits/h7-seed-bench/test-points.ts"
import { OFF_BOARD } from "../../circuits/h7-seed-bench/off-board.ts"
import { OFF_BOARD_PARTS, THT_PARTS } from "../../circuits/h7-seed-bench/parts.ts"
import { flattenedSymbol, librarySymbols, symbolPins } from "../../lib/kicad/symbol-library.ts"
import type { Component } from "../../lib/model/types.ts"

const FIXTURES = path.resolve(import.meta.dir, "../../tests/fixtures/h7-seed-bench/fork-point")
const BOARD = h7SeedBench()

function read(file: string): string {
  const full = path.join(FIXTURES, file)
  if (!fs.existsSync(full)) throw new Error(`${full} is not there: see circuits/h7-seed-bench/FORK.md. Not defaulted: an absent pin passes for the wrong reason.`)
  return fs.readFileSync(full, "utf8")
}

function forkDesignators(): Readonly<Record<string, string>> {
  const parsed: unknown = JSON.parse(read("designators.json"))
  if (typeof parsed !== "object" || parsed === null) throw new Error("designators.json is not an object")
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(parsed)) {
    if (typeof v !== "string") throw new Error(`designators.json: ${k} is not a string`)
    out[k] = v
  }
  return out
}

function only(id: string): Component {
  const c = BOARD.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`the board has no ${id}`)
  return c
}

/** CR-BENCH-PIN-NAMES, by item, in pad order. */
const PIN_NAMES: Readonly<Record<string, readonly string[]>> = {
  "9V": ["+9V", "GND"],
  "IN L": ["T", "S"], "IN R": ["T", "S", "TN"], "OUT L": ["T", "S"], "OUT R": ["T", "S"],
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`POS${n}`, ["GND", "NODE", "VREF", "BTN"]])),
  FSW1: ["SW", "GND"], FSW2: ["SW", "GND"],
  EXP: ["T", "R", "S", "RN"], "MIDI OUT": ["T", "R", "S"], "MIDI IN": ["T", "R"],
}

describe("the sixteen junction groups", () => {
  test("the sixteen groups carry exactly CR-BENCH-PIN-NAMES's pins in order", () => {
    expect(JUNCTIONS.length).toBe(16)
    expect(JSON.stringify(Object.fromEntries(JUNCTIONS.map((g) => [g.item, Object.keys(g.pins)])))).toBe(JSON.stringify(PIN_NAMES))
    for (const g of JUNCTIONS) {
      const c = only(junctionBoardId(g))
      expect(c.kind).toBe("connector")
      expect(c.part?.value).toBe(g.item)
      expect(c.part?.footprint).toBe(JUNCTION_FOOTPRINTS[Object.keys(g.pins).join("-")])
      expect(c.part?.symbol).toBe(JUNCTION_SYMBOLS[Object.keys(g.pins).join("-")])
      expect(c.part?.mpn).toBeUndefined()
      expect(c.units.map((u) => Object.keys(u.pins))).toEqual([Object.keys(g.pins)])
      expect(g.id).toBe(`jn_${g.item.toLowerCase().replace(" ", "_")}`)
    }
  })

  test("every jack contact the fork puts on a net has a junction pin, and none it leaves NC does", () => {
    const fork = new Map(["seed-default-pot.json", "seed-default-button.json"].flatMap((f) => parseCanonical(read(f)).map((c) => [c.id, c] as const)))
    const junctions = new Map(JUNCTIONS.map((g) => [junctionBoardId(g), g]))
    for (const item of OFF_BOARD) {
      const g = junctions.get(item.junction)
      if (g === undefined) throw new Error(`OFF_BOARD names ${item.junction}, which is no junction`)
      const used = new Set<string>()
      for (const [fit, { component, wiring }] of Object.entries(item.fits)) {
        const forked = fork.get(component.id)
        if (forked === undefined) throw new Error(`${component.id} (${fit}) is not in the fork-point snapshot`)
        const netted = Object.entries({ ...forked.pins, ...Object.values(forked.units).reduce((a, u) => ({ ...a, ...u }), {}) })
          .filter(([, net]) => net !== "NC").map(([pin]) => pin).sort()
        expect(`${component.id}: ${Object.keys(wiring).sort().join(",")}`).toBe(`${component.id}: ${netted.join(",")}`)
        for (const pad of Object.values(wiring)) {
          expect(Object.keys(g.pins)).toContain(pad)
          used.add(pad)
        }
      }
      expect(`${item.junction}: ${[...used].sort().join(",")}`).toBe(`${item.junction}: ${Object.keys(g.pins).sort().join(",")}`)
    }
  })
})

describe("designators (CR-BENCH-JUNCTION-IDS)", () => {
  const fork = forkDesignators()

  test("junction designators are J22-J37 in page order; no retired designator is reused; every kept part keeps its fork designator", () => {
    const junctionIds = new Set(JUNCTIONS.map(junctionBoardId))
    const inPageOrder = BOARD.blocks.flatMap((b) => b.componentIds).filter((id) => junctionIds.has(id))
    expect(inPageOrder.length).toBe(16)
    expect(inPageOrder.map((id) => DESIGNATORS[id])).toEqual(Array.from({ length: 16 }, (_, k) => `J${22 + k}`))

    const retired = Object.entries(fork).filter(([id]) => DESIGNATORS[id] === undefined).map(([, ref]) => ref)
    const range = (letter: string, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => `${letter}${from + k}`)
    // Task 3's off-board parts, then the board codec's 83 surface-mount parts, which G343 took off the board (R37d: gaps kept).
    const codecPath = [...range("U", 8, 16), "Q2", "D7", ...range("C", 36, 71), ...range("R", 47, 82)]
    expect(codecPath.length).toBe(83)
    expect([...retired].sort()).toEqual([...range("J", 3, 7), ...range("J", 12, 18), ...range("RV", 5, 10), ...range("SW", 1, 8), ...codecPath].sort())
    const used = new Set(Object.values(DESIGNATORS))
    for (const ref of retired) expect(used.has(ref)).toBe(false)
    for (const [id, ref] of Object.entries(DESIGNATORS)) if (fork[id] !== undefined) expect(`${id} ${ref}`).toBe(`${id} ${fork[id]}`)
    expect(Object.keys(DESIGNATORS).filter((id) => fork[id] === undefined).sort()).toEqual([...junctionIds, ...testPointIds(BOARD)].sort())
  })
})

describe("the parts that left the board", () => {
  test("no rv_pos, sw_btn, sw_fsw or jack part is on the board", () => {
    const gone = /^(panel_(rv_pos|sw_btn|sw_fsw|j_fsw)|bypass_j_(in|out)_|io_j_(exp|midi_)|power_j_dc)/
    expect(BOARD.components.map((c) => c.id).filter((id) => gone.test(id))).toEqual([])
    const offMpns = new Set(Object.values(OFF_BOARD_PARTS).map((p) => p.part.mpn))
    expect(BOARD.components.filter((c) => offMpns.has(c.part?.mpn)).map((c) => c.id)).toEqual([])
  })

  test("each off-board item is the fork's part under its fork id, with its MPN and symbol and no footprint", () => {
    for (const item of OFF_BOARD) {
      for (const { component } of Object.values(item.fits)) {
        expect(component.part?.footprint).toBeUndefined()
        expect(component.part?.mpn ?? "").not.toBe("")
        expect(component.part?.symbol ?? "").not.toBe("")
      }
    }
    for (const [key, entry] of Object.entries(OFF_BOARD_PARTS)) {
      expect(`${key} ${entry.part.footprint ?? "no footprint"}`).toBe(`${key} no footprint`)
      expect(Object.keys(THT_PARTS)).not.toContain(key)
    }
  })

  test("the bench library holds no PTV09A-6 or PJ-057AH footprint, and no model part names one", () => {
    const retiredName = /PTV09A-6|PJ-057AH/
    expect(fs.readdirSync(H7_SEED_BENCH_LIBRARY).filter((f) => retiredName.test(f))).toEqual([])
    const parts = [...BOARD.components, ...OFF_BOARD.flatMap((i) => Object.values(i.fits).map((f) => f.component))]
    expect(parts.filter((c) => retiredName.test(c.part?.footprint ?? "")).map((c) => c.id)).toEqual([])
    const specs = [...Object.values(THT_PARTS), ...Object.values(OFF_BOARD_PARTS)]
    expect(specs.filter((e) => retiredName.test(e.part.footprint ?? "")).map((e) => e.part.mpn)).toEqual([])
  })
})

describe("junction symbols (CR-BENCH-JUNCTION-SYMBOLS)", () => {
  test("the committed library is what the generator writes, byte for byte", () => {
    expect(fs.readFileSync(H7_SEED_BENCH_SYMBOL_LIBRARY, "utf8")).toBe(junctionSymbolLibrary())
  })

  test("kicad-cli loads the library and exports each of the eight junction symbols, with no error", () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "h7-seed-bench-junction-symbols-"))
    try {
      const run = spawnSync(KICAD_CLI, ["sym", "export", "svg", "-o", out, H7_SEED_BENCH_SYMBOL_LIBRARY], { encoding: "utf8" })
      if (run.error !== undefined) throw new Error(`kicad-cli (${KICAD_CLI}) did not run: ${run.error.message}. KiCad is required here, not skipped`)
      expect(`${run.status} ${run.stderr}`.trim()).toBe("0")
      const names = Object.values(JUNCTION_SYMBOLS).map((libId) => libId.slice(libId.indexOf(":") + 1))
      expect(names.length).toBe(8)
      const svgs = fs.readdirSync(out)
      for (const name of names) {
        const file = `${name}_unit1.svg`
        expect(svgs).toContain(file)
        expect(fs.statSync(path.join(out, file)).size).toBeGreaterThan(0)
      }
      expect(svgs.length).toBe(8)
    } finally {
      fs.rmSync(out, { recursive: true, force: true })
    }
  }, 60_000)

  test("each symbol's pin numbers and names are its pin names, in pad order, so they match the footprint's pads", () => {
    const library = librarySymbols(fs.readFileSync(H7_SEED_BENCH_SYMBOL_LIBRARY, "utf8"))
    for (const [key, libId] of Object.entries(JUNCTION_SYMBOLS)) {
      const name = libId.slice(libId.indexOf(":") + 1)
      const pins = symbolPins(flattenedSymbol(library, name))
      expect(pins.map((p) => p.number)).toEqual(key.split("-"))
      expect(pins.map((p) => p.name)).toEqual(key.split("-"))
    }
  })
})
