/**
 * The drawing network says plan 1's circuit (plan 2 Task 2). The model-to-sheet checks compare a sheet with this same
 * drawing network, so they cannot catch an error made in it; this compares it with `boardNetwork(fits, board)` for every
 * fit and every board, by `./h7-seed-stack-drawing-equivalence.ts` (what is compared and what is not is stated there).
 *
 * Also here: the pin numbers the drawing uses (`STACK_PIN_NUMBERS`, the rule of plan 2 Task 1), held to that rule for every
 * part of every board, read through the PCB adapter, and held to the kept panel parts' own pads; and the page notes.
 */
import { describe, expect, test } from "bun:test"
import { PAGE_NOTES as BENCH_PAGE_NOTES, PIN_NUMBERS as BENCH_PIN_NUMBERS } from "../../circuits/h7-seed-bench/board.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import { boardNetwork } from "../../circuits/h7-seed-stack/boards.ts"
import { BUS_PINS } from "../../circuits/h7-seed-stack/bus.ts"
import { STACK_DESIGNATORS } from "../../circuits/h7-seed-stack/drawing/designators.ts"
import { drawnBoardNetwork } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import { STACK_PIN_NUMBERS } from "../../circuits/h7-seed-stack/drawing/pin-numbers.ts"
import { PAGE_NOTES as CONTROLS_NOTES } from "../../circuits/h7-seed-stack/drawing/controls.ts"
import { PAGE_NOTES as IO_NOTES } from "../../circuits/h7-seed-stack/drawing/io.ts"
import { PAGE_NOTES as SEED_NOTES } from "../../circuits/h7-seed-stack/drawing/seed.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { STACK_BOARDS } from "../../circuits/h7-seed-stack/ownership.ts"
import { ALREADY_PANEL_MOUNT, PANEL_SUBSTITUTIONS } from "../../circuits/h7-seed-stack/panel-parts.ts"
import { MECHANICAL_PADS } from "../../lib/kicad/footprint-pads.ts"
import { everyPin, pinNumberFor } from "../../lib/kicad/from-network.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { net } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { modelParts } from "../../tools/pcb/model-board.ts"
import { drawingDifferences, projected } from "../../tests/circuits/h7-seed-stack-drawing-equivalence.ts"

const BUS_NETS: readonly string[] = [...new Set(BUS_PINS.flatMap((p) => (p.net === null ? [] : [p.net])))]
const ONE_BLOCK_BOARDS = STACK_BOARDS.filter((b) => b !== "controls")

describe("the drawing network is plan 1's board network, for every fit", () => {
  for (const b of ONE_BLOCK_BOARDS) {
    test(`${b}: the same components and connections in all ${CONTROL_FIT_COMBINATIONS.length} fits`, () => {
      const drawn = drawnBoardNetwork(b)
      for (const fits of CONTROL_FIT_COMBINATIONS) {
        expect({ fits, differences: drawingDifferences(drawn, boardNetwork(fits, b), BUS_NETS) }).toEqual({ fits, differences: [] })
      }
    })
  }

  test("controls: the union projected onto each fit is that fit's board network", () => {
    const union = drawnBoardNetwork("controls")
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const model = boardNetwork(fits, "controls")
      const keep = new Set(model.components.map((c) => c.id))
      expect({ fits, differences: drawingDifferences(projected(union, keep), model, BUS_NETS) }).toEqual({ fits, differences: [] })
    }
  })

  test("controls: the union's components are exactly the union of every fit's", () => {
    const ids = new Set(CONTROL_FIT_COMBINATIONS.flatMap((fits) => boardNetwork(fits, "controls").components.map((c) => c.id)))
    expect(drawnBoardNetwork("controls").components.map((c) => c.id).sort()).toEqual([...ids].sort())
  })
})

describe("the comparison reports what it exists to find (on power)", () => {
  const fits = CONTROL_FIT_COMBINATIONS[0]
  const drawn = drawnBoardNetwork("power")
  const model = boardNetwork(fits, "power")

  test("a drawing network with one component removed fails", () => {
    const gone = drawn.components[0]
    const short: Network = { ...drawn, components: drawn.components.slice(1) }
    expect(drawingDifferences(short, model, BUS_NETS)).toContain(`component ${gone?.id} is in the board network and not the drawing network`)
  })

  test("a drawing network with one pin moved to another net fails", () => {
    const onGnd = (u: Component["units"][number]) => Object.entries(u.pins).find(([, p]) => p.kind === "net" && p.net === "GND")?.[0]
    const victim = drawn.components.find((c) => c.units.length === 1 && c.units[0] !== undefined && onGnd(c.units[0]) !== undefined)
    const unit = victim?.units[0]
    const pin = unit === undefined ? undefined : onGnd(unit)
    if (victim === undefined || unit === undefined || pin === undefined) throw new Error("no single-unit power component on GND")
    const moved: Component = { ...victim, units: [{ ...unit, pins: { ...unit.pins, [pin]: net("VIN_MOD") } }] }
    const changed: Network = { ...drawn, components: drawn.components.map((c) => (c.id === victim.id ? moved : c)) }
    const found = drawingDifferences(changed, model, BUS_NETS)
    expect(found.length).toBeGreaterThan(0)
    expect(found.some((f) => f.startsWith("bus net GND reaches"))).toBe(true)
  })
})

