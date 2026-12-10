import { test, expect } from "bun:test"
import type { ResolvedNetwork } from "../../lib/model/control-state.ts"
import { measureWindow, runLevelSweep } from "../../lib/sim/level-sweep.ts"
import type { LevelSweepRequest } from "../../lib/sim/level-sweep.ts"

const F = 1000
const w = (t: number): number => 0.3 + Math.sin(2 * Math.PI * F * t)

function clustered(): number[] {
  // 2 ms, 2 cycles; peaks at 0.25, 0.75, 1.25, 1.75 ms. Dense (10x) in 5% bands around each.
  const t: number[] = []
  let x = 0
  const sparse = 20e-6
  const dense = sparse / 10
  const peaks = [0.25e-3, 0.75e-3, 1.25e-3, 1.75e-3]
  const band = 0.05 * 2e-3
  while (x <= 2e-3 + 1e-12) {
    t.push(x)
    x += peaks.some(p => Math.abs(x - p) <= band) ? dense : sparse
  }
  return t
}

test("measureWindow is insensitive to sampling density", () => {
  const start = 0.00013
  const stop = start + 1e-3 // whole cycle; both ends fall between the clustered samples (20 us sparse grid), on the uniform grid's samples
  const mean0 = 0.3
  const dense = clustered()
  const a = measureWindow(dense, dense.map(w), start, stop, 400)
  const uni: number[] = []
  for (let x = 0; x <= 2e-3 + 1e-12; x += 5e-6) uni.push(x)
  const b = measureWindow(uni, uni.map(w), start, stop, 400)
  console.log(`window clustered mean ${a.mean} rms ${a.acRms}; uniform mean ${b.mean} rms ${b.acRms}`)
  expect(Math.abs(a.mean - mean0)).toBeLessThan(1e-4)
  expect(Math.abs(a.acRms / Math.SQRT1_2 - 1)).toBeLessThan(0.001)
  expect(Math.abs(b.mean - mean0)).toBeLessThan(1e-4)
  expect(Math.abs(b.acRms / Math.SQRT1_2 - 1)).toBeLessThan(0.0005)
})

function divider(): ResolvedNetwork {
  return {
    ports: { input: "in", output: "out", ground: "0" },
    components: [
      { id: "R1", kind: "resistor", parameters: { ohms: 10000 }, pins: {}, units: [{ name: "MAIN", pins: { a: "in", b: "out" } }] },
      { id: "R2", kind: "resistor", parameters: { ohms: 10000 }, pins: {}, units: [{ name: "MAIN", pins: { a: "out", b: "0" } }] },
    ],
  }
}

function limiter(): ResolvedNetwork {
  return {
    ports: { input: "in", output: "out", ground: "0" },
    components: [
      { id: "R1", kind: "resistor", parameters: { ohms: 1000 }, pins: {}, units: [{ name: "MAIN", pins: { a: "in", b: "out" } }] },
      { id: "D1", kind: "diode", parameters: {}, pins: {}, units: [{ name: "MAIN", pins: { anode: "out", cathode: "0" }, spiceModel: "1N914" }] },
      { id: "D2", kind: "diode", parameters: {}, pins: {}, units: [{ name: "MAIN", pins: { anode: "0", cathode: "out" }, spiceModel: "1N914" }] },
    ],
  }
}

function detector(): ResolvedNetwork {
  return {
    ports: { input: "in", output: "out", ground: "0" },
    components: [
      { id: "R1", kind: "resistor", parameters: { ohms: 10000 }, pins: {}, units: [{ name: "MAIN", pins: { a: "in", b: "d" } }] },
      { id: "D1", kind: "diode", parameters: {}, pins: {}, units: [{ name: "MAIN", pins: { anode: "d", cathode: "out" }, spiceModel: "1N914" }] },
      { id: "C1", kind: "capacitor", parameters: { farads: 1e-6 }, pins: {}, units: [{ name: "MAIN", pins: { a: "out", b: "0" } }] },
      { id: "R2", kind: "resistor", parameters: { ohms: 100000 }, pins: {}, units: [{ name: "MAIN", pins: { a: "out", b: "0" } }] },
    ],
  }
}

