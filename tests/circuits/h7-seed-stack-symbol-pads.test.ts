/**
 * The stack's own-library parts are ready to draw (plan 2 Task 1; decisions 7, 8 and 11; docs/h7-seed-stack/decisions.md
 * CR-STACK-PANEL-PARTS). For every component of the stack whose footprint is in `h7_seed_stack:`, in both extreme fits:
 *
 * - the symbol pin number each model pin gets is a pad of the footprint file, so a board made from the page's netlist finds
 *   every pad;
 * - every pin of the part's symbol, read from the installed KiCad library, is some model pin's number, and every model
 *   pin's number is a symbol pin, so copperhead meets no pin it cannot place;
 * - every numbered footprint pad that `MECHANICAL_PADS` does not list is reached by a model pin (NC counts), the rule
 *   `tools/pcb/model-board.ts` applies; and that adapter itself accepts each such component on every stack board.
 *
 * THE RULE for a pin's symbol pin number: a substituted part's comes from its substitution's `pads` (pad names follow the
 * symbol, decision 8, so `pads` is model pin to symbol pin number, which is also the footprint pad); any other part's from
 * the bench's `PIN_NUMBERS`, by kind.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { PIN_NUMBERS } from "../../circuits/h7-seed-bench/board.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import { boardNetwork } from "../../circuits/h7-seed-stack/boards.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { STACK_FOOTPRINTS, footprintText } from "../../circuits/h7-seed-stack/footprints.ts"
import { STACK_BOARDS } from "../../circuits/h7-seed-stack/ownership.ts"
import { PANEL_SUBSTITUTIONS, type PanelSubstitution } from "../../circuits/h7-seed-stack/panel-parts.ts"
import { h7SeedStack } from "../../circuits/h7-seed-stack/stack.ts"
import { MECHANICAL_PADS, footprintPads, mechanicalPads, type ProjectFootprintLibraries } from "../../lib/kicad/footprint-pads.ts"
import { everyPin, pinNumberFor } from "../../lib/kicad/from-network.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component } from "../../lib/model/index.ts"
import { modelParts, type ModelBoardContext } from "../../tools/pcb/model-board.ts"
import { installedSymbolPinNumbers } from "../kicad/symbol-library-disk.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const STACK_LIBRARY = "h7_seed_stack:"
const EXTREMES = [CONTROL_FIT_COMBINATIONS[0], CONTROL_FIT_COMBINATIONS[63]]

/** The substitution that gave `c` its form; undefined for a part the stack did not substitute. Refuses two that disagree. */
function substitutionOf(c: Component): PanelSubstitution | undefined {
  const found = PANEL_SUBSTITUTIONS.filter((s) => s.mpn === c.part?.mpn && s.footprint === c.part?.footprint)
  const first = found[0]
  for (const s of found) {
    if (s.symbol !== first?.symbol || JSON.stringify(s.pads) !== JSON.stringify(first.pads)) {
      throw new Error(`${c.id}: two substitutions to ${s.mpn} give it different symbols or pads; one part has one form`)
    }
  }
  return first
}

/** Model pin to symbol pin number, by the rule in the module comment. */
function symbolNumbers(c: Component): ReadonlyMap<string, string> {
  const s = substitutionOf(c)
  return new Map(everyPin(c).map((pin) => {
    if (s === undefined) return [pin, pinNumberFor(c, pin, PIN_NUMBERS)]
    const n = s.pads[pin]
    if (n === undefined) throw new Error(`${c.id} pin ${pin}: its substitution to ${s.mpn} gives it no pad; add it to that entry's pads`)
    return [pin, n]
  }))
}

function stackComponents(): Component[] {
  const seen = new Map<string, Component>()
  for (const fits of EXTREMES) {
    for (const c of h7SeedStack(fits).components) {
      if ((c.part?.footprint ?? "").startsWith(STACK_LIBRARY)) seen.set(`${c.id} ${JSON.stringify(c)}`, c)
    }
  }
  return [...seen.values()]
}

/** Every disagreement between `c`'s model pins, its symbol on disk and its footprint file, each naming the part and pin or pad. */
function findings(c: Component, libraries: ProjectFootprintLibraries): string[] {
  const fpid = c.part?.footprint
  const symbol = c.part?.symbol
  if (fpid === undefined || symbol === undefined) return [`${c.id}: no footprint or no symbol`]
  const numbers = symbolNumbers(c)
  const reached = new Set(numbers.values())
  const padNames = new Set(footprintPads(fpid, DIR, libraries).map((p) => p.number).filter((n) => n !== ""))
  const symbolPins = new Set(installedSymbolPinNumbers(symbol))
  const out: string[] = []
  for (const [pin, n] of numbers) {
    if (!padNames.has(n)) out.push(`${c.id} pin ${pin}: symbol pin ${n} is no pad of ${fpid}`)
    if (!symbolPins.has(n)) out.push(`${c.id} pin ${pin}: ${n} is no pin of ${symbol}`)
  }
  for (const n of symbolPins) if (!reached.has(n)) out.push(`${c.id}: ${symbol} pin ${n} is no model pin's`)
  const mechanical = mechanicalPads(fpid, MECHANICAL_PADS)
  for (const n of padNames) if (!reached.has(n) && !mechanical.has(n)) out.push(`${c.id}: pad ${n} of ${fpid} is reached by no model pin`)
  return out
}

