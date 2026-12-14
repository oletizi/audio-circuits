import { test, expect } from "bun:test"
import type { ResolvedNetwork } from "../../lib/model/control-state.ts"
import { toSpiceTransientNetlist } from "../../lib/sim/netlist.ts"
import type { TransientEnvironment } from "../../lib/sim/netlist.ts"
import { runTransient, validateTrace } from "../../lib/sim/transient.ts"
import { stimulusClause } from "../../lib/sim/transient-stimulus.ts"
import type { TransientSettings, TransientTrace } from "../../lib/sim/transient.ts"

const rc: ResolvedNetwork = {
  ports: { input: "in", output: "out", ground: "0" },
  components: [
    { id: "R1", kind: "resistor", parameters: { ohms: 10000 }, pins: {},
      units: [{ name: "MAIN", pins: { a: "in", b: "out" } }] },
    { id: "C1", kind: "capacitor", parameters: { farads: 100e-9 }, pins: {},
      units: [{ name: "MAIN", pins: { a: "out", b: "0" } }] },
  ],
}

const rcSettings: TransientSettings = {
  stepSeconds: 1e-6, stopSeconds: 10e-3, saveFromSeconds: 0, maxStepSeconds: 10e-6,
}

const rcEnvironment: TransientEnvironment = {
  source: {
    port: "input", seriesOhms: 0,
    stimulus: { kind: "step", from: 0, to: 1, atSeconds: 1e-3, riseSeconds: 1e-6 },
  },
  load: { port: "output", ohms: 1e12 },
  supplies: [],
  groundPort: "ground",
  settings: rcSettings,
}

function at(trace: TransientTrace, t: number): number {
  for (let i = 1; i < trace.time.length; i++) {
    if (trace.time[i] >= t) {
      const f = (t - trace.time[i - 1]) / (trace.time[i] - trace.time[i - 1])
      return trace.volts[i - 1] + f * (trace.volts[i] - trace.volts[i - 1])
    }
  }
  throw new Error(`time ${t} beyond trace`)
}

test("RC step response follows 1 - exp(-k) at k time constants", async () => {
  const [trace] = await runTransient({
    netlist: toSpiceTransientNetlist(rc, rcEnvironment), nodes: ["out"], settings: rcSettings,
  })
  const tau = 10000 * 100e-9
  for (const k of [1, 2, 3]) {
    const measured = at(trace, 1e-3 + k * tau)
    const expected = 1 - Math.exp(-k)
    console.log(`RC k=${k}: measured ${measured.toFixed(5)} V, expected ${expected.toFixed(5)} V`)
    expect(Math.abs(measured - expected)).toBeLessThan(0.01)
  }
})

const vs: TransientSettings = { stepSeconds: 1e-6, stopSeconds: 1e-3, saveFromSeconds: 0, maxStepSeconds: 10e-6 }
function good(): TransientTrace {
  const time: number[] = []
  for (let t = 0; t <= 1e-3 + 1e-12; t += 10e-6) time.push(t)
  return { node: "out", time, volts: time.map(() => 0.5) }
}

test("validateTrace accepts a well-formed trace", () => {
  expect(() => validateTrace(good(), vs)).not.toThrow()
})

test("validateTrace rejects empty vectors", () => {
  expect(() => validateTrace({ node: "out", time: [], volts: [] }, vs)).toThrow(/out/)
})

test("validateTrace rejects a truncated run", () => {
  const g = good()
  const n = Math.floor(g.time.length * 0.6)
  expect(() => validateTrace({ node: "out", time: g.time.slice(0, n), volts: g.volts.slice(0, n) }, vs))
    .toThrow(/out.*ended early/)
})

test("validateTrace rejects repeated and decreasing timestamps", () => {
  const g = good()
  const rep = [...g.time]; rep[5] = rep[4]
  expect(() => validateTrace({ ...g, time: rep }, vs)).toThrow(/out.*strictly increasing/)
  const dec = [...g.time]; dec[5] = dec[4] - 1e-6
  expect(() => validateTrace({ ...g, time: dec }, vs)).toThrow(/out.*strictly increasing/)
})

