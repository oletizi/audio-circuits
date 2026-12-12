// The simulated sweep of the held-out G4 comparison (fitting plan, Task 5, Step 4).
//   bun tools/cat22-fit/g4-sweep.ts <log.jsonl>        run or resume the sweep
//   bun tools/cat22-fit/g4-sweep.ts <log.jsonl> --curve <out.json>   write the boost curve
//
// - Network: cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode: "record",
//   bandsOff }) for bandsOff [] ("on") and [1, 2, 3, 4] ("off": decision 5's rule on every
//   band, leaving the direct path). The fitted FET is lib/sim/models/SPF321_SHUNT.spice.
// - Drive: pin 10, an ideal source (series 0 ohm, offset 0 V), as the fitted encoder fixture
//   holds pin 10 (tests/circuits/cat22-encoder-fitted-fixture.ts); a 1 kHz sine.
// - Levels: 1 mV RMS x 10^(2.5 k / 20), k = 0..27 (up to 2.371 V), then 3 V RMS: the plan's
//   1 mV to 3 V in 2.5 dB steps, with its end point.
// - Output: pin 4, read at 1e12 ohm; rails ideal at CAT22_ENCODER_RAILS.
// - Settled windows, through runLevelSweep: each level is run twice, with the measured window
//   (20 cycles) ending at `stop` and ending 20 cycles before it. It is settled when the output
//   AC RMS of the two windows differs by less than 0.2% (SETTLED_RELATIVE, the Cat. 35 rule);
//   otherwise `stop` doubles from 0.5 s up to 4 s, and then it throws "not settled". The later
//   window is the figure. 64 points per cycle.
// - Resumable: one JSONL record per (config, level), appended; a logged level is never re-run.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs"
import { CAT22_SUPPLIED } from "../../circuits/cat22/fitted-values.ts"
import { CAT22_ENCODER_RAILS, cat22Card } from "../../circuits/cat22/index.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { SETTLED_RELATIVE } from "../../circuits/cat22/fit/cat35-measure.ts"
import { resolveNetwork } from "../../lib/model/control-state.ts"
import { runLevelSweep } from "../../lib/sim/level-sweep.ts"
import type { LevelPoint } from "../../lib/sim/level-sweep.ts"
import type { SupplyModel } from "../../lib/sim/netlist.ts"

export const G4_FREQUENCY_HZ = 1000
const WINDOW_CYCLES = 20
const POINTS_PER_CYCLE = 64
const INITIAL_STOP_SECONDS = 0.5
const MAX_STOP_SECONDS = 4
const CONFIGS: Readonly<Record<"on" | "off", readonly BandNumber[]>> = { on: [], off: [1, 2, 3, 4] }

export const G4_LEVELS_RMS: readonly number[] = [
  ...Array.from({ length: 28 }, (_, k) => 1e-3 * 10 ** ((2.5 * k) / 20)),
  3,
]

export interface SweepRecord {
  readonly config: "on" | "off"
  readonly level: number // index into G4_LEVELS_RMS
  readonly inputRmsTarget: number
  readonly point: LevelPoint
  readonly stopSeconds: number
  readonly relativeChange: number
  readonly wallSeconds: number
}

const RAILS: readonly SupplyModel[] = Object.entries(CAT22_ENCODER_RAILS).map(([port, rail]) => ({ port, volts: rail.volts }))

async function window(config: "on" | "off", rms: number, stopCycles: number): Promise<LevelPoint> {
  const network = resolveNetwork(
    cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode: "record", bandsOff: CONFIGS[config] }),
    { potPositions: {}, switchPositions: {} },
  )
  const outputNode = network.ports.pin_4
  if (outputNode === undefined) throw new Error("encoder network has no port pin_4")
  const [point] = await runLevelSweep({
    network,
    environment: { sourcePort: "pin_10", seriesOhms: 0, load: { port: "pin_4", ohms: 1e12 }, supplies: RAILS, groundPort: "ground" },
    outputNode, frequencyHz: G4_FREQUENCY_HZ, levelsVoltsPeak: [rms * Math.SQRT2],
    settleCycles: stopCycles - WINDOW_CYCLES, measureCycles: WINDOW_CYCLES, pointsPerCycle: POINTS_PER_CYCLE,
  })
  if (point === undefined) throw new Error(`g4 sweep ${config} ${rms} V: runLevelSweep returned no point`)
  return point
}

