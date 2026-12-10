import { describe, expect, test } from "bun:test"
import { FILTER_BLOCKS } from "../../circuits/cat22/blocks/filters.ts"
import { CARD_BLOCKS, CAT22_DESIGNATORS, joinBlocks } from "../../circuits/cat22/build.ts"
import { cat22Card } from "../../circuits/cat22/index.ts"
import { additionsWithin, CAT22_MODEL_ADDITIONS, scaledAdditions } from "../../circuits/cat22/model-additions.ts"
import type { ModelAddition } from "../../circuits/cat22/model-additions.ts"
import { OUTPUT2_AMPLIFIER } from "../../circuits/cat22/sheet/summation-and-outputs.ts"
import { resolveNetwork } from "../../lib/model/control-state.ts"
import { spiceNodeName } from "../../lib/sim/netlist.ts"
import { runTransient, toSpiceTransientNetlist, validateTrace } from "../../lib/sim/transient.ts"
import type { TransientTrace } from "../../lib/sim/transient.ts"
import { NO_CONTROLS } from "../sim/helpers.ts"
import { operatingPoint } from "./cat22-ac.ts"
import {
  BAND3_DETECTOR, BAND3_OP_ENV, BAND3_TRAN_ENV, BAND3_TRAN_SETTINGS, compressorBand3,
} from "./cat22-compressor-fixture.ts"
import { PLACEHOLDER } from "./cat22-placeholder.ts"
import { summingEnvironment, summingNode } from "./cat22-summing-fixture.ts"

// The card model's additions (circuits/cat22/model-additions.ts; U33): leakage resistors
// across the electrolytics of series pairs whose junctions have no DC path, labelled
// "numerical stabilization", Estimated. Structural checks are asserted. The sensitivity
// record is LOGGED, NOT ASSERTED (recorded in docs/cat22/transcription-simulated.md, "Model
// additions: sensitivity"): only that every run completes with valid traces is asserted.

const SHEET_PARTS = CARD_BLOCKS.flatMap((b) => b.parts)
const SHEET_PART_COUNT = 476
const STOCK = cat22Card({ supplied: PLACEHOLDER, bandsOff: [] })
const SCALES = [0.1, 1, 10] as const

describe("model additions: structure", () => {
  test("cat22Card includes every addition: 476 sheet parts plus the additions", () => {
    expect(SHEET_PARTS).toHaveLength(SHEET_PART_COUNT)
    expect(STOCK.components).toHaveLength(SHEET_PART_COUNT + CAT22_MODEL_ADDITIONS.length)
    const ids = new Set(STOCK.components.map((c) => c.id))
    for (const a of CAT22_MODEL_ADDITIONS) expect(ids.has(a.role), a.role).toBe(true)
    console.log(`model additions: ${CAT22_MODEL_ADDITIONS.length}, across ` +
      CAT22_MODEL_ADDITIONS.map((a) => `${a.across} ${a.value} ohm`).join(", "))
  })

  test("each addition's two pins are exactly the two nets of the capacitor named in across", () => {
    for (const a of CAT22_MODEL_ADDITIONS) {
      const cap = SHEET_PARTS.find((p) => p.designator === a.across)
      expect(cap?.kind, a.across).toBe("capacitor")
      expect(Object.values(a.pins).sort(), a.role).toEqual(Object.values(cap?.pins ?? {}).sort())
      expect(Object.keys(a.pins)).toHaveLength(2)
    }
  })

  test("every addition is prefixed model_, labelled numerical stabilization, Estimated, with a basis", () => {
    for (const a of CAT22_MODEL_ADDITIONS) {
      expect(a.role.startsWith("model_"), a.role).toBe(true)
      expect(a.label).toBe("numerical stabilization")
      expect(a.evidence).toBe("Estimated")
      expect(a.basis).toContain("https://")
    }
  })

  test("no addition's role collides with a sheet role", () => {
    const sheetRoles = new Set(Object.keys(CAT22_DESIGNATORS))
    for (const a of CAT22_MODEL_ADDITIONS) expect(sheetRoles.has(a.role), a.role).toBe(false)
    expect(new Set(CAT22_MODEL_ADDITIONS.map((a) => a.role)).size).toBe(CAT22_MODEL_ADDITIONS.length)
  })

  test("the card's nets reached only by capacitors, with the additions (logged)", () => {
    const kinds = new Map<string, Set<string>>()
    for (const c of STOCK.components) {
      const nets = c.units.flatMap((u) => Object.values(u.pins)).flatMap((p) => (p.kind === "net" ? [p.net] : []))
      for (const n of nets) kinds.set(n, new Set([...(kinds.get(n) ?? []), c.kind]))
    }
    const floating = [...kinds].filter(([, k]) => k.size === 1 && k.has("capacitor")).map(([n]) => n).sort()
    console.log(`card nets reached only by capacitors, with the additions: ${floating.join(", ") || "none"}`)
    expect(Array.isArray(floating)).toBe(true)
  })
})

