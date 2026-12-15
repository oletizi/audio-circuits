/**
 * The h7 Seed stack's network (plan 1 Task 1; CR-STACK-SINGLE-SOURCE in docs/h7-seed-stack/decisions.md): the bench rig's
 * circuit read from `circuits/h7-seed-bench/rig.ts`, less the bench's wire junctions.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { benchRig } from "../../circuits/h7-seed-bench/rig.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import type { Network } from "../../lib/model/index.ts"
import { h7SeedStack, withoutJunctions } from "../../circuits/h7-seed-stack/stack.ts"
import { STACK_REPRESENTATION_CHANGES } from "../../circuits/h7-seed-stack/panel-parts.ts"
import { compareStackToBench } from "../../tests/circuits/h7-seed-stack-equivalence.ts"

function allNets(network: Network): Set<string> {
  const nets = new Set<string>()
  for (const c of network.components) {
    for (const pins of [c.pins, ...c.units.map((u) => u.pins)]) {
      for (const conn of Object.values(pins)) if (conn.kind === "net") nets.add(conn.net)
    }
  }
  return nets
}

/** Nets whose only pins were junction pads, each named in docs/h7-seed-stack/decisions.md before it is listed here. */
export const JUNCTION_ONLY_NETS: readonly string[] = []

describe("the h7 Seed stack network", () => {
  test("no bench junction is in the stack, for every fit", () => {
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const rigIds = benchRig(fits).components.map((c) => c.id)
      const ids = h7SeedStack(fits).components.map((c) => c.id)
      for (const g of JUNCTIONS) {
        expect(rigIds).toContain(junctionBoardId(g))
        expect(ids).not.toContain(junctionBoardId(g))
      }
    }
  })

  test("the stack is the bench rig less its junctions, canonically, for every fit, but for the named representation changes", () => {
    const applied = new Map<string, number>()
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const result = compareStackToBench(fits, h7SeedStack(fits))
      expect(result.differences).toEqual([])
      for (const [key, n] of result.applied) applied.set(key, (applied.get(key) ?? 0) + n)
    }
    // Each named change is a pin that was (dropped) or is (added) NC; it is set aside on exactly those parts and nowhere else.
    expect(STACK_REPRESENTATION_CHANGES.map((c) => [c.componentMpn, c.pin, c.change])).toEqual([
      ["ACJS-MV-5", "SN", "dropped"],
      ["MB2011SS1G03", "3", "added"],
    ])
    for (const c of STACK_REPRESENTATION_CHANGES) expect(applied.get(`${c.componentMpn}/${c.pin}`)).toBeGreaterThan(0)
  })

  test("the comparison fails a stack whose added button pin 3 is put on the button's common net", () => {
    const fits = CONTROL_FIT_COMBINATIONS[63]
    const stack = h7SeedStack(fits)
    const button = stack.components.find((c) => c.part?.mpn === "MB2011SS1G03")
    if (button === undefined) throw new Error("no MB2011SS1G03 in the all-buttons stack")
    const unit = button.units[0]
    const common = unit?.pins["1"]
    if (unit === undefined || common === undefined || common.kind !== "net") throw new Error(`${button.id} has no unit whose pin 1 is on a net`)
    const moved = { ...button, units: [{ ...unit, pins: { ...unit.pins, "3": common } }, ...button.units.slice(1)] }
    const copy: Network = { ...stack, components: stack.components.map((c) => (c.id === button.id ? moved : c)) }
    expect(compareStackToBench(fits, copy).differences).toEqual([`${button.id} pin 3 (added): the stack's is ${common.net}, not NC`])
  })

  test("removing the junctions loses no connection", () => {
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const stackNets = allNets(h7SeedStack(fits))
      const lost = [...allNets(benchRig(fits))].filter((n) => !stackNets.has(n)).sort()
      expect(lost).toEqual([...JUNCTION_ONLY_NETS].sort())
    }
  })

  test("the stack imports the bench circuit and copies none of it", () => {
    const dir = path.resolve(import.meta.dir, "../../circuits/h7-seed-stack")
    const sources = fs.readdirSync(dir).filter((f) => f.endsWith(".ts"))
    expect(sources).toContain("stack.ts")
    for (const f of sources) {
      const text = fs.readFileSync(path.join(dir, f), "utf8")
      expect(text).not.toMatch(/\bcircuit\(\)/)
      expect(text).not.toMatch(/\binclude\(/)
    }
    expect(fs.readFileSync(path.join(dir, "stack.ts"), "utf8")).toContain('from "../h7-seed-bench/rig.ts"')
  })
})
