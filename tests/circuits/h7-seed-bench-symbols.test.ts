/**
 * The h7 Seed bench board's KiCad symbols (plan Task 10b; CR-SEED-SYMBOLS in docs/h7-seed-prototype/decisions.md).
 *
 * Held here:
 * - the board's connectivity is unchanged from the fixture captured at 60840b49, before any symbol was assigned
 *   (`./h7-seed-bench-connectivity.ts` says what the sets are), with a negative control showing one moved pin fails it;
 * - every part carries a symbol that resolves on disk;
 * - every pin a page draws is a pin its symbol has;
 * - every non-generic part's pins agree with its data sheet table (`circuits/h7-seed-bench/symbol-pin-tables.ts`):
 *   the model pin's number, the symbol unit holding it, and the symbol's own pin name where it draws one;
 * - the diodes' cathode is the symbol's K and the anode its A;
 * - every unit of a multi-unit symbol is placed: each has a pin a page references, so copperhead draws it
 *   (draughting/copperhead/src/kicad/draft/engine.ts, "instance expansion": a unit none of whose own pins is
 *   referenced is left off the sheet).
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import { DESIGNATORS, PIN_NUMBERS, drawingPages, h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { SEED_PIN_TABLES } from "../../circuits/h7-seed-bench/symbol-pin-tables.ts"
import { H7_SEED_BENCH_SYMBOL_LIBRARY } from "../../circuits/h7-seed-bench/junction-symbols.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { OFF_BOARD } from "../../circuits/h7-seed-bench/off-board.ts"
import { PROJECT_SYMBOL_LIBRARY } from "../../circuits/h7-platform/parts.ts"
import { pinNumberFor } from "../../lib/kicad/from-network.ts"
import { flattenedSymbol, librarySymbols, splitLibId, symbolUnitPins, type SymbolUnitPins } from "../../lib/kicad/symbol-library.ts"
import { pinKey } from "../../lib/kicad/unit-pins.ts"
import type { Component } from "../../lib/model/types.ts"
import { installedSymbolUnitPins, symbolExistsOnDisk } from "../kicad/symbol-library-disk.ts"

const BOARD = h7SeedBench()
/** Board parts and the off-board parts wired to the junctions (bench plan Task 3), which keep their fork symbols. */
const PARTS: readonly Component[] = [...BOARD.components, ...OFF_BOARD.flatMap((i) => Object.values(i.fits).map((f) => f.component))]
/** Model diode pin -> the stock symbol's pin name (Device:D_Zener, Diode:1N4148, Diode:1N5819, Diode:BAT43, Device:LED: 1 K, 2 A). */
const DIODE_PINS: ReadonlyArray<readonly [string, string]> = [["cathode", "K"], ["anode", "A"]]
const projectLibrary = librarySymbols(fs.readFileSync(PROJECT_SYMBOL_LIBRARY, "utf8"))
/** The bench's junction symbols (CR-BENCH-JUNCTION-SYMBOLS), library `h7_seed_bench`. */
const benchLibrary = librarySymbols(fs.readFileSync(H7_SEED_BENCH_SYMBOL_LIBRARY, "utf8"))
const PROJECT_LIBRARIES: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map([["h7-platform", projectLibrary], ["h7_seed_bench", benchLibrary]])

/** The symbol's pins unit by unit, from the installed KiCad or a project library. */
function units(libId: string): readonly SymbolUnitPins[] {
  const { library, name } = splitLibId(libId)
  const project = PROJECT_LIBRARIES.get(library)
  if (project !== undefined) return symbolUnitPins(flattenedSymbol(project, name))
  return installedSymbolUnitPins(libId)
}

function symbolOf(c: Component): string {
  const symbol = c.part?.symbol
  if (symbol === undefined) throw new Error(`component "${c.id}" has no part.symbol`)
  return symbol
}

function everyPinKey(c: Component): string[] {
  return [...Object.keys(c.pins), ...c.units.flatMap((u) => Object.keys(u.pins).map((p) => pinKey(c, u, p)))]
}

