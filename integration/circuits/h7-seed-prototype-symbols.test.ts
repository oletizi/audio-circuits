/**
 * The h7 Seed prototype's KiCad symbols (plan Task 10b; CR-SEED-SYMBOLS in docs/h7-seed-prototype/decisions.md).
 *
 * Held here:
 * - the board's connectivity is unchanged from the fixture captured at 60840b49, before any symbol was assigned
 *   (`./h7-seed-prototype-connectivity.ts` says what the sets are), with a negative control showing one moved pin fails it;
 * - every part carries a symbol that resolves on disk;
 * - every pin a page draws is a pin its symbol has;
 * - every non-generic part's pins agree with its data sheet table (`circuits/h7-seed-prototype/symbol-pin-tables.ts`):
 *   the model pin's number, the symbol unit holding it, and the symbol's own pin name where it draws one;
 * - the diodes' cathode is the symbol's K and the anode its A;
 * - every unit of a multi-unit symbol is placed: each has a pin a page references, so copperhead draws it
 *   (draughting/copperhead/src/kicad/draft/engine.ts, "instance expansion": a unit none of whose own pins is
 *   referenced is left off the sheet).
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import { DESIGNATORS, PIN_NUMBERS, drawingPages, h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { SEED_PIN_TABLES } from "../../circuits/h7-seed-prototype/symbol-pin-tables.ts"
import { PROJECT_SYMBOL_LIBRARY } from "../../circuits/h7-platform/parts.ts"
import { pinNumberFor } from "../../lib/kicad/from-network.ts"
import { flattenedSymbol, librarySymbols, splitLibId, symbolUnitPins, type SymbolUnitPins } from "../../lib/kicad/symbol-library.ts"
import { pinKey } from "../../lib/kicad/unit-pins.ts"
import type { Component, Network, Unit } from "../../lib/model/types.ts"
import { connectivity, type Connectivity } from "../../tests/circuits/h7-seed-prototype-connectivity.ts"
import { installedSymbolUnitPins, symbolExistsOnDisk } from "../../tests/kicad/symbol-library-disk.ts"
import path from "node:path"

const BOARD = h7SeedPrototype()
/** Model diode pin -> the stock symbol's pin name (Device:D_Zener, Diode:1N4148, Diode:1N5819, Diode:BAT43, Device:LED: 1 K, 2 A). */
const DIODE_PINS: ReadonlyArray<readonly [string, string]> = [["cathode", "K"], ["anode", "A"]]
const FIXTURE = path.join(import.meta.dir, "../../tests/fixtures/h7-seed-prototype-connectivity.json")

function isStringArray(x: unknown): x is string[] {
  return Array.isArray(x) && x.every((s) => typeof s === "string")
}

function readFixture(): Connectivity {
  const parsed: unknown = JSON.parse(fs.readFileSync(FIXTURE, "utf8"))
  if (typeof parsed !== "object" || parsed === null || !("nets" in parsed) || !("noConnect" in parsed)) {
    throw new Error(`${FIXTURE} is not a connectivity fixture: it needs "nets" and "noConnect"`)
  }
  const { nets, noConnect } = parsed
  if (!Array.isArray(nets) || !nets.every(isStringArray) || !isStringArray(noConnect)) {
    throw new Error(`${FIXTURE}: "nets" must be an array of string arrays and "noConnect" a string array`)
  }
  return { nets, noConnect }
}

const projectLibrary = librarySymbols(fs.readFileSync(PROJECT_SYMBOL_LIBRARY, "utf8"))

/** The symbol's pins unit by unit, from the installed KiCad or the h7-platform project library. */
function units(libId: string): readonly SymbolUnitPins[] {
  const { library, name } = splitLibId(libId)
  if (library === "h7-platform") return symbolUnitPins(flattenedSymbol(projectLibrary, name))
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

describe("h7 Seed prototype symbols", () => {
  test("connectivity is unchanged: the board's pin sets equal the fixture captured at 60840b49, before any symbol was assigned", () => {
    expect(connectivity(BOARD)).toEqual(readFixture())
  })

  test("negative control: moving one op-amp input to the other input's net makes the comparison fail", () => {
    const moveInput = (u: Unit): Unit => {
      const inPlus = u.pins["in+"]
      if (inPlus === undefined) throw new Error(`io_u_exp unit ${u.name} has no in+ pin; the control needs one to move in- onto`)
      return { ...u, pins: { ...u.pins, "in-": inPlus } }
    }
    const moved: Network = {
      ...BOARD,
      components: BOARD.components.map((c) => c.id !== "io_u_exp" ? c : { ...c, units: c.units.map((u) => u.name === "B" ? moveInput(u) : u) }),
    }
    expect(connectivity(moved)).not.toEqual(readFixture())
  })

  test("every part carries a symbol that resolves on disk", () => {
    const missing = BOARD.components.filter((c) => c.part?.symbol === undefined).map((c) => c.id)
    expect(missing).toEqual([])
    const unresolved = [...new Set(BOARD.components.map(symbolOf))].filter((libId) => {
      const { library, name } = splitLibId(libId)
      return library === "h7-platform" ? !projectLibrary.has(name) : !symbolExistsOnDisk(libId)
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
        const parts = BOARD.components.filter((c) => c.part?.mpn === mpn)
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

  test("the MIDI jacks' designators are on the io page with their letter pins", () => {
    const io = drawingPages().find((p) => p.block === "io")
    const ref = DESIGNATORS["io_j_midi_out"]
    expect(ref).toBeDefined()
    const pins = io?.intent.nets.flatMap((n) => n.pins).filter((p) => p.startsWith(`${ref}.`)).sort()
    expect(pins).toEqual([`${ref}.R`, `${ref}.S`, `${ref}.T`])
  })
})
