import { describe, expect, test } from "bun:test"
import { BAND_AOT, CAT35_P57, CAT35_PINS, CAT35_STAGE_A_START } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import {
  CAT35_FIT_FIXTURE, CAT35_OUTPUT_DC, CAT35_PIN_DC, CAT35_RUN, CAT35_SUMMING_DC, cat35BandNetwork,
  cat35HarnessFixture, followerParts, measureCat35, measureCat35Settled, measureCat35With,
} from "../../circuits/cat22/fit/cat35-harness.ts"
import type { Cat35Candidate } from "../../circuits/cat22/fit/cat35-harness.ts"
import { cat35EncoderOperatingPoint, measureCat35EncoderSettled } from "../../circuits/cat22/fit/cat35-encoder.ts"
import { cat35Deck } from "../../circuits/cat22/fit/cat35-measure.ts"
import { modelFileFet, STAND_IN_FET, withFetCandidate } from "../../circuits/cat22/fit/fet-candidate.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { deviceModel } from "../../lib/sim/models/index.ts"
import { spiceNodeName } from "../../lib/sim/netlist.ts"
import { runTransient } from "../../lib/sim/transient.ts"
import type { TransientSettings } from "../../lib/sim/transient.ts"
import { PLACEHOLDER } from "./cat22-placeholder.ts"

// The per-band Cat. 35 harness (circuits/cat22/fit/cat35-harness.ts) and its termination check
// against the encoder composition (cat35-encoder.ts). docs/cat22/fitting.md records the
// figures these tests log.

const BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const CONDITIONS: readonly Cat35Condition[] = ["gain", "law1", "law2"]
const STAGE_A_ALL: Readonly<Record<string, string>> = Object.assign({}, ...BANDS.map((b) => CAT35_STAGE_A_START[b]))
// Every check here runs with the 2N5457 stand-in FET (STAND_IN_FET, read from SPF321.spice),
// as the R5 DC record and the termination check were made, not with the fitted SPF321_SHUNT.
const stageA = (band: BandNumber): Cat35Candidate => ({ aot: CAT35_STAGE_A_START[band], fet: STAND_IN_FET })

// The fixture criterion the operator approved with the plan (task 2 brief): AC within 0.05 dB,
// output DC within 10 mV.
const AC_DB = 0.05
const DC_V = 0.01

const SHORT: TransientSettings = { stepSeconds: 1e-5, stopSeconds: 1e-3, saveFromSeconds: 0, maxStepSeconds: 1e-5 }

describe("withFetCandidate", () => {
  const deck = cat35Deck(cat35HarnessFixture(3, stageA(3)), 0.002, SHORT)
  const fet = { vto: -1.75, beta: 1.25e-3 }

  test("STAND_IN_FET is SPF321.spice's VTO and BETA (the 2N5457 stand-in)", () => {
    const file = deviceModel("SPF321").spice
    expect(STAND_IN_FET.vto).toBe(Number(/VTO=(\S+)/.exec(file)?.[1]))
    expect(STAND_IN_FET.beta).toBe(Number(/BETA=(\S+)/.exec(file)?.[1]))
  })

  test("modelFileFet() is SPF321_SHUNT.spice's VTO and BETA, and differs from the stand-in", () => {
    const file = deviceModel("SPF321_SHUNT").spice
    expect(modelFileFet().vto).toBe(Number(/VTO=(\S+)/.exec(file)?.[1]))
    expect(modelFileFet().beta).toBe(Number(/BETA=(\S+)/.exec(file)?.[1]))
    expect(modelFileFet()).not.toEqual(STAND_IN_FET)
  })

  test("replaces VTO and BETA and leaves the rest of the deck byte-identical", () => {
    const out = withFetCandidate(deck, fet)
    const before = deck.split("\n")
    const after = out.split("\n")
    expect(after.length).toBe(before.length)
    const changed = before.map((l, i) => i).filter((i) => before[i] !== after[i])
    expect(changed.length).toBe(1)
    const i = changed[0] ?? -1
    const line = after[i] ?? ""
    expect(line.startsWith(".model SPF321_SHUNT NJF(")).toBe(true)
    expect(Number(/VTO=(\S+?)[\s)]/.exec(line)?.[1])).toBe(fet.vto)
    expect(Number(/BETA=(\S+?)[\s)]/.exec(line)?.[1])).toBe(fet.beta)
    const rest = (l: string): string => l.replace(/VTO=\S+? /, "").replace(/BETA=\S+? /, "")
    expect(rest(line)).toBe(rest(before[i] ?? ""))
    expect(line).toContain("LAMBDA=3.33E-3 CGS=3p CGD=1.5p")
  })

  test("throws on a deck with no SPF321_SHUNT model line and on one with two", () => {
    const line = deck.split("\n").find((l) => l.startsWith(".model SPF321_SHUNT")) ?? ""
    expect(line).not.toBe("")
    expect(() => withFetCandidate(deck.replace(`${line}\n`, ""), fet)).toThrow(/exactly one.*found 0/)
    expect(() => withFetCandidate(deck.replace(line, `${line}\n${line}`), fet)).toThrow(/exactly one.*found 2/)
  })
})