function request(network: ResolvedNetwork, over: Partial<LevelSweepRequest>, seriesOhms = 0): LevelSweepRequest {
  return {
    network,
    environment: { sourcePort: "input", seriesOhms, load: { port: "output", ohms: 1e12 }, supplies: [], groundPort: "ground" },
    outputNode: "out", frequencyHz: F, levelsVoltsPeak: [0.01], settleCycles: 2, measureCycles: 2, pointsPerCycle: 200,
    ...over,
  }
}

test("linear divider gain is level independent at -6.0206 dB", async () => {
  const pts = await runLevelSweep(request(divider(), { levelsVoltsPeak: [0.01, 0.1, 1, 5] }))
  for (const p of pts) {
    console.log(`divider ${p.generatorPeak} V: ${p.gainDb.toFixed(5)} dB`)
    expect(Math.abs(p.gainDb + 6.0206)).toBeLessThan(0.01)
  }
})

test("diode limiter: unity small-signal, clamps near a diode drop, gain falls with level", async () => {
  const levels = [0.01, 0.1, 0.5, 1, 2, 5]
  const pts = await runLevelSweep(request(limiter(), { levelsVoltsPeak: levels, settleCycles: 1, measureCycles: 1, pointsPerCycle: 400 }, 0))
  for (const p of pts) console.log(`limiter ${p.generatorPeak} V: ${p.gainDb.toFixed(4)} dB, peak ${p.outputPeak.toFixed(4)} V`)
  expect(Math.abs(pts[0].gainDb)).toBeLessThan(0.1)
  expect(pts[5].outputPeak).toBeGreaterThan(0.4)
  expect(pts[5].outputPeak).toBeLessThan(0.8)
  for (let i = 1; i < pts.length; i++) expect(pts[i].gainDb).toBeLessThan(pts[i - 1].gainDb)
})

test("gain is referred to the port after the series resistance", async () => {
  const pts = await runLevelSweep(request(divider(), { levelsVoltsPeak: [1] }, 10000))
  const p = pts[0]
  const expected = (2 / 3) * (p.generatorPeak / Math.SQRT2)
  console.log(`port-referred: ${p.gainDb.toFixed(5)} dB, inputRms ${p.inputRms.toFixed(5)} vs ${expected.toFixed(5)}`)
  expect(Math.abs(p.gainDb + 6.0206)).toBeLessThan(0.01)
  expect(Math.abs(p.inputRms / expected - 1)).toBeLessThan(0.005)
})

test("settleCycles is honoured: a peak detector has not charged at cycle 0", async () => {
  const run = (settleCycles: number) =>
    runLevelSweep(request(detector(), { levelsVoltsPeak: [5], settleCycles, measureCycles: 1, pointsPerCycle: 200 }, 0))
  const [cold] = await run(0)
  const [warm] = await run(50)
  console.log(`detector mean: settle 0 = ${cold.outputMean.toFixed(4)} V, settle 50 = ${warm.outputMean.toFixed(4)} V`)
  expect(cold.outputMean).toBeLessThan(0.9 * warm.outputMean)
})

test("invalid counts and empty levels throw naming the field", async () => {
  const d = divider()
  await expect(runLevelSweep(request(d, { settleCycles: -1 }))).rejects.toThrow(/settleCycles/)
  await expect(runLevelSweep(request(d, { settleCycles: 1.5 }))).rejects.toThrow(/settleCycles/)
  await expect(runLevelSweep(request(d, { measureCycles: 0 }))).rejects.toThrow(/measureCycles/)
  await expect(runLevelSweep(request(d, { measureCycles: 1.5 }))).rejects.toThrow(/measureCycles/)
  await expect(runLevelSweep(request(d, { pointsPerCycle: 0 }))).rejects.toThrow(/pointsPerCycle/)
  await expect(runLevelSweep(request(d, { pointsPerCycle: 2.5 }))).rejects.toThrow(/pointsPerCycle/)
  await expect(runLevelSweep(request(d, { levelsVoltsPeak: [] }))).rejects.toThrow(/levelsVoltsPeak/)
})
