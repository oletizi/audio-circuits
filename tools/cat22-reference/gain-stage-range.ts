// The control-voltage range of the gain-stage sweep, and the limiter knee (plan
// docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md, Task 4; operator decisions 2
// and 3; Review Focus 3 as amended by controller ruling P5).
//
// The range runs from the band's baseline control-line voltage in CONTROL_STEP_VOLTS steps and
// stops at the first of (decision 2):
// - (a) small-signal attenuation at RANGE_FREQUENCY_HZ reaching TARGET_ATTENUATION_DB (kept);
// - (b) either shunt FET's DC Vgs reaching 0 V (that point is not kept);
// - (c) the control voltage exceeding RAIL_LIMIT_VOLTS (that point is not run).
// Attenuation at a point is the gain at the baseline control voltage minus the gain there.
//
// Ruling P5 replaces the brief's direction check: at baseline both FETs are pinched off, so the
// first step changes attenuation by essentially nothing. Instead the finder throws if the first
// step does not raise both FETs' Vgs (toward 0 V), and if the finished range holds no point
// with at least MIN_RANGE_ATTENUATION_DB of attenuation.
import { existsSync, readFileSync } from "node:fs"
import { sampleAt, sweepDeck, abs, div } from "../../circuits/cat22/reference/ac.ts"
import { COMPRESSOR_BAND1, COMPRESSOR_BAND2, COMPRESSOR_BAND3, COMPRESSOR_BAND4 } from "../../circuits/cat22/sheet/compressors.ts"
import type { SheetBlock, SheetPart } from "../../circuits/cat22/sheet/types.ts"
import { parseValue } from "../../lib/model/units.ts"
import { deviceModel } from "../../lib/sim/models/index.ts"
import { spiceNodeName } from "../../lib/sim/netlist.ts"
import { runOperatingPoint } from "../../lib/sim/operating-point.ts"
import {
  bandNodes, forcedAcDeck, forcedOperatingPointDeck, gainStageBaseline, solveHold,
} from "./gain-stage-deck.ts"
import type { Baseline, GainStageBand } from "./gain-stage-deck.ts"
import { isObject } from "./job-log.ts"

export const CONTROL_STEP_VOLTS = 0.05
export const TARGET_ATTENUATION_DB = 30
export const RAIL_LIMIT_VOLTS = 18
export const RANGE_FREQUENCY_HZ = 1000 // decision 2 (a): small-signal attenuation at 1 kHz
// Ruling P5 (b): a finished range must reach at least this much attenuation somewhere.
export const MIN_RANGE_ATTENUATION_DB = 1

export type RangeStop = "target-attenuation" | "gate-forward-bias" | "rail"

export interface RangePoint {
  controlVolts: number
  smallSignalGainDb: number
  attenuationDb: number
  vgs: readonly [number, number] // Qn01, Qn02
}

export interface BandRange {
  band: GainStageBand
  baseline: Baseline
  points: readonly RangePoint[]
  stop: RangeStop
  maxAttenuationDb: number
  launchCommit: string
}

export interface Measured {
  gainDb: number
  vgs: readonly [number, number]
}

export type RangeMeasure = (controlVolts: number) => Promise<Measured>

function checkMeasured(m: Measured, controlVolts: number): void {
  if (!Number.isFinite(m.gainDb) || !m.vgs.every(Number.isFinite)) {
    throw new Error(`findRange: measure at ${controlVolts} V returned a non-finite value: ` +
      `gain ${m.gainDb} dB, Vgs ${m.vgs.join(", ")}`)
  }
}

// The range of `band` under `measure` (ruling P2: the caller adds launchCommit). The step
// voltages are baseline + k * CONTROL_STEP_VOLTS, computed from k so no rounding accumulates.
export async function findRange(band: GainStageBand, measure: RangeMeasure): Promise<Omit<BandRange, "launchCommit">> {
  const baseline = await gainStageBaseline(band)
  const c0 = baseline.controlVolts
  const first = await measure(c0)
  checkMeasured(first, c0)
  const refGainDb = first.gainDb
  const points: RangePoint[] = [{ controlVolts: c0, smallSignalGainDb: refGainDb, attenuationDb: 0, vgs: first.vgs }]
  let stop: RangeStop | undefined
  for (let k = 1; stop === undefined; k++) {
    const controlVolts = c0 + k * CONTROL_STEP_VOLTS
    if (controlVolts > RAIL_LIMIT_VOLTS) {
      stop = "rail"
      break
    }
    const m = await measure(controlVolts)
    checkMeasured(m, controlVolts)
    if (k === 1 && !(m.vgs[0] > first.vgs[0] && m.vgs[1] > first.vgs[1])) {
      throw new Error(`band ${band}: the first step (${c0} -> ${controlVolts} V) did not raise both FETs' Vgs ` +
        `toward 0 V (Vgs ${first.vgs.join(", ")} -> ${m.vgs.join(", ")}); the control step is in the wrong direction`)
    }
    if (m.vgs[0] >= 0 || m.vgs[1] >= 0) {
      stop = "gate-forward-bias"
      break
    }
    const point: RangePoint = { controlVolts, smallSignalGainDb: m.gainDb, attenuationDb: refGainDb - m.gainDb, vgs: m.vgs }
    points.push(point)
    if (point.attenuationDb >= TARGET_ATTENUATION_DB) stop = "target-attenuation"
  }
  const maxAttenuationDb = Math.max(...points.map((p) => p.attenuationDb))
  if (!(maxAttenuationDb >= MIN_RANGE_ATTENUATION_DB)) {
    throw new Error(`band ${band}: the range stopped (${stop}) after ${points.length} points with at most ` +
      `${maxAttenuationDb} dB of attenuation, under ${MIN_RANGE_ATTENUATION_DB} dB; the control line does not reach the gain stage`)
  }
  return { band, baseline, points, stop, maxAttenuationDb }
}

