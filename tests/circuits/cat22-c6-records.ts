// Test helpers: hand-built C6 records and crossings (test code only).
import { C6_STEP_AT_SECONDS, C6_STOP_SECONDS } from "../../tools/cat22-reference/timing.ts"
import type { C6Record, C6Step, Crossing, Measure, StoredEnvelope } from "../../tools/cat22-reference/timing.ts"

export function crossing(status: Crossing["status"], seconds: number | null): Crossing {
  return { status, seconds }
}

export function measureOf(t90: Crossing, resolutionLimited = false): Measure {
  return { t10: crossing("resolved", 0.001), t90, resolutionLimited }
}

// A stored envelope of the right shape at frequencyHz: 40 cycles before the step, every
// cycle after it to the stop.
export function storedEnvelope(frequencyHz: number, cycles?: number): StoredEnvelope {
  const period = 1 / frequencyHz
  const atCycles = Math.round(C6_STEP_AT_SECONDS * frequencyHz)
  const count = cycles ?? 40 + Math.round(C6_STOP_SECONDS * frequencyHz) - atCycles
  return {
    firstSeconds: (atCycles - 40 + 0.5) * period, periodSeconds: period,
    rms: Array.from({ length: count }, (_, k) => (k < 40 ? 0.01 : 0.03)),
  }
}

export function fakeRecord(t90: Crossing, over: Partial<C6Record> = {}): C6Record {
  return {
    sequence: "up10", step: "away", fromDbv: -50, toDbv: -40,
    raw: measureOf(t90), afterDrive: measureOf(t90), peakProgress: 1,
    preSettled: true, preRelativeChange: 0, settled: true, relativeChange: 0,
    finalRms: 0.03, envelope: storedEnvelope(1000), wallSeconds: 0, ...over,
  }
}

export function recordFor(step: C6Step, frequencyHz = 1000): C6Record {
  return fakeRecord(crossing("resolved", 0.02), {
    sequence: step.sequence, step: step.step, fromDbv: step.fromDbv, toDbv: step.toDbv, envelope: storedEnvelope(frequencyHz),
  })
}
