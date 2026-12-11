/**
 * The bench board's rig equals the fork point (plan Task 3; CR-BENCH-NOT-CARRIED, CR-BENCH-OFF-BOARD-PARTS in
 * docs/h7-seed-bench/decisions.md; anti-goal 2 of the spec).
 *
 * The rig is the board plus each off-board item (a pot or button, a jack, a footswitch) with every pin on the net of the
 * junction pad it is wired to (`circuits/h7-seed-bench/rig.ts`). Fitted, it must equal the prototype's fitted network at the
 * fork point, pinned in tests/fixtures/h7-seed-bench/fork-point/, in the seed-default snapshots. The junctions are the only
 * parts the bench adds, and the footswitch's two connectors the only parts it leaves out.
 *
 * THE BOARD-CODEC SNAPSHOTS ARE NOT COMPARED. The owner's G343 took the board codec's path off the bench, and its
 * board-codec configuration with it (CR-BENCH-G343, ruling R37a), so the bench has no network to hold against them. They
 * stay committed as the fork point's record (FORK.md). In seed-default those parts were never fitted, so removing them
 * leaves the seed-default comparison unchanged: that comparison is what shows G343 removed nothing else.
 *
 * Each negative control changes one thing the review focus names and must be reported, naming the part and the pin.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import {
  NAMED_DIFFERENCES, NOT_CARRIED, benchDifferences, canonicalNetwork, differenceLine, parseCanonical, type CanonicalComponent,
} from "../../circuits/h7-seed-bench/equivalence.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { RENAMED, benchOnlyIds } from "./h7-seed-bench-exemptions.ts"
import { MANIFEST, withControlFits, type ControlFits } from "../../circuits/h7-seed-bench/manifest.ts"
import { OFF_BOARD, type OffBoardItem } from "../../circuits/h7-seed-bench/off-board.ts"
import { fittedNetwork, type Configuration, type PopulationManifest } from "../../circuits/h7-seed-bench/population.ts"
import { assembleRig, benchRig } from "../../circuits/h7-seed-bench/rig.ts"
import type { Component, Network } from "../../lib/model/types.ts"

const FIXTURES = path.resolve(import.meta.dir, "../fixtures/h7-seed-bench/fork-point")

function fixture(config: Configuration, fit: "pot" | "button"): readonly CanonicalComponent[] {
  const file = path.join(FIXTURES, `${config}-${fit}.json`)
  if (!fs.existsSync(file)) {
    throw new Error(`${file} is not there: write it with the snapshot command in circuits/h7-seed-bench/FORK.md. Not defaulted: an absent pin would pass for the wrong reason.`)
  }
  return parseCanonical(fs.readFileSync(file, "utf8"))
}

const POT: ControlFits = ["pot", "pot", "pot", "pot", "pot", "pot"]
const BUTTON: ControlFits = ["button", "button", "button", "button", "button", "button"]
const FITS: Readonly<Record<"pot" | "button", ControlFits>> = { pot: POT, button: BUTTON }

/** The exemptions for a fitted rig in a configuration: junctions unfiltered, test pads less the configuration's unfitted ones. */
function exemptIn(config: Configuration) {
  return { benchOnly: benchOnlyIds(config), notCarried: NOT_CARRIED.map((n) => n.id), renamed: RENAMED }
}
const NAMED = NAMED_DIFFERENCES.map((d) => differenceLine(d.component, `pin ${d.pin}`, d.fork, d.bench))

function differences(rig: Network, config: Configuration, fit: "pot" | "button", manifest: PopulationManifest = withControlFits(MANIFEST, FITS[fit])): readonly string[] {
  const fitted = fittedNetwork(rig, manifest, config)
  return benchDifferences(fitted, fixture(config, fit), exemptIn(config))
}

/** OFF_BOARD with one item replaced. */
function withItem(junction: string, change: (item: OffBoardItem) => OffBoardItem): readonly OffBoardItem[] {
  const found = OFF_BOARD.some((i) => i.junction === junction)
  if (!found) throw new Error(`OFF_BOARD has no item wired to ${junction}`)
  return OFF_BOARD.map((i) => (i.junction === junction ? change(i) : i))
}

/** One fit of an item with its component or wiring changed. */
function withFit(item: OffBoardItem, fit: string, change: (f: OffBoardItem["fits"][string]) => OffBoardItem["fits"][string]): OffBoardItem {
  const current = item.fits[fit]
  if (current === undefined) throw new Error(`${item.junction} has no fit "${fit}"`)
  return { ...item, fits: { ...item.fits, [fit]: change(current) } }
}