function opAt(op: Readonly<Record<string, number>>, net: string, what: string): number {
  const v = op[spiceNodeName(net)]
  if (v === undefined || !Number.isFinite(v)) throw new Error(`${what}: no finite .op voltage for ${net}`)
  return v
}

// The real measure: Vgs of Qn01 and Qn02 from the forced .op deck, and the small-signal gain
// |V(output) / V(stimulus)| in dB from the forced AC deck at RANGE_FREQUENCY_HZ.
export function smallSignalMeasure(band: GainStageBand, baseline: Baseline): RangeMeasure {
  const nodes = bandNodes(band)
  return async (controlVolts) => {
    const held = await solveHold(band, baseline, controlVolts)
    const what = `band ${band} at ${controlVolts} V`
    const op = await runOperatingPoint({
      netlist: forcedOperatingPointDeck(band, baseline, held),
      nodes: [...nodes.fetGates, nodes.fetSource].map(spiceNodeName),
    })
    const source = opAt(op, nodes.fetSource, what)
    const vgs: readonly [number, number] = [opAt(op, nodes.fetGates[0], what) - source, opAt(op, nodes.fetGates[1], what) - source]
    const samples = await sweepDeck(await forcedAcDeck(band, baseline, controlVolts, RANGE_FREQUENCY_HZ), [nodes.output, nodes.stimulus])
    const s = sampleAt(samples, RANGE_FREQUENCY_HZ)
    return { gainDb: 20 * Math.log10(abs(div(s.at(nodes.output), s.at(nodes.stimulus)))), vgs }
  }
}

// --- The limiter knee (decision 3) ---

const BOLTZMANN_J_PER_K = 1.380649e-23 // exact, SI 2019
const ELEMENTARY_CHARGE_C = 1.602176634e-19 // exact, SI 2019
const KELVIN_AT_0_C = 273.15
// ngspice's own default nominal temperature (TNOM) and circuit temperature, 27 degC. It applies
// only when the model file sets no TNOM; it is the simulator's value, which the forced decks
// (which set no .temp or .options temp) also run at, not a default chosen here.
const NGSPICE_DEFAULT_CELSIUS = 27
const LIMITER_DIODE_MODEL = "1N914"
const PLAIN_NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/
const SHEETS: readonly SheetBlock[] = [COMPRESSOR_BAND1, COMPRESSOR_BAND2, COMPRESSOR_BAND3, COMPRESSOR_BAND4]

export interface DiodeModel { readonly is: number; readonly n: number; readonly celsius: number }

// IS, N and TNOM (if present) from the registered model file's `.model 1N914 D(...)` line.
export function limiterDiodeModel(): DiodeModel {
  const text = deviceModel(LIMITER_DIODE_MODEL).spice
  const lines = text.split("\n").filter((l) => new RegExp(`^\\s*\\.model\\s+${LIMITER_DIODE_MODEL}\\s+D\\s*\\(`, "i").test(l))
  const [line] = lines
  if (lines.length !== 1 || line === undefined) throw new Error(`${LIMITER_DIODE_MODEL}: expected one .model line, found ${lines.length}`)
  const params = new Map<string, string>()
  for (const m of line.slice(line.indexOf("(") + 1, line.lastIndexOf(")")).matchAll(/(\w+)\s*=\s*([^\s)]+)/g)) {
    const [, key, value] = m
    if (key === undefined || value === undefined) continue
    params.set(key.toUpperCase(), value)
  }
  // Only plain numbers are read: SPICE suffixes (M = milli, MEG = mega) differ from parseValue's.
  const plain = (k: string): number | undefined => {
    const text = params.get(k)
    if (text === undefined) return undefined
    if (!PLAIN_NUMBER.test(text)) throw new Error(`${LIMITER_DIODE_MODEL}: ${k}=${text} is not a plain number`)
    return Number(text)
  }
  const required = (k: string): number => {
    const v = plain(k)
    if (v === undefined || !(v > 0)) throw new Error(`${LIMITER_DIODE_MODEL}: no positive ${k} in ${line}`)
    return v
  }
  const tnom = plain("TNOM")
  return { is: required("IS"), n: required("N"), celsius: tnom === undefined ? NGSPICE_DEFAULT_CELSIUS : tnom }
}