/** Model pin to symbol pin number by plan 2 Task 1's rule: a substituted part's from its `pads`, any other from the bench's table. */
function ruleNumber(c: Component, pin: string): string {
  const s = PANEL_SUBSTITUTIONS.find((x) => x.mpn === c.part?.mpn && x.footprint === c.part?.footprint)
  if (s === undefined) return pinNumberFor(c, pin, BENCH_PIN_NUMBERS)
  const n = s.pads[pin]
  if (n === undefined) throw new Error(`${c.id} pin ${pin}: its substitution to ${s.mpn} gives it no pad`)
  return n
}

const everyBoardComponent = (): Component[] => STACK_BOARDS.flatMap((b) => drawnBoardNetwork(b).components)

describe("STACK_PIN_NUMBERS follows the pin-number rule", () => {
  test("every pin of every part on every board takes the rule's number", () => {
    const wrong: string[] = []
    for (const c of everyBoardComponent()) {
      for (const pin of everyPin(c)) {
        const [got, want] = [pinNumberFor(c, pin, STACK_PIN_NUMBERS), ruleNumber(c, pin)]
        if (got !== want) wrong.push(`${c.id}.${pin}: ${got}, rule ${want}`)
      }
    }
    expect(wrong).toEqual([])
  })

  test("the PCB adapter reads every h7_seed_stack part of every board with STACK_PIN_NUMBERS", () => {
    const dir = defaultFootprintDir(defaultKicadCli())
    let read = 0
    for (const b of STACK_BOARDS) {
      for (const c of drawnBoardNetwork(b).components.filter((x) => (x.part?.footprint ?? "").startsWith("h7_seed_stack:"))) {
        const context = { pinNumbers: STACK_PIN_NUMBERS, projectLibraries: PROJECT_FOOTPRINT_LIBRARIES, footprintDir: dir, mechanicalPads: MECHANICAL_PADS, boardOnlyFootprints: {} }
        const ref = STACK_DESIGNATORS[c.id] ?? "X1"
        expect(() => modelParts({ components: [c], ports: {}, blocks: [] }, { [c.id]: ref }, [ref], context)).not.toThrow()
        read += 1
      }
    }
    expect(read).toBeGreaterThan(0)
  })

  test("every kept panel part's pin number is its own pads entry", () => {
    let held = 0
    for (const c of everyBoardComponent()) {
      const kept = ALREADY_PANEL_MOUNT.find((a) => a.mpn === c.part?.mpn)
      if (kept === undefined) continue
      for (const pin of everyPin(c)) {
        expect({ id: c.id, pin, n: pinNumberFor(c, pin, STACK_PIN_NUMBERS) }).toEqual({ id: c.id, pin, n: kept.pads[pin] })
        held += 1
      }
    }
    expect(held).toBeGreaterThan(0)
  })
})

describe("page notes", () => {
  // io's notes are the bench's less the pin 11 line (USB_EN_N is on the seed board, whose page carries it) and with the
  // ESD line's jacks on the controls board: plan 2 controller ruling, Task 7 follow-up (a note must not misstate where
  // things are; circuits/h7-seed-stack/drawing/io.ts says why).
  test("seed carries the bench's pin 11 note, io the bench's USB notes less it with the jacks on controls, and controls' panel the one-fit note", () => {
    expect(SEED_NOTES).toEqual({ seed: BENCH_PAGE_NOTES["seed"] })
    const benchIo = BENCH_PAGE_NOTES["io"]
    if (benchIo === undefined) throw new Error("the bench's PAGE_NOTES has no io entry")
    expect(IO_NOTES).toEqual({
      io: benchIo
        .filter((n) => !n.startsWith("Contract pin 11 USB_EN_N"))
        .map((n) => n.replace("is open for this board's jacks.", "is open for the stack's panel jacks, on the controls board.")),
    })
    expect(IO_NOTES["io"]).not.toEqual(benchIo)
    const panel = CONTROLS_NOTES["panel"] ?? []
    expect(panel[0]).toBe("Each control position is fitted per effect with a pot or a button: exactly one fit is placed per position.")
    expect(Object.keys(CONTROLS_NOTES)).toEqual(["panel"])
  })
})