/** The board with one component's MAIN pins replaced. */
function withPins(board: Network, id: string, change: (pins: Component["units"][number]["pins"]) => Component["units"][number]["pins"]): Network {
  if (!board.components.some((c) => c.id === id)) throw new Error(`the board has no ${id}`)
  return {
    ...board,
    components: board.components.map((c) => (c.id !== id ? c : { ...c, units: c.units.map((u) => ({ ...u, pins: change(u.pins) })) })),
  }
}

function withoutKey<T>(record: Readonly<Record<string, T>>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key))
}

describe("the rig equals the fork point", () => {
  const configs: readonly Configuration[] = ["seed-default"]
  const fitChoices: readonly ("pot" | "button")[] = ["pot", "button"]
  for (const config of configs) {
    for (const fit of fitChoices) {
      test(`${config}, every position ${fit}`, () => {
        expect(fixture(config, fit).length).toBeGreaterThan(200)
        expect(differences(benchRig(FITS[fit]), config, fit)).toEqual(NAMED)
      })
    }
  }

  test("NAMED_DIFFERENCES is empty: the bench is the fork's circuit, and a change to it is named here or this file fails", () => {
    expect(NAMED_DIFFERENCES).toEqual([])
  })
})

describe("negative controls: each is reported, naming the part and the pin", () => {
  const board = h7SeedBench()
  const has = (out: readonly string[], ...parts: readonly string[]) => out.some((line) => parts.every((p) => line.includes(p)))

  test("a button returned to the GND pad is reported (Review Focus 1)", () => {
    const items = withItem("panel_jn_pos1", (i) => withFit(i, "button", (f) => ({ ...f, wiring: { "1": "NODE", "2": "GND" } })))
    const out = differences(assembleRig(board, items, BUTTON), "seed-default", "button")
    expect(has(out, "panel_sw_btn1", "pin 2", "panel_POS1_BTN", "GND")).toBe(true)
  })

  test("pot ccw and cw swapped is reported", () => {
    const items = withItem("panel_jn_pos1", (i) => withFit(i, "pot", (f) => ({ ...f, wiring: { ccw: "VREF", wiper: "NODE", cw: "GND" } })))
    const out = differences(assembleRig(board, items, POT), "seed-default", "pot")
    expect(has(out, "panel_rv_pos1", "pin ccw", "GND", "VREF_A")).toBe(true)
    expect(has(out, "panel_rv_pos1", "pin cw")).toBe(true)
  })

  test("the right input without its TN pad, and the expression jack without RN, are each reported (Review Focus 2)", () => {
    const noTn = assembleRig(
      withPins(board, "bypass_jn_in_r", (p) => withoutKey(p, "TN")),
      withItem("bypass_jn_in_r", (i) => withFit(i, "always", (f) => ({ ...f, wiring: withoutKey(f.wiring, "TN") }))),
      POT,
    )
    expect(has(differences(noTn, "seed-default", "pot"), "bypass_j_in_r", "pin TN", "bypass_IN_TIP_L", "NC")).toBe(true)
    const noRn = assembleRig(
      withPins(board, "io_jn_exp", (p) => withoutKey(p, "RN")),
      withItem("io_jn_exp", (i) => withFit(i, "always", (f) => ({ ...f, wiring: withoutKey(f.wiring, "RN") }))),
      POT,
    )
    expect(has(differences(noRn, "seed-default", "pot"), "io_j_exp", "pin RN", "io_EXP_RN", "NC")).toBe(true)
  })

  const withContacts = (contacts: Readonly<Record<string, readonly (readonly [string, string])[]>>) =>
    (f: OffBoardItem["fits"][string]): OffBoardItem["fits"][string] => {
      const p = f.component.parameters
      if (!("positions" in p)) throw new Error(`${f.component.id} is not a switching part`)
      return { ...f, component: { ...f.component, parameters: { positions: p.positions, contacts } } }
    }

  test("the right input's T-TN contact removed is reported", () => {
    const items = withItem("bypass_jn_in_r", (i) => withFit(i, "always", withContacts({ "no plug": [], "plug in": [] })))
    expect(has(differences(assembleRig(board, items, POT), "seed-default", "pot"), "bypass_j_in_r", "contacts")).toBe(true)
  })

  test("the expression jack's R-RN contact moved to the plug-in position is reported", () => {
    const items = withItem("io_jn_exp", (i) => withFit(i, "always", withContacts({ "no plug": [], "plug in": [["R", "RN"]] })))
    expect(has(differences(assembleRig(board, items, POT), "seed-default", "pot"), "io_j_exp", "contacts")).toBe(true)
  })

  test("a pot's taper changed is reported", () => {
    const items = withItem("panel_jn_pos3", (i) => withFit(i, "pot", (f) => {
      const p = f.component.parameters
      if (!("taper" in p)) throw new Error(`${f.component.id} is not a pot`)
      return { ...f, component: { ...f.component, parameters: { ohms: p.ohms, taper: { type: "log", curveConstant: 2 } } } }
    }))
    expect(has(differences(assembleRig(board, items, POT), "seed-default", "pot"), "panel_rv_pos3", "taper", "linear", "log:2")).toBe(true)
  })

  test("R_PU fitted beside a pot is reported", () => {
    const pots = withControlFits(MANIFEST, POT)
    const alternatives = pots.alternatives.map((a) => (a.id !== "pos1_fit" ? a : { ...a, options: { ...a.options, pot: ["panel_r_pu1"] } }))
    const out = differences(benchRig(POT), "seed-default", "pot", { ...pots, alternatives })
    expect(has(out, "panel_r_pu1", "fork absent")).toBe(true)
  })

  test("an IN L junction pin on IN_TIP_R is reported", () => {
    const rig = assembleRig(withPins(board, "bypass_jn_in_l", (p) => ({ ...p, T: { kind: "net", net: "bypass_IN_TIP_R" } })), OFF_BOARD, POT)
    expect(has(differences(rig, "seed-default", "pot"), "bypass_j_in_l", "pin T", "bypass_IN_TIP_L", "bypass_IN_TIP_R")).toBe(true)
  })

  test("a junction missing from the rig is refused, not filtered away (the bench-only guard stays reachable)", () => {
    const whole = fittedNetwork(benchRig(POT), withControlFits(MANIFEST, POT), "seed-default")
    const fitted = { ...whole, components: whole.components.filter((c) => c.id !== "power_jn_9v") }
    expect(() => benchDifferences(fitted, fixture("seed-default", "pot"), exemptIn("seed-default"))).toThrow(/bench-only "power_jn_9v" is not in the rig/)
  })

  test("a resistor listed as bench-only is refused", () => {
    const fitted = fittedNetwork(benchRig(POT), withControlFits(MANIFEST, POT), "seed-default")
    expect(() => benchDifferences(fitted, fixture("seed-default", "pot"), { ...exemptIn("seed-default"), benchOnly: [...exemptIn("seed-default").benchOnly, "panel_r_btn1"] }))
      .toThrow(/panel_r_btn1.*not a connector/)
  })

  test("a not-carried connector whose net nothing else holds is refused", () => {
    const fitted = fittedNetwork(benchRig(POT), withControlFits(MANIFEST, POT), "seed-default")
    const lonely: CanonicalComponent = {
      id: "panel_j_lonely", kind: "connector", value: null, pins: {}, units: { MAIN: { "1": "panel_LONELY", "2": "GND" } }, switching: null, pot: null,
    }
    const fork = [...fixture("seed-default", "pot"), lonely]
    expect(() => benchDifferences(fitted, fork, { ...exemptIn("seed-default"), notCarried: [...exemptIn("seed-default").notCarried, "panel_j_lonely"] }))
      .toThrow(/panel_j_lonely.*panel_LONELY/)
  })
})