function sheetPart(block: SheetBlock, designator: string): SheetPart {
  const p = block.parts.find((x) => x.designator === designator)
  if (p === undefined) throw new Error(`${block.block}: no part ${designator} on the sheet`)
  return p
}

// Rn19, read from every band's sheet; throws if the bands differ or a limiter diode is not a 1N914.
export function limiterReturnOhms(): number {
  const values = SHEETS.map((block, i) => {
    const n = i + 1
    for (const d of [`D${n}00`, `D${n}01`]) {
      const type = sheetPart(block, d).type
      if (type !== LIMITER_DIODE_MODEL) throw new Error(`${block.block}: ${d} is ${type}, not ${LIMITER_DIODE_MODEL}`)
    }
    const r = sheetPart(block, `R${n}19`)
    if (!("printed" in r.value)) throw new Error(`${block.block}: R${n}19 has no printed value`)
    return parseValue(r.value.printed)
  })
  const [first] = values
  if (first === undefined || values.some((v) => v !== first)) throw new Error(`Rn19 differs between bands: ${values.join(", ")}`)
  return first
}

// The voltage across the limiter diodes at which the forward diode's incremental conductance,
// g_d = I_d'(V) with I_d = Is (e^(V/(N Vt)) - 1), equals 1/Rn19; Vt = kT/q at the model's
// temperature. Solved by bisection on g_d(V) - 1/Rn19, which rises monotonically in V.
// The pair is anti-parallel, so the reverse diode also conducts; its conductance at this
// voltage is Is/(N Vt) e^(-V/(N Vt)), smaller than the forward diode's by e^(-2V/(N Vt)) (about
// 2e-5 for the 1N914 here), and is neglected.
export function limiterKneeVolts(): number {
  const { is, n, celsius } = limiterDiodeModel()
  const nvt = (n * BOLTZMANN_J_PER_K * (celsius + KELVIN_AT_0_C)) / ELEMENTARY_CHARGE_C
  const target = 1 / limiterReturnOhms()
  const g = (v: number): number => (is / nvt) * Math.exp(v / nvt)
  let lo = 0
  let hi = 2
  if (!(g(lo) < target && g(hi) > target)) throw new Error(`limiterKneeVolts: the knee is not within ${lo}-${hi} V`)
  for (let i = 0; i < 200 && hi - lo > 1e-15; i++) {
    const mid = (lo + hi) / 2
    if (g(mid) < target) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

// --- The range files (find-gain-stage-range.ts writes them) ---

const STOPS: readonly RangeStop[] = ["target-attenuation", "gate-forward-bias", "rail"]

export function rangeFilePath(dir: string, band: GainStageBand): string {
  return `${dir}/range-band${band}.json`
}

function finite(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${what} is not a finite number`)
  return value
}

function numberPair(value: unknown, what: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${what} is not a pair of numbers`)
  return [finite(value[0], `${what}[0]`), finite(value[1], `${what}[1]`)]
}

// Band `band`'s range from its JSON text (read from `file`, named in errors). Throws on a field
// that is missing or malformed, or a range of another band.
export function parseBandRange(file: string, text: string, band: GainStageBand): BandRange {
  const raw: unknown = JSON.parse(text)
  if (!isObject(raw) || raw.band !== band || !isObject(raw.baseline) || !Array.isArray(raw.points)
    || typeof raw.launchCommit !== "string") {
    throw new Error(`${file}: not the range of band ${band}`)
  }
  const stop = STOPS.find((s) => s === raw.stop)
  if (stop === undefined) throw new Error(`${file}: unknown stop ${String(raw.stop)}`)
  const b = raw.baseline
  const baseline: Baseline = {
    band, controlVolts: finite(b.controlVolts, `${file} baseline.controlVolts`),
    stimulusDcVolts: finite(b.stimulusDcVolts, `${file} baseline.stimulusDcVolts`), vgs: numberPair(b.vgs, `${file} baseline.vgs`),
  }
  const points: RangePoint[] = raw.points.map((p: unknown, i: number) => {
    const at = `${file} points[${i}]`
    if (!isObject(p)) throw new Error(`${at} is not an object`)
    return {
      controlVolts: finite(p.controlVolts, `${at}.controlVolts`), smallSignalGainDb: finite(p.smallSignalGainDb, `${at}.smallSignalGainDb`),
      attenuationDb: finite(p.attenuationDb, `${at}.attenuationDb`), vgs: numberPair(p.vgs, `${at}.vgs`),
    }
  })
  const maxAttenuationDb = finite(raw.maxAttenuationDb, `${file} maxAttenuationDb`)
  return { band, baseline, points, stop, maxAttenuationDb, launchCommit: raw.launchCommit }
}

// Band `band`'s range file in `dir`; a missing file throws, naming it and the command that writes it.
export function readBandRange(dir: string, band: GainStageBand): BandRange {
  const file = rangeFilePath(dir, band)
  if (!existsSync(file)) throw new Error(`no range file ${file}; run find-gain-stage-range.ts --band ${band}`)
  return parseBandRange(file, readFileSync(file, "utf8"), band)
}