describe("the harness network", () => {
  test("has no voltage source on summation_common_line and contains all four Rn09", () => {
    for (const band of BANDS) {
      const network = cat35BandNetwork(band, stageA(band))
      const mixes = BANDS.map((b) => network.components.find((c) => c.id === `compressor_band${b}_summation_mix_r`))
      for (const m of mixes) {
        expect(m).toBeDefined()
        expect(Object.values(m?.units[0]?.pins ?? {}).some((p) => p.kind === "net" && p.net === "summation_common_line")).toBe(true)
      }
      const deck = cat35Deck(cat35HarnessFixture(band, stageA(band)), 0.002, SHORT)
      const sources = deck.split("\n").filter((l) => /^V/i.test(l))
      const onLine = sources.filter((l) => l.split(/\s+/).slice(1, 3).includes(spiceNodeName("summation_common_line")))
      console.log(`harness band ${band}: ${network.components.length} components; follower ` +
        `${followerParts(band).map((p) => p.designator).join(", ")}; sources ${sources.map((l) => l.split(/\s+/)[0]).join(", ")}`)
      expect(onLine).toEqual([])
    }
  })

  // The 1 microvolt tolerance is record precision: cat35-dc.ts stores the figures to the
  // microvolt, so this gates that the stored record reproduces, not how the circuit behaves.
  test("the stored DC figures are the encoder operating point at the stage-a start values (the recorded run)", async () => {
    const nets = [...BANDS.flatMap((b) => [CAT35_PINS[b].drive, CAT35_PINS[b].output]), "summation_common_line"]
    const op = await cat35EncoderOperatingPoint({ aot: STAGE_A_ALL, fet: STAND_IN_FET }, nets)
    for (const b of BANDS) {
      expect(Math.abs((op[CAT35_PINS[b].drive] ?? NaN) - CAT35_PIN_DC[b])).toBeLessThan(1e-6)
      expect(Math.abs((op[CAT35_PINS[b].output] ?? NaN) - CAT35_OUTPUT_DC[b])).toBeLessThan(1e-6)
    }
    expect(Math.abs((op.summation_common_line ?? NaN) - CAT35_SUMMING_DC)).toBeLessThan(1e-6)
  }, 120_000)

  test("undriven, each band's follower emitter DC matches the encoder composition's within 2%", async () => {
    const enc = await cat35EncoderOperatingPoint({ aot: STAGE_A_ALL, fet: STAND_IN_FET }, BANDS.map((b) => CAT35_PINS[b].follower))
    for (const band of BANDS) {
      const node = spiceNodeName(CAT35_PINS[band].follower)
      // The transient's first point is its DC operating point; the drive's amplitude is 0.
      const [trace] = await runTransient({ netlist: cat35Deck(cat35HarnessFixture(band, stageA(band)), 0, SHORT), nodes: [node], settings: SHORT })
      const harness = trace?.volts[0] ?? NaN
      const encoder = enc[CAT35_PINS[band].follower] ?? NaN
      const rel = Math.abs(harness - encoder) / Math.abs(encoder)
      console.log(`follower DC band ${band} (${CAT35_PINS[band].follower}): harness ${harness.toFixed(4)} V, ` +
        `encoder ${encoder.toFixed(4)} V, ${(rel * 100).toFixed(3)}%`)
      expect(rel).toBeLessThan(0.02)
    }
  }, 120_000)
})