test("validateTrace rejects a NaN voltage", () => {
  const g = good()
  const volts = [...g.volts]; volts[3] = Number.NaN
  expect(() => validateTrace({ ...g, volts }, vs)).toThrow(/out.*non-finite/)
})

test("validateTrace rejects a gap of twice maxStepSeconds", () => {
  const g = good()
  const time = g.time.map((t, i) => (i >= 50 ? t + vs.maxStepSeconds : t))
  expect(() => validateTrace({ ...g, time }, vs)).toThrow(/out.*maxStepSeconds/)
})

test("validateTrace rejects mismatched lengths", () => {
  const g = good()
  expect(() => validateTrace({ ...g, volts: g.volts.slice(1) }, vs)).toThrow(/out.*volts/)
})

test("validateTrace rejects a late first sample", () => {
  const g = good()
  expect(() => validateTrace({ ...g, time: g.time.map(t => t + 5e-6) }, { ...vs, stopSeconds: 1e-3 }))
    .toThrow(/out.*first sample/)
})

const rectifier: ResolvedNetwork = {
  ports: { input: "in", output: "out", ground: "0" },
  components: [
    { id: "D1", kind: "diode", parameters: {}, pins: {},
      units: [{ name: "MAIN", pins: { anode: "in", cathode: "out" }, spiceModel: "1N914" }] },
  ],
}

test("half-wave rectifier: peak is one diode drop below 5 V, no negative excursion", async () => {
  const settings: TransientSettings = { stepSeconds: 1e-6, stopSeconds: 5e-3, saveFromSeconds: 0, maxStepSeconds: 10e-6 }
  const env: TransientEnvironment = {
    source: { port: "input", seriesOhms: 0, stimulus: { kind: "sine", amplitude: 5, frequencyHz: 1000, offset: 0 } },
    load: { port: "output", ohms: 10000 }, supplies: [], groundPort: "ground", settings,
  }
  const [trace] = await runTransient({ netlist: toSpiceTransientNetlist(rectifier, env), nodes: ["out"], settings })
  const peak = Math.max(...trace.volts)
  const min = Math.min(...trace.volts)
  console.log(`rectifier: peak ${peak.toFixed(4)} V, min ${min.toExponential(3)} V`)
  expect(peak).toBeGreaterThan(5 - 0.8)
  expect(peak).toBeLessThan(5 - 0.4)
  expect(min).toBeGreaterThanOrEqual(-0.01)
})

test("burst is zero before start and after stop, and sine-shaped between", async () => {
  const settings: TransientSettings = { stepSeconds: 1e-6, stopSeconds: 5e-3, saveFromSeconds: 0, maxStepSeconds: 5e-6 }
  const env: TransientEnvironment = {
    source: { port: "input", seriesOhms: 0,
      stimulus: { kind: "burst", amplitude: 2, frequencyHz: 1000, startSeconds: 1e-3, stopSeconds: 3e-3 } },
    load: { port: "output", ohms: 1e12 }, supplies: [], groundPort: "ground", settings,
  }
  const resistor: ResolvedNetwork = {
    ports: { input: "in", output: "in", ground: "0" }, components: [],
  }
  const [trace] = await runTransient({ netlist: toSpiceTransientNetlist(resistor, env), nodes: ["in"], settings })
  expect(Math.abs(at(trace, 0.5e-3))).toBeLessThan(1e-6)
  expect(Math.abs(at(trace, 4e-3))).toBeLessThan(1e-6)
  expect(Math.abs(at(trace, 3.5e-3))).toBeLessThan(1e-6)
  for (const t of [1.1e-3, 1.25e-3, 1.7e-3, 2.4e-3, 2.75e-3]) {
    const expected = 2 * Math.sin(2 * Math.PI * 1000 * (t - 1e-3))
    expect(Math.abs(at(trace, t) - expected)).toBeLessThan(0.01)
  }
})

