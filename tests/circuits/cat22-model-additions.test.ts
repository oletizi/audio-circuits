import { describe, expect, test } from "bun:test"
import { CARD_BLOCKS, CAT22_DESIGNATORS } from "../../circuits/cat22/build.ts"
import { cat22Card } from "../../circuits/cat22/index.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { CAT22_MODEL_ADDITIONS, LEAKAGE_ACROSS, scaledAdditions } from "../../circuits/cat22/model-additions.ts"
import type { ModelAddition } from "../../circuits/cat22/model-additions.ts"
import { resolveNetwork } from "../../lib/model/control-state.ts"
import type { Network } from "../../lib/model/types.ts"
import { spiceNodeName } from "../../lib/sim/netlist.ts"
import { runTransient, toSpiceTransientNetlist, validateTrace } from "../../lib/sim/transient.ts"
import type { TransientTrace } from "../../lib/sim/transient.ts"
import { NO_CONTROLS } from "../sim/helpers.ts"
import { abs, operatingPoint, sampleAt, sweepNets } from "../../circuits/cat22/reference/ac.ts"
import {
  BAND3_DETECTOR, BAND3_OP_ENV, BAND3_TRAN_ENV, BAND3_TRAN_SETTINGS, compressorBand3,
} from "./cat22-compressor-fixture.ts"
import { PLACEHOLDER } from "./cat22-placeholder.ts"
import { summingEnvironment, summingNode } from "./cat22-summing-fixture.ts"

// The card model's additions (circuits/cat22/model-additions.ts; U33): leakage resistors
// across the electrolytics of series pairs whose junctions have no DC path, labelled
// "numerical stabilization", Estimated. Structural checks, the capacitor-only census and the
// summing-node AC check (x0.1 against x10 within 0.05 dB, by operator ruling) are asserted. The sensitivity
// record is LOGGED, NOT ASSERTED (recorded in docs/cat22/transcription-simulated.md, "Model
// additions: sensitivity"): only that every run completes with valid traces is asserted.

const SHEET_PARTS = CARD_BLOCKS.flatMap((b) => b.parts)
const SHEET_PART_COUNT = 476
const STOCK = cat22Card({ supplied: PLACEHOLDER, bandsOff: [], composition: "stock", mode: "none" })
const SCALES = [0.1, 1, 10] as const

// Nets every one of whose connections is a capacitor pin: no DC path of their own.
function capacitorOnlyNets(network: Network): string[] {
  const kinds = new Map<string, Set<string>>()
  for (const c of network.components) {
    const nets = c.units.flatMap((u) => Object.values(u.pins)).flatMap((p) => (p.kind === "net" ? [p.net] : []))
    for (const n of nets) kinds.set(n, new Set([...(kinds.get(n) ?? []), c.kind]))
  }
  return [...kinds].filter(([, k]) => k.size === 1 && k.has("capacitor")).map(([n]) => n).sort()
}

// The junctions of the LEAKAGE_ACROSS pairs: the nets two of its capacitors share.
function leakageJunctions(): string[] {
  const count = new Map<string, number>()
  for (const d of LEAKAGE_ACROSS) {
    const cap = SHEET_PARTS.find((p) => p.designator === d)
    if (cap === undefined) throw new Error(`LEAKAGE_ACROSS names ${d}, which the card does not carry`)
    for (const n of Object.values(cap.pins)) count.set(n, (count.get(n) ?? 0) + 1)
  }
  return [...count].filter(([, k]) => k === 2).map(([n]) => n).sort()
}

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

  test("with the additions, no net of the card is reached only by capacitors", () => {
    const floating = capacitorOnlyNets(STOCK)
    console.log(`card nets reached only by capacitors, with the additions: ${floating.join(", ") || "none"}`)
    expect(floating).toEqual([])
  })

  test("without them, the nets reached only by capacitors are exactly the LEAKAGE_ACROSS junctions", () => {
    const sheetOnly: Network = { ...STOCK, components: STOCK.components.filter((c) => !c.id.startsWith("model_")) }
    expect(sheetOnly.components).toHaveLength(SHEET_PART_COUNT)
    const floating = capacitorOnlyNets(sheetOnly)
    console.log(`card nets reached only by capacitors, sheet parts only: ${floating.join(", ")}`)
    expect(floating).toEqual(leakageJunctions())
    expect(floating).toHaveLength(9)
  })
})

// The summing-node fixture is where additions sit in a signal path: C531 and C532 couple the
// common line to the clipper node. Its line response (stock, all four Rn09) and its lift (R109
// and R209 removed) at 20 Hz, 1 kHz and 20 kHz, with every addition at x0.1 against x10,
// must agree within SUMMING_NODE_LEAKAGE_TOLERANCE_DB. The band-split and Output 2 networks
// hold none of the paralleled capacitors, so they cannot show an effect and are not used.
//
// Operator ruling (Task 5 fix round 2), for this check only: 0.05 dB. The plan's 0.01 dB was
// exceeded as measured: the line response moves 0.041 dB and the lift 0.023 dB between x0.1
// and x10 (docs/cat22/transcription-simulated.md, "Summing-node AC response"). Every other
// tolerance is unchanged.
const SUMMING_NODE_LEAKAGE_TOLERANCE_DB = 0.05
const AC_FREQUENCIES = [20, 1000, 20_000]

async function lineGain(scale: number, driven: BandNumber, present: readonly BandNumber[], hz: number): Promise<number> {
  const samples = await sweepNets(summingNode(driven, present, scaledAdditions(scale)),
    summingEnvironment(driven, present), { pointsPerDecade: 1, startHz: hz, stopHz: hz }, ["summation_common_line"])
  return abs(sampleAt(samples, hz).at("summation_common_line"))
}

describe("model additions: the summing-node AC response does not depend on their value", () => {
  for (const band of [3, 4] as const) {
    test(`band ${band} driven: line response and lift at x0.1 and x10 within ${SUMMING_NODE_LEAKAGE_TOLERANCE_DB} dB`, async () => {
      const deltas: number[] = [] // every figure is logged before any is asserted
      for (const hz of AC_FREQUENCIES) {
        const [stockLo, stockHi] = [await lineGain(0.1, band, [1, 2, 3, 4], hz), await lineGain(10, band, [1, 2, 3, 4], hz)]
        const [liftLo, liftHi] = [await lineGain(0.1, band, [3, 4], hz), await lineGain(10, band, [3, 4], hz)]
        const responseDb = 20 * Math.log10(stockHi / stockLo)
        const riseLo = 20 * Math.log10(liftLo / stockLo)
        const riseHi = 20 * Math.log10(liftHi / stockHi)
        console.log(`summing-node AC band ${band} ${hz} Hz: stock x0.1 ${stockLo.toFixed(6)}, x10 ` +
          `${stockHi.toFixed(6)} (${responseDb.toFixed(5)} dB); rise x0.1 ${riseLo.toFixed(5)} dB, x10 ` +
          `${riseHi.toFixed(5)} dB (${(riseHi - riseLo).toFixed(5)} dB)`)
        deltas.push(responseDb, riseHi - riseLo)
      }
      for (const d of deltas) expect(Math.abs(d)).toBeLessThanOrEqual(SUMMING_NODE_LEAKAGE_TOLERANCE_DB)
    }, 120_000)
  }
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
