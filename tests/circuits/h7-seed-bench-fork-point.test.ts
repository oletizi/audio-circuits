/**
 * The fork point's pins (CR-BENCH-FORK-SNAPSHOT), and the canonical form they are written in (`../../circuits/h7-seed-bench/equivalence.ts`).
 *
 * The snapshots in tests/fixtures/h7-seed-bench/fork-point/ are the prototype's fitted networks at 62f46517, written by
 * `bun circuits/h7-seed-bench/fork/snapshot.ts circuits/h7-seed-prototype tests/fixtures/h7-seed-bench/fork-point`. While the
 * bench is an unmodified copy, each must equal `canonicalNetwork` of the bench's own fitted network: that is the proof
 * the copy is faithful. Task 3 moves panel parts off the board, after which the bench's networks differ on purpose and the
 * rig (board plus off-board items) is what is compared to these files instead.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { MANIFEST, withControlFits, type ControlFits } from "../../circuits/h7-seed-bench/manifest.ts"
import { fittedNetwork, type Configuration } from "../../circuits/h7-seed-bench/population.ts"
import { canonicalNetwork, type CanonicalComponent } from "../../circuits/h7-seed-bench/equivalence.ts"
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

const POT: ControlFits = ["pot", "pot", "pot", "pot", "pot", "pot"]
const BUTTON: ControlFits = ["button", "button", "button", "button", "button", "button"]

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

describe("the fork-point snapshots equal the bench's own fitted networks (an unmodified copy)", () => {
  const configs: readonly Configuration[] = ["seed-default", "board-codec"]
  const fits: readonly (readonly [string, ControlFits])[] = [["pot", POT], ["button", BUTTON]]
  for (const config of configs) {
    for (const [fitName, fit] of fits) {
      test(`${config}, every position ${fitName}`, () => {
        const expected = canonicalNetwork(fittedNetwork(h7SeedBench(), withControlFits(MANIFEST, fit), config))
        expect(expected.length).toBeGreaterThan(200)
        expect(readJson(`${config}-${fitName}.json`)).toEqual(JSON.parse(JSON.stringify(expected)))
      })
    }
  }

  test("designators.json is the bench's DESIGNATORS", () => {
    expect(readJson("designators.json")).toEqual(JSON.parse(JSON.stringify(DESIGNATORS)))
  })
})