// The band-split residual (tests/circuits/cat22-filters.test.ts, cat22Filters) and the Output 2
// AC record (tests/circuits/cat22-output2.test.ts) are measured on networks built from
// FILTER_BLOCKS and OUTPUT2_AMPLIFIER. None of the additions' capacitors is in those blocks,
// so no addition can enter either network: their figures at 20 Hz, 1 kHz and 20 kHz are the
// same with and without the additions by construction (change 0 dB, within 0.01 dB).
describe("model additions: the filter and Output 2 AC records", () => {
  test("no addition lies in the band-split or the Output 2 network", () => {
    expect(additionsWithin(CAT22_MODEL_ADDITIONS, joinBlocks("filters", FILTER_BLOCKS))).toEqual([])
    expect(additionsWithin(CAT22_MODEL_ADDITIONS, joinBlocks("output2_check", [...FILTER_BLOCKS, OUTPUT2_AMPLIFIER])))
      .toEqual([])
  })
})

// The largest relative change between scale 0.1 and scale 10, against the scale-1 value. A
// node that does not move at all (a node held by an ideal source, at 0 V) has change 0; a
// node at 0 V at scale 1 that does move has no relative change and throws.
const changes: number[] = []
function record(label: string, values: readonly number[]): void {
  const [lo, mid, hi] = values
  if (hi !== lo && mid === 0) throw new Error(`sensitivity ${label}: moves but is 0 V at scale 1, no relative change`)
  const change = hi === lo ? 0 : Math.abs(hi - lo) / Math.abs(mid)
  changes.push(change)
  console.log(`sensitivity ${label}: x0.1 ${lo.toFixed(6)}, x1 ${mid.toFixed(6)}, x10 ${hi.toFixed(6)}, ` +
    `change ${(100 * change).toFixed(4)}%`)
}

function at(trace: TransientTrace, seconds: number): number {
  const i = trace.time.findIndex((t) => t >= seconds)
  if (i <= 0) throw new Error(`trace ${trace.node} has no sample bracketing ${seconds} s`)
  const [t0, t1, v0, v1] = [trace.time[i - 1], trace.time[i], trace.volts[i - 1], trace.volts[i]]
  return v0 + ((v1 - v0) * (seconds - t0)) / (t1 - t0)
}

describe("model additions: sensitivity, Simulated (logged, not asserted)", () => {
  test("summation fixture operating point at scale 0.1, 1, 10", async () => {
    const nets = ["summation_common_line", "summation_clipper_coupling_mid", "tp58"]
    const runs: ReadonlyMap<string, number>[] = []
    for (const scale of SCALES) {
      runs.push(await operatingPoint(summingNode(3, [1, 2, 3, 4], scaledAdditions(scale)),
        summingEnvironment(3, [1, 2, 3, 4]), nets))
    }
    for (const n of nets) {
      const values = runs.map((r) => r.get(n) ?? Number.NaN)
      for (const v of values) expect(Number.isFinite(v)).toBe(true)
      record(`summation op ${n}`, values)
    }
  })

  test("band 3 compressor fixture operating point at scale 0.1, 1, 10", async () => {
    // Both junctions and both terminals of each paralleled capacitor: C300 (tp32, input mid),
    // C301 (input mid, attenuator input), C305 (output base, limiter mid), C304 (limiter mid,
    // tp25). tp32 is held at 0 V by the fixture's input source.
    const nets = ["tp32", "compressor_band3_input_coupling_mid", "compressor_band3_attenuator_input",
      "compressor_band3_output_base", "compressor_band3_limiter_coupling_mid", "tp25"]
    const runs: ReadonlyMap<string, number>[] = []
    for (const scale of SCALES) runs.push(await operatingPoint(compressorBand3(scaledAdditions(scale)), BAND3_OP_ENV, nets))
    for (const n of nets) {
      const values = runs.map((r) => r.get(n) ?? Number.NaN)
      for (const v of values) expect(Number.isFinite(v)).toBe(true)
      record(`band 3 op ${n}`, values)
    }
  }, 600_000)

  test("band 3 detector transient (1 kHz, 0.1 V peak burst 20-70 ms) at scale 0.1, 1, 10", async () => {
    const traces: TransientTrace[] = []
    for (const scale of SCALES) {
      const additions: readonly ModelAddition[] = scaledAdditions(scale)
      const resolved = resolveNetwork(compressorBand3(additions), NO_CONTROLS)
      const [trace] = await runTransient({
        netlist: toSpiceTransientNetlist(resolved, BAND3_TRAN_ENV), nodes: [spiceNodeName(BAND3_DETECTOR)],
        settings: BAND3_TRAN_SETTINGS,
      })
      validateTrace(trace, BAND3_TRAN_SETTINGS)
      traces.push(trace)
    }
    for (const ms of [20, 30, 70]) record(`band 3 ${BAND3_DETECTOR} at ${ms} ms`, traces.map((t) => at(t, ms / 1000)))
  }, 600_000)

  test("the largest relative change between scale 0.1 and 10", () => {
    const largest = Math.max(...changes)
    console.log(`sensitivity largest change: ${(100 * largest).toFixed(4)}% ` +
      `(${largest > 0.01 ? "over 1%: the stabilization is material" : "within 1%"})`)
    expect(Number.isFinite(largest)).toBe(true)
  })
})