describe("h7 Seed bench board symbols", () => {
  // Forked: the two connectivity-fixture tests (the board's pin sets against a fixture captured at 60840b49, and their
  // negative control) are not copied. Their job at the fork point is done by tests/circuits/h7-seed-bench-fork-point.test.ts,
  // which pins the whole fitted network (FORK.md).

  test("every part, on the board or wired to it, carries a symbol that resolves on disk", () => {
    const missing = PARTS.filter((c) => c.part?.symbol === undefined).map((c) => c.id)
    expect(missing).toEqual([])
    const unresolved = [...new Set(PARTS.map(symbolOf))].filter((libId) => {
      const { library, name } = splitLibId(libId)
      const project = PROJECT_LIBRARIES.get(library)
      return project !== undefined ? !project.has(name) : !symbolExistsOnDisk(libId)
    })
    expect(unresolved).toEqual([])
  })

  test("drawingPages() lowers every block, and every pin a page draws is a pin its part's symbol has", () => {
    const pages = drawingPages()
    expect(pages.length).toBe(BOARD.blocks.length)
    const bad: string[] = []
    for (const page of pages) {
      const libIds = new Map(page.intent.parts.map((p) => [p.ref, p.libId]))
      const endpoints = [...page.intent.nets.flatMap((n) => n.pins), ...page.intent.noConnect, ...page.ports.flatMap((p) => p.pins)]
      for (const endpoint of endpoints) {
        const dot = endpoint.lastIndexOf(".")
        const ref = endpoint.slice(0, dot)
        const number = endpoint.slice(dot + 1)
        const libId = libIds.get(ref)
        if (libId === undefined) {
          bad.push(`${page.block}: ${endpoint} names no part on the page`)
          continue
        }
        if (!units(libId).some((u) => u.pins.some((p) => p.number === number))) bad.push(`${page.block}: ${endpoint} (${libId}) has no pin ${number}`)
      }
    }
    expect(bad).toEqual([])
  })

  describe("each non-generic part against its data sheet table", () => {
    for (const [mpn, table] of Object.entries(SEED_PIN_TABLES)) {
      test(`${mpn}: ${table.symbol}`, () => {
        const parts = PARTS.filter((c) => c.part?.mpn === mpn)
        expect(parts.length).toBeGreaterThan(0)
        const symbolUnits = units(table.symbol)
        for (const c of parts) {
          expect(symbolOf(c)).toBe(table.symbol)
          const byModel = new Map(Object.entries(table.pins).map(([number, p]) => [p.model, { number, ...p }]))
          expect(everyPinKey(c).sort()).toEqual([...byModel.keys()].sort())
          for (const [key, row] of byModel) {
            expect(`${c.id} ${key} -> ${pinNumberFor(c, key, PIN_NUMBERS)}`).toBe(`${c.id} ${key} -> ${row.number}`)
            const unit = symbolUnits.find((u) => u.pins.some((p) => p.number === row.number))
            expect(`${row.name} (pin ${row.number}) in unit ${unit?.unit}`).toBe(`${row.name} (pin ${row.number}) in unit ${row.unit}`)
            if (row.symbolName !== undefined) {
              expect(unit?.pins.find((p) => p.number === row.number)?.name).toBe(row.symbolName)
            }
          }
        }
      })
    }
  })

  test("every diode's cathode is its symbol's K and its anode its A", () => {
    const wrong: string[] = []
    for (const c of BOARD.components.filter((x) => x.kind === "diode")) {
      const pins = units(symbolOf(c)).flatMap((u) => u.pins)
      for (const [pin, name] of DIODE_PINS) {
        const number = pinNumberFor(c, pin, PIN_NUMBERS)
        const drawn = pins.find((p) => p.number === number)?.name
        if (drawn !== name) wrong.push(`${c.id} ${pin} -> ${number}, drawn "${drawn}"`)
      }
    }
    expect(wrong).toEqual([])
  })

  test("every unit of each multi-unit symbol has a pin its page references, so each is drawn and tied as the model ties it", () => {
    const unplaced: string[] = []
    for (const page of drawingPages()) {
      const used = new Set([...page.intent.nets.flatMap((n) => n.pins), ...page.intent.noConnect, ...page.ports.flatMap((p) => p.pins)])
      for (const part of page.intent.parts) {
        const symbolUnits = units(part.libId).filter((u) => u.unit !== 0)
        if (symbolUnits.length < 2) continue
        for (const u of symbolUnits) {
          if (!u.pins.some((p) => used.has(`${part.ref}.${p.number}`))) unplaced.push(`${page.block} ${part.ref} (${part.libId}) unit ${u.unit}`)
        }
      }
    }
    expect(unplaced).toEqual([])
  })

  // The fork's test that the MIDI jacks' designators are on the io page with their letter pins is replaced: the jacks are
  // off the board, and their junctions are on the page with every pin name as its pin number (bench plan Task 3).
  test("each junction's designator is on its block's page, every pin drawn by its own name", () => {
    const pages = drawingPages()
    for (const g of JUNCTIONS) {
      const page = pages.find((p) => p.block === g.block)
      const ref = DESIGNATORS[junctionBoardId(g)]
      expect(ref).toBeDefined()
      const pins = page?.intent.nets.flatMap((n) => n.pins).filter((p) => p.startsWith(`${ref}.`)).sort()
      expect(pins).toEqual(Object.keys(g.pins).map((pin) => `${ref}.${pin}`).sort())
    }
  })
})
