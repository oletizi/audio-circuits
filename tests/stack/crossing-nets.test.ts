/** The generic crossing-net tool, on a small hand-built network. */
import { describe, expect, test } from "bun:test"
import { NC, net } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { crossingNets } from "../../tools/stack/crossing-nets.ts"

function part(id: string, pins: Record<string, string | null>, unitPins: Record<string, string | null> = {}): Component {
  const conn = (v: string | null) => (v === null ? NC : net(v))
  return {
    id,
    kind: "ic",
    parameters: {},
    pins: Object.fromEntries(Object.entries(pins).map(([k, v]) => [k, conn(v)])),
    units: [{ name: "MAIN", pins: Object.fromEntries(Object.entries(unitPins).map(([k, v]) => [k, conn(v)])) }],
  }
}

const network = (components: readonly Component[]): Network => ({ components, ports: {}, blocks: [] })
const boardOf = (c: Component): string => (c.id.startsWith("a_") ? "a" : "b")

describe("crossingNets", () => {
  test("a net shared across boards is returned with both boards, sorted", () => {
    const n = network([part("a_x", { p: "SHARED" }), part("b_y", { p: "SHARED" })])
    expect(crossingNets(n, boardOf)).toEqual([{ net: "SHARED", boards: ["a", "b"] }])
  })
  test("a net with all pins on one board is not returned", () => {
    const n = network([part("a_x", { p: "LOCAL" }), part("a_y", { p: "LOCAL" }), part("b_z", { p: "OTHER" })])
    expect(crossingNets(n, boardOf)).toEqual([])
  })
  test("an NC pin does not make a net cross", () => {
    const n = network([part("a_x", { p: "N" }), part("b_y", { p: null })])
    expect(crossingNets(n, boardOf)).toEqual([])
  })
  test("a unit pin counts like a package pin", () => {
    const n = network([part("a_x", { p: "U" }), part("b_y", {}, { q: "U" })])
    expect(crossingNets(n, boardOf)).toEqual([{ net: "U", boards: ["a", "b"] }])
  })
  test("results are ordered by net name", () => {
    const n = network([part("a_x", { p: "Z", q: "M" }), part("b_y", { p: "Z", q: "M" })])
    expect(crossingNets(n, boardOf).map((c) => c.net)).toEqual(["M", "Z"])
  })
})