test("transient settings are never defaulted: each bad field is named", () => {
  const build = (s: Partial<TransientSettings>) =>
    () => toSpiceTransientNetlist(rc, { ...rcEnvironment, settings: { ...rcSettings, ...s } })
  expect(build({ stepSeconds: 0 })).toThrow(/stepSeconds/)
  expect(build({ stopSeconds: Number.NaN })).toThrow(/stopSeconds/)
  expect(build({ maxStepSeconds: -1 })).toThrow(/maxStepSeconds/)
  expect(build({ maxStepSeconds: Number.POSITIVE_INFINITY })).toThrow(/maxStepSeconds/)
  expect(build({ saveFromSeconds: 10e-3 })).toThrow(/saveFromSeconds/)
})

test("a node absent from the output throws, naming it", async () => {
  await expect(runTransient({
    netlist: toSpiceTransientNetlist(rc, rcEnvironment), nodes: ["nowhere"], settings: rcSettings,
  })).rejects.toThrow(/nowhere/)
})

function pwlTimes(clause: string): number[] {
  const body = clause.slice(clause.indexOf("(") + 1, clause.lastIndexOf(")")).trim().split(/\s+/).map(Number)
  const times: number[] = []
  for (let i = 0; i < body.length; i += 2) times.push(body[i])
  return times
}

test("burst PWL times are strictly increasing for every round-millisecond start and length", () => {
  for (let startMs = 0; startMs <= 10; startMs++) {
    for (let lengthMs = 1; lengthMs <= 10; lengthMs++) {
      const clause = stimulusClause({
        kind: "burst", amplitude: 1, frequencyHz: 1000,
        startSeconds: startMs * 1e-3, stopSeconds: (startMs + lengthMs) * 1e-3,
      })
      const times = pwlTimes(clause)
      for (let i = 1; i < times.length; i++) {
        if (!(times[i] > times[i - 1])) {
          throw new Error(`start ${startMs} ms length ${lengthMs} ms: time ${times[i - 1]} then ${times[i]}`)
        }
      }
    }
  }
})

test("a 1 kHz burst from 30 to 40 ms runs to completion", async () => {
  const settings: TransientSettings = { stepSeconds: 1e-6, stopSeconds: 50e-3, saveFromSeconds: 0, maxStepSeconds: 20e-6 }
  const env: TransientEnvironment = {
    source: { port: "input", seriesOhms: 0,
      stimulus: { kind: "burst", amplitude: 1, frequencyHz: 1000, startSeconds: 30e-3, stopSeconds: 40e-3 } },
    load: { port: "output", ohms: 1e12 }, supplies: [], groundPort: "ground", settings,
  }
  const wire: ResolvedNetwork = { ports: { input: "in", output: "in", ground: "0" }, components: [] }
  const [trace] = await runTransient({ netlist: toSpiceTransientNetlist(wire, env), nodes: ["in"], settings })
  expect(Math.abs(at(trace, 35.25e-3) - 1)).toBeLessThan(0.01)
})

test("validateTrace rejects bad settings instead of comparing against NaN", () => {
  const trace = good()
  expect(() => validateTrace(trace, { ...vs, maxStepSeconds: Number.NaN })).toThrow(/maxStepSeconds/)
  expect(() => validateTrace(trace, { ...vs, stopSeconds: Number.NaN })).toThrow(/stopSeconds/)
  expect(() => validateTrace(trace, { ...vs, maxStepSeconds: 0 })).toThrow(/maxStepSeconds/)
  expect(() => validateTrace(trace, { ...vs, saveFromSeconds: Number.NaN })).toThrow(/saveFromSeconds/)
  expect(() => validateTrace(trace, { ...vs, saveFromSeconds: 2e-3 })).toThrow(/saveFromSeconds/)
})
