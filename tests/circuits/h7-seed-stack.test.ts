/**
 * The h7 Seed stack's network (plan 1 Task 1; CR-STACK-SINGLE-SOURCE in docs/h7-seed-stack/decisions.md): the bench rig's
 * circuit read from `circuits/h7-seed-bench/rig.ts`, less the bench's wire junctions.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { benchRig } from "../../circuits/h7-seed-bench/rig.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { canonicalNetwork } from "../../circuits/h7-seed-bench/equivalence.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import type { Network } from "../../lib/model/index.ts"
import { h7SeedStack, withoutJunctions } from "../../circuits/h7-seed-stack/stack.ts"

function allNets(network: Network): Set<string> {
  const nets = new Set<string>()
  for (const c of network.components) {
    for (const pins of [c.pins, ...c.units.map((u) => u.pins)]) {
      for (const conn of Object.values(pins)) if (conn.kind === "net") nets.add(conn.net)
    }
  }
  return nets
}

const JUNCTION_IDS: ReadonlySet<string> = new Set(JUNCTIONS.map(junctionBoardId))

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

  test("the stack is the bench rig less its junctions, canonically, for every fit", () => {
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const expected = canonicalNetwork(benchRig(fits)).filter((c) => !JUNCTION_IDS.has(c.id))
      expect(canonicalNetwork(h7SeedStack(fits))).toEqual(expected)
    }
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
