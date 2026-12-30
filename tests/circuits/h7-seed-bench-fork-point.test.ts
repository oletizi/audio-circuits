/**
 * The fork point's pins (CR-BENCH-FORK-SNAPSHOT), and the canonical form they are written in (`../../circuits/h7-seed-bench/equivalence.ts`).
 *
 * The snapshots in tests/fixtures/h7-seed-bench/fork-point/ are the prototype's fitted networks at 62f46517, written by
 * `bun circuits/h7-seed-bench/fork/snapshot.ts circuits/h7-seed-prototype tests/fixtures/h7-seed-bench/fork-point`. While the
 * bench was an unmodified copy (plan Task 1), each was held equal to `canonicalNetwork` of the bench's own fitted network.
 * Plan Task 3 moved the controls and jacks off the board, so the bench's networks differ on purpose: the rig (board plus
 * off-board items) is compared to these files instead, in tests/circuits/h7-seed-bench-equivalence.test.ts.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { canonicalNetwork, parseCanonical, type CanonicalComponent } from "../../circuits/h7-seed-bench/equivalence.ts"
import { net, NC } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/types.ts"

const FIXTURES = path.resolve(import.meta.dir, "../fixtures/h7-seed-bench/fork-point")

function readJson(file: string): unknown {
  const full = path.join(FIXTURES, file)
  if (!fs.existsSync(full)) {
    throw new Error(`${full} is not there: write it with the snapshot command in circuits/h7-seed-bench/FORK.md. Not defaulted: an absent pin would pass the comparison for the wrong reason.`)
  }
  return JSON.parse(fs.readFileSync(full, "utf8"))
}

describe("canonicalNetwork", () => {
  const sw = (contacts: Component["parameters"], pinOrder: "ab" | "ba"): Component => ({
    id: "jack", kind: "switch", parameters: contacts,
    part: { mpn: pinOrder === "ab" ? "X-1" : "X-2", footprint: pinOrder === "ab" ? "A:A" : "B:B" },
    pins: { sh: net("GND") },
    units: [{ name: "MAIN", pins: pinOrder === "ab" ? { t: net("T"), tn: NC, s: net("S") } : { s: net("S"), tn: NC, t: net("T") } }],
    provenance: { source: pinOrder === "ab" ? "one source" : "another source" },
  })
  const pot = (taper: "linear" | "log", ohms: number): Component => ({
    id: "pot", kind: "potentiometer",
    parameters: { ohms, taper: taper === "linear" ? { type: "linear" } : { type: "log", curveConstant: 2 } },
    pins: {}, units: [{ name: "MAIN", pins: { ccw: net("A"), wiper: net("B"), cw: net("C") } }],
  })
  const network = (components: readonly Component[]): Network => ({ components, ports: {}, blocks: [] })

  test("is order-independent, drops footprint and mpn, and keeps switch contacts and pot taper", () => {
    const a = sw({ positions: ["on", "off"], contacts: { on: [["t", "tn"], ["s", "t"]], off: [["s", "tn"]] } }, "ab")
    const b = sw({ positions: ["off", "on"], contacts: { off: [["tn", "s"]], on: [["t", "s"], ["tn", "t"]] } }, "ba")
    expect(canonicalNetwork(network([a, pot("linear", 10_000)]))).toEqual(canonicalNetwork(network([pot("linear", 10_000), b])))
    // pin and package pins are kept: the canonical forms are not empty
    const [first] = canonicalNetwork(network([a]))
    expect(first?.switching).toEqual({ off: [["s", "tn"]], on: [["s", "t"], ["t", "tn"]] })
    expect(first?.units["MAIN"]).toEqual({ s: "S", t: "T", tn: "NC" })
    expect(first?.pins).toEqual({ sh: "GND" })
    // a different contact, taper or resistance is a different network
    const moved = sw({ positions: ["on", "off"], contacts: { on: [["t", "tn"], ["s", "tn"]], off: [["s", "tn"]] } }, "ab")
    expect(canonicalNetwork(network([moved]))).not.toEqual(canonicalNetwork(network([a])))
    expect(canonicalNetwork(network([pot("log", 10_000)]))).not.toEqual(canonicalNetwork(network([pot("linear", 10_000)])))
    expect(canonicalNetwork(network([pot("linear", 20_000)]))).not.toEqual(canonicalNetwork(network([pot("linear", 10_000)])))
    expect(canonicalNetwork(network([pot("log", 10_000)]))[0]?.pot).toEqual({ taper: "log:2", ohms: 10_000 })
  })

  test("sorts by id", () => {
    const ids = (cs: readonly CanonicalComponent[]) => cs.map((c) => c.id)
    expect(ids(canonicalNetwork(network([pot("linear", 1), { ...pot("linear", 1), id: "a_pot" }])))).toEqual(["a_pot", "pot"])
  })
})

// The fork point's pins are no longer compared to the bench's own fitted networks: that premise held while the bench was an
// unmodified copy, and ended when plan Task 3 moved the controls and jacks off the board. The rig (the board plus the
// off-board parts wired to their junctions) is compared to these pins instead, by `benchDifferences`, in
// tests/circuits/h7-seed-bench-equivalence.test.ts; designators.json is held against the bench's DESIGNATORS (the retired
// ones and J22-J37) in integration/circuits/h7-seed-bench-junctions.test.ts. What stays here: each pin is present and parses.
describe("the fork-point snapshots", () => {
  for (const config of ["seed-default", "board-codec"] as const) {
    for (const fit of ["pot", "button"] as const) {
      test(`${config}-${fit}.json is present and in canonical form`, () => {
        const parsed = parseCanonical(JSON.stringify(readJson(`${config}-${fit}.json`)))
        expect(parsed.length).toBeGreaterThan(200)
        expect(parsed.map((c) => c.id)).toEqual([...parsed.map((c) => c.id)].sort())
      })
    }
  }
})