describe("measureCat35", () => {
  test("throws \"not settled\" when the run cannot settle in maxSeconds (band 1, Law 2, 0.02 s)", async () => {
    const run = { initialSeconds: 0.02, maxSeconds: 0.02, windowCycles: 4, pointsPerCycle: 64 }
    await expect(measureCat35With(1, "law2", CAT35_P57.law2.inputRms, stageA(1), run)).rejects.toThrow(/not settled/)
  }, 120_000)

  test("band 3 Gain with the placeholder values returns finite figures (logged, not asserted)", async () => {
    const aot = Object.fromEntries(BAND_AOT[3].map((d) => [d, PLACEHOLDER.R301]))
    const started = performance.now()
    const m = await measureCat35(3, "gain", CAT35_P57.gain.inputRms, { aot, fet: STAND_IN_FET })
    const seconds = (performance.now() - started) / 1000
    console.log(`band 3 gain, placeholder 10k: output ${(m.outputAcRms * 1000).toFixed(3)} mV AC, ` +
      `${m.outputDc.toFixed(3)} V DC, control ${m.controlDc.toFixed(3)} V; ${seconds.toFixed(2)} s per measurement ` +
      `(CAT35_RUN ${JSON.stringify(CAT35_RUN)})`)
    for (const v of [m.outputAcRms, m.outputDc, m.controlDc, seconds]) expect(Number.isFinite(v)).toBe(true)
  }, 300_000)
})

describe("termination check: harness against the encoder composition (stage-a start, stand-in FET)", () => {
  test(`every band and condition: AC within ${AC_DB} dB, output DC within ${DC_V * 1000} mV`, async () => {
    const rows: string[] = []
    const failures: string[] = []
    const seconds: { readonly harness: number[]; readonly encoder: number[] } = { harness: [], encoder: [] }
    for (const band of BANDS) {
      for (const condition of CONDITIONS) {
        const input = CAT35_P57[condition].inputRms
        const h = await measureCat35Settled(band, condition, input, stageA(band), CAT35_RUN)
        const e = await measureCat35EncoderSettled(band, condition, input, { aot: STAGE_A_ALL, fet: STAND_IN_FET }, CAT35_RUN)
        seconds.harness.push(h.wallSeconds)
        seconds.encoder.push(e.wallSeconds)
        const db = 20 * Math.log10(h.measure.outputAcRms / e.measure.outputAcRms)
        const dc = h.measure.outputDc - e.measure.outputDc
        rows.push(`| ${band} | ${condition} | ${(h.measure.outputAcRms * 1e3).toFixed(4)} | ${(e.measure.outputAcRms * 1e3).toFixed(4)} | ` +
          `${db.toFixed(4)} | ${h.measure.outputDc.toFixed(4)} | ${e.measure.outputDc.toFixed(4)} | ${(dc * 1e3).toFixed(2)} | ` +
          `${h.measure.controlDc.toFixed(4)} | ${e.measure.controlDc.toFixed(4)} | ${h.stopSeconds} / ${e.stopSeconds} | ` +
          `${h.wallSeconds.toFixed(2)} | ${e.wallSeconds.toFixed(2)} |`)
        if (!(Math.abs(db) <= AC_DB)) failures.push(`band ${band} ${condition}: AC ${db.toFixed(4)} dB`)
        if (!(Math.abs(dc) <= DC_V)) failures.push(`band ${band} ${condition}: DC ${(dc * 1e3).toFixed(2)} mV`)
      }
    }
    const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length
    console.log("| band | condition | harness AC mV | encoder AC mV | AC diff dB | harness DC V | encoder DC V | " +
      "DC diff mV | harness ctl V | encoder ctl V | run s (h / e) | harness s | encoder s |\n" +
      `| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}`)
    console.log(`seconds per measurement: harness ${mean(seconds.harness).toFixed(2)}, encoder ${mean(seconds.encoder).toFixed(2)}, ` +
      `ratio ${(mean(seconds.encoder) / mean(seconds.harness)).toFixed(2)}; CAT35_FIT_FIXTURE ${CAT35_FIT_FIXTURE}`)
    console.log(`termination check failures: ${failures.length === 0 ? "none" : failures.join("; ")}`)
    expect(failures).toEqual([])
  }, 900_000)
})
