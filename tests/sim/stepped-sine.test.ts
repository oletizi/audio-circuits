import { expect, test } from "bun:test"
import type { ResolvedNetwork } from "../../lib/model/control-state.ts"
import { toSpiceTransientNetlist } from "../../lib/sim/netlist.ts"
import type { TransientEnvironment } from "../../lib/sim/netlist.ts"
import { runTransient } from "../../lib/sim/transient.ts"
import type { TransientSettings, TransientStimulus, TransientTrace } from "../../lib/sim/transient.ts"
import { stimulusClause } from "../../lib/sim/transient-stimulus.ts"

const stepped = (over: Partial<Extract<TransientStimulus, { kind: "steppedSine" }>> = {}): TransientStimulus => ({
  kind: "steppedSine", amplitudeBefore: 1, amplitudeAfter: 0.1, frequencyHz: 1000, atSeconds: 0.01, ...over,
})

test("the stepped-sine clause is a behavioural source naming the step time and both amplitudes", () => {
  const clause = stimulusClause(stepped())
  expect(clause).toContain("time <")
  expect(clause).toContain(Number(1).toExponential(12))
  expect(clause).toContain(Number(0.1).toExponential(12))
  expect(clause.startsWith("dc 0 ")).toBe(false)
  expect(clause).toContain("sin(")
})

test("a bad stepped-sine field throws naming it", () => {
  expect(() => stimulusClause(stepped({ frequencyHz: 0 }))).toThrow(/frequencyHz/)
  expect(() => stimulusClause(stepped({ amplitudeBefore: 0 }))).toThrow(/amplitudeBefore/)
  expect(() => stimulusClause(stepped({ amplitudeAfter: -1 }))).toThrow(/amplitudeAfter/)
  expect(() => stimulusClause(stepped({ atSeconds: Number.NaN }))).toThrow(/atSeconds/)
})

const divider: ResolvedNetwork = {
  ports: { input: "in", output: "out", ground: "0" },
  components: [
    { id: "R1", kind: "resistor", parameters: { ohms: 1000 }, pins: {}, units: [{ name: "MAIN", pins: { a: "in", b: "out" } }] },
    { id: "R2", kind: "resistor", parameters: { ohms: 1000 }, pins: {}, units: [{ name: "MAIN", pins: { a: "out", b: "0" } }] },
  ],
}

// Time-weighted (trapezoid) AC RMS over [from, to): the trace's time steps are not uniform.
function acRms(trace: TransientTrace, from: number, to: number): number {
  const idx = trace.time.map((t, i) => i).filter((i) => trace.time[i] >= from && trace.time[i] <= to)
  const integral = (f: (v: number) => number): number => {
    let sum = 0
    for (let k = 1; k < idx.length; k++) {
      const [i, j] = [idx[k - 1], idx[k]]
      sum += 0.5 * (f(trace.volts[i]) + f(trace.volts[j])) * (trace.time[j] - trace.time[i])
    }
    return sum
  }
  const span = trace.time[idx[idx.length - 1]] - trace.time[idx[0]]
  const mean = integral((v) => v) / span
  return Math.sqrt(integral((v) => (v - mean) ** 2) / span)
}

test("a 1 kohm divider under steppedSine(1, 0.1, 1 kHz, at 10 ms) gives the AC RMS of each part", async () => {
  const settings: TransientSettings = { stepSeconds: 1e-6, stopSeconds: 0.02, saveFromSeconds: 0, maxStepSeconds: 5e-6 }
  const env: TransientEnvironment = {
    source: { port: "input", seriesOhms: 0, stimulus: stepped() },
    load: { port: "output", ohms: 1e12 }, supplies: [], groundPort: "ground", settings,
  }
  const [trace] = await runTransient({ netlist: toSpiceTransientNetlist(divider, env), nodes: ["out"], settings })
  // Output is half the source: 0.5 V and 0.05 V peak, so 0.3536 V and 0.03536 V RMS.
  expect(Math.abs(acRms(trace, 0, 0.01) / 0.35355339 - 1)).toBeLessThan(0.001)
  expect(Math.abs(acRms(trace, 0.01, 0.02) / 0.035355339 - 1)).toBeLessThan(0.001)
})