/** The PCB adapter's reading of `c` alone, numbered by the rule. Throws its refusal. */
function adapterReads(c: Component): void {
  const context: ModelBoardContext = {
    pinNumbers: { [c.kind]: Object.fromEntries(symbolNumbers(c)) },
    projectLibraries: PROJECT_FOOTPRINT_LIBRARIES,
    footprintDir: DIR,
    mechanicalPads: MECHANICAL_PADS,
    boardOnlyFootprints: {},
  }
  modelParts({ components: [c], ports: {}, blocks: [] }, { [c.id]: "X1" }, ["X1"], context)
}

describe("the stack's own-library parts against their symbols and footprints", () => {
  test("every substituted and kept part is covered, in both extreme fits", () => {
    const parts = stackComponents()
    const footprints = new Set(parts.map((c) => c.part?.footprint))
    // Every drawn and copied footprint of the stack library is carried by some part in one fit or the other.
    for (const f of STACK_FOOTPRINTS) expect(footprints.has(`${STACK_LIBRARY}${f.name}`)).toBe(true)
    for (const c of parts) expect({ id: c.id, findings: findings(c, PROJECT_FOOTPRINT_LIBRARIES) }).toEqual({ id: c.id, findings: [] })
  })

  test("the MB2011 is a changeover switch on SW_SPDT, its rest terminal NC, its pins as the installed symbol numbers them", () => {
    const spdt = installedSymbolPinNumbers("Switch:SW_SPDT")
    const buttons = h7SeedStack(CONTROL_FIT_COMBINATIONS[63]).components.filter((c) => c.part?.mpn === "MB2011SS1G03")
    expect(buttons.length).toBeGreaterThan(0)
    for (const c of buttons) {
      expect(c.part?.symbol).toBe("Switch:SW_SPDT")
      expect([...symbolNumbers(c).values()].sort()).toEqual([...spdt].sort())
      expect(c.units.flatMap((u) => Object.entries(u.pins)).find(([p]) => p === "3")?.[1]).toEqual({ kind: "nc" })
    }
  })

  test("the PCB adapter accepts every h7_seed_stack part on every stack board, in both extreme fits", () => {
    let read = 0
    for (const fits of EXTREMES) {
      for (const board of STACK_BOARDS) {
        for (const c of boardNetwork(fits, board).components) {
          if (!(c.part?.footprint ?? "").startsWith(STACK_LIBRARY)) continue
          expect(() => adapterReads(c)).not.toThrow()
          read += 1
        }
      }
    }
    expect(read).toBeGreaterThan(0)
  })
})

describe("the checks report what they exist to find", () => {
  test("an ACJS-MV-5 footprint with pad 3 where T is expected is reported", () => {
    const drawn = STACK_FOOTPRINTS.find((f) => f.name === "Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical")
    if (drawn === undefined) throw new Error("no ACJS-MV-5 footprint in STACK_FOOTPRINTS")
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-symbol-pads-"))
    try {
      const lib = path.join(tmp, "footprints.pretty")
      fs.mkdirSync(lib)
      const wrong = { ...drawn, pads: drawn.pads.map((p) => (p.number === "T" ? { ...p, number: "3" } : p)) }
      fs.writeFileSync(path.join(lib, `${drawn.name}.kicad_mod`), footprintText(wrong))
      const jack = h7SeedStack(CONTROL_FIT_COMBINATIONS[0]).components.find((c) => c.part?.mpn === "ACJS-MV-5")
      if (jack === undefined) throw new Error("no ACJS-MV-5 in the stack")
      const found = findings(jack, { h7_seed_stack: lib })
      expect(found).toContain(`${jack.id} pin T: symbol pin T is no pad of ${jack.part?.footprint}`)
      expect(found).toContain(`${jack.id}: pad 3 of ${jack.part?.footprint} is reached by no model pin`)
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  })

  test("an MB2011 drawn as SW_Push with pins 1 and 2 only is reported for pad 3, and the adapter refuses it", () => {
    const button = h7SeedStack(CONTROL_FIT_COMBINATIONS[63]).components.find((c) => c.part?.mpn === "MB2011SS1G03")
    if (button === undefined || button.part === undefined) throw new Error("no MB2011SS1G03 in the all-buttons stack")
    const twoPin = (pins: Component["pins"]) => Object.fromEntries(Object.entries(pins).filter(([p]) => p === "1" || p === "2"))
    const pushOnly: Component = {
      ...button,
      pins: twoPin(button.pins),
      units: button.units.map((u) => ({ ...u, pins: twoPin(u.pins) })),
      part: { ...button.part, symbol: "Switch:SW_Push" },
    }
    expect([...everyPin(pushOnly)].sort()).toEqual(["1", "2"])
    expect(findings(pushOnly, PROJECT_FOOTPRINT_LIBRARIES)).toEqual([`${button.id}: pad 3 of ${button.part.footprint} is reached by no model pin`])
    expect(() => adapterReads(pushOnly)).toThrow(/numbered pad\(s\) 3 that no model pin reaches/)
  })
})
