import { test, expect } from "bun:test"
import type { CopperheadIntent } from "../../tools/draught/intent-from-network.ts"
import {
  assertPrintedMatches, assertStageCoverage, renderStages, type BuildStage,
} from "../../tools/bench-packet/stages.ts"
import { BUILD_STAGES as LFO_STAGES, FRONT_HEADINGS as LFO_FRONT } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts"
import { BUILD_STAGES as DRIVE_STAGES, FRONT_HEADINGS as DRIVE_FRONT } from "../../circuits/vco-current-drive/vco-current-drive.packet.ts"
import { drawingIntent as lfoIntent } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts"
import { drawingIntent as driveIntent } from "../../circuits/vco-current-drive/vco-current-drive.drawing.ts"
import { DESIGNATORS as LFO_DESIGNATORS } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { DESIGNATORS as DRIVE_DESIGNATORS } from "../../circuits/vco-current-drive/vco-current-drive.ts"

const lfoDesignators = (): string[] => Object.values(LFO_DESIGNATORS)
const driveDesignators = (): string[] => Object.values(DRIVE_DESIGNATORS)

const CASES = [
  { name: "cmos-chaos-lfo", stages: LFO_STAGES, intent: lfoIntent(), designators: lfoDesignators() },
  { name: "vco-current-drive", stages: DRIVE_STAGES, intent: driveIntent(), designators: driveDesignators() },
]

/** Reads the rendered text on its own, so the assertion under test does not mark its own work. */
function sections(text: string): { stageRows: string[]; openRows: string[] } {
  const stageRows: string[] = []
  const openRows: string[] = []
  let open = false
  for (const line of text.split("\n")) {
    if (line.startsWith("**")) open = line === "**Pins left open**"
    if (!line.startsWith("| ") || line.startsWith("| ---") || line === "| Net | Pins |" || line === "| Pin |") continue
    ;(open ? openRows : stageRows).push(line)
  }
  return { stageRows, openRows }
}

function backticked(cell: string): string[] {
  return [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1] ?? "")
}

function printedNetPins(text: string): Map<string, Set<string>> {
  const nets = new Map<string, Set<string>>()
  for (const row of sections(text).stageRows) {
    const cells = row.split("|").slice(1, -1).map((c) => c.trim())
    nets.set(cells[0] ?? "", new Set(backticked(cells[1] ?? "")))
  }
  return nets
}

function printedNoConnect(text: string): Set<string> {
  return new Set(sections(text).openRows.flatMap((r) => backticked(r)))
}

test.each(CASES)("$name: refs are exactly the model's designators, no repeats", (c) => {
  const refs = c.stages.flatMap((s) => s.refs)
  expect(new Set(refs).size).toBe(refs.length)
  expect([...refs].sort()).toEqual([...c.designators].sort())
})

test.each(CASES)("$name: every net's printed pin set equals the intent's exactly", (c) => {
  const printed = printedNetPins(renderStages(c.stages, c.intent))
  for (const net of c.intent.nets) {
    expect(printed.get(net.name)).toEqual(new Set(net.pins))
  }
  expect([...printed.keys()].sort()).toEqual(c.intent.nets.map((n) => n.name).sort())
})

test.each(CASES)("$name: noConnect pins are their own set, not net rows", (c) => {
  expect(printedNoConnect(renderStages(c.stages, c.intent))).toEqual(new Set(c.intent.noConnect))
})

test.each(CASES)("$name: coverage passes as committed", (c) => {
  expect(() => assertStageCoverage(c.stages, c.intent, c.designators)).not.toThrow()
})

test("front headings name the sections each procedure carries before assembly", () => {
  expect(LFO_FRONT).toEqual(["Parts", "Which capacitors must be film"])
  expect(DRIVE_FRONT).toEqual(["Parts"])
})

// The controls. Each must fail, or the coverage assertion establishes nothing.
const lfo = { stages: LFO_STAGES, intent: lfoIntent(), designators: lfoDesignators() }

test("dropping one ref from a stage fails, naming the ref", () => {
  const first = LFO_STAGES[0]
  const dropped = first?.refs[0] ?? ""
  const stages: BuildStage[] = LFO_STAGES.map((s, i) => (i === 0 ? { ...s, refs: s.refs.slice(1) } : s))
  expect(() => assertStageCoverage(stages, lfo.intent, lfo.designators)).toThrow(new RegExp(`${dropped} is in the model and in no build stage`))
})

test("adding a ref the model does not have fails, naming the ref", () => {
  const stages: BuildStage[] = LFO_STAGES.map((s, i) => (i === 0 ? { ...s, refs: [...s.refs, "R999"] } : s))
  expect(() => assertStageCoverage(stages, lfo.intent, lfo.designators)).toThrow(/R999 is in a build stage and is not in the model/)
})

test("assertPrintedMatches names a noConnect pin missing from the other intent (LFO only: the drive has none)", () => {
  expect(driveIntent().noConnect).toHaveLength(0)
  const printed = renderStages(LFO_STAGES, lfo.intent)
  const dropped = lfo.intent.noConnect[0] ?? ""
  const mutated: CopperheadIntent = { ...lfo.intent, noConnect: lfo.intent.noConnect.slice(1) }
  expect(() => assertPrintedMatches(printed, mutated)).toThrow(new RegExp(`open pin ${dropped.replace(".", "\\.")} is printed`))
})

// Establishes that assertPrintedMatches, given text rendered from one intent and a different intent
// with two pins exchanged, names the difference where counts cannot. It does not claim that
// assertStageCoverage on its own render detects an exchange: that compares the render with its source.
test("assertPrintedMatches names an exchange of two pins between nets that every count misses", () => {
  const twoPin = lfo.intent.nets.filter((n) => n.pins.length === 2)
  const [a, b] = twoPin
  if (a === undefined || b === undefined) throw new Error("the LFO should have two two-pin nets to exchange between")
  const swapped: CopperheadIntent = {
    ...lfo.intent,
    nets: lfo.intent.nets.map((n) =>
      n.name === a.name ? { ...n, pins: [a.pins[0] ?? "", b.pins[1] ?? ""] }
        : n.name === b.name ? { ...n, pins: [b.pins[0] ?? "", a.pins[1] ?? ""] }
          : n),
  }
  // Every count the weaker checks use is unchanged.
  expect(swapped.nets.length).toBe(lfo.intent.nets.length)
  expect(swapped.nets.map((n) => n.pins.length)).toEqual(lfo.intent.nets.map((n) => n.pins.length))
  expect(swapped.nets.flatMap((n) => n.pins).sort()).toEqual(lfo.intent.nets.flatMap((n) => n.pins).sort())
  expect(() => assertPrintedMatches(renderStages(LFO_STAGES, lfo.intent), swapped)).toThrow(/is in the model and is not printed on it/)
})