async function settled(config: "on" | "off", level: number): Promise<SweepRecord> {
  const rms = G4_LEVELS_RMS[level]
  if (rms === undefined) throw new Error(`g4 sweep: no level ${level}`)
  const started = Date.now()
  let relativeChange = Infinity
  for (let stop = INITIAL_STOP_SECONDS; stop <= MAX_STOP_SECONDS; stop *= 2) {
    const cycles = Math.round(stop * G4_FREQUENCY_HZ)
    const earlier = await window(config, rms, cycles - WINDOW_CYCLES)
    const later = await window(config, rms, cycles)
    relativeChange = Math.abs(later.outputRms - earlier.outputRms) / later.outputRms
    if (relativeChange < SETTLED_RELATIVE) {
      return { config, level, inputRmsTarget: rms, point: later, stopSeconds: stop, relativeChange, wallSeconds: (Date.now() - started) / 1000 }
    }
  }
  throw new Error(`g4 sweep ${config} ${rms} V RMS: not settled at ${MAX_STOP_SECONDS} s (relative change ${relativeChange})`)
}

function isRecord(value: unknown): value is SweepRecord {
  if (typeof value !== "object" || value === null) return false
  const config = Object.getOwnPropertyDescriptor(value, "config")?.value
  const level = Object.getOwnPropertyDescriptor(value, "level")?.value
  return (config === "on" || config === "off") && typeof level === "number"
}

export function readSweep(path: string): readonly SweepRecord[] {
  if (!existsSync(path)) return []
  return readFileSync(path, "utf8").split("\n").filter((l) => l.trim() !== "").map((line, i) => {
    const parsed: unknown = JSON.parse(line)
    if (!isRecord(parsed)) throw new Error(`${path} line ${i + 1}: not a sweep record`)
    return parsed
  })
}

async function run(log: string): Promise<void> {
  const done = new Set(readSweep(log).map((r) => `${r.config}:${r.level}`))
  const order: readonly ("on" | "off")[] = ["on", "off"]
  for (const config of order) {
    for (let level = 0; level < G4_LEVELS_RMS.length; level++) {
      if (done.has(`${config}:${level}`)) continue
      const record = await settled(config, level)
      appendFileSync(log, `${JSON.stringify(record)}\n`)
      console.log(`${config} ${record.inputRmsTarget.toExponential(3)} V: out ${record.point.outputRms.toExponential(4)} V, ` +
        `stop ${record.stopSeconds} s, change ${record.relativeChange.toExponential(2)}, ${record.wallSeconds.toFixed(1)} s`)
    }
  }
  console.log("g4 sweep: done")
}

// The boost curve: inputDb = 20 log10(pin 10 RMS / 1 V), boostDb = 20 log10(on / off) at pin 4.
export function boostCurve(records: readonly SweepRecord[]): { inputDb: number; boostDb: number }[] {
  const points: { inputDb: number; boostDb: number }[] = []
  for (let level = 0; level < G4_LEVELS_RMS.length; level++) {
    const on = records.find((r) => r.config === "on" && r.level === level)
    const off = records.find((r) => r.config === "off" && r.level === level)
    if (on === undefined || off === undefined) throw new Error(`g4 sweep: level ${level} lacks the ${on === undefined ? "on" : "off"} record`)
    points.push({ inputDb: 20 * Math.log10(on.point.inputRms), boostDb: 20 * Math.log10(on.point.outputRms / off.point.outputRms) })
  }
  return points
}

if (import.meta.main) {
  const [log, flag, out] = process.argv.slice(2)
  if (log === undefined) throw new Error("usage: g4-sweep.ts <log.jsonl> [--curve <out.json>]")
  if (flag === "--curve") {
    if (out === undefined) throw new Error("--curve needs an output path")
    const records = readSweep(log)
    writeFileSync(out, `${JSON.stringify({
      what: "Simulated static boost of the fitted CAT22 card (encoder, mode record), pin 10 at 1 kHz; boost = 20 log10(pin 4 RMS bandsOff [] / bandsOff [1,2,3,4]); inputDb = 20 log10(pin 10 RMS / 1 V)",
      source: "tools/cat22-fit/g4-sweep.ts",
      records,
      points: boostCurve(records),
    }, null, 1)}\n`)
    console.log(`wrote ${out}`)
  } else {
    await run(log)
  }
}