describe("NOT_CARRIED (CR-BENCH-NOT-CARRIED)", () => {
  test("names the four footswitch connectors, each with its reason", () => {
    expect(NOT_CARRIED.map((n) => n.id)).toEqual(["panel_j_fsw1", "panel_j_fsw1_hung", "panel_j_fsw2", "panel_j_fsw2_hung"])
    for (const n of NOT_CARRIED) expect(n.reason).not.toBe("")
  })

  test("the rig's canonical form holds none of them and every junction", () => {
    const ids = new Set(canonicalNetwork(benchRig(POT)).map((c) => c.id))
    for (const n of NOT_CARRIED) expect(ids.has(n.id)).toBe(false)
    for (const j of JUNCTIONS) expect(ids.has(junctionBoardId(j))).toBe(true)
  })
})

describe("the pruned nets' renames (G343, ruling R37e)", () => {
  const fitted = fittedNetwork(benchRig(POT), withControlFits(MANIFEST, POT), "seed-default")

  test("are the six nets of the pruned ports, by the fork's names, and without them each renamed pin is reported", () => {
    expect([...RENAMED.values()].sort()).toEqual(["3V3_D", "CODEC_IN_L", "CODEC_IN_R", "CODEC_OUT_L", "CODEC_OUT_R", "VIN_9V"])
    const out = benchDifferences(fitted, fixture("seed-default", "pot"), { ...exemptIn("seed-default"), renamed: new Map() })
    expect(out.length).toBeGreaterThan(0)
    expect(out.every((line) => [...RENAMED.keys()].some((n) => line.endsWith(`bench ${n}`)))).toBe(true)
  })

  test("a rename onto a net the bench still has is refused: it would hide two nets merged", () => {
    expect(() => benchDifferences(fitted, fixture("seed-default", "pot"), { ...exemptIn("seed-default"), renamed: new Map([["power_VIN_9V", "GND"]]) }))
      .toThrow(/would merge two nets/)
  })
})
