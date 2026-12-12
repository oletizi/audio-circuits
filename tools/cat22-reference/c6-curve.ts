// The C6 detector-timing reference curve, built from the finished C6 job logs: one series per
// (variant, frequency) at the nominal perturbation, one row per step. Each time is written
// only where it is valid (timing.ts, "Timing validity"); an invalid time is null, and its
// crossing status and the record's flags sit beside it, so no reader mistakes an invalid time
// for a measurement. Simulated; validation class Reconstruction agreement.
import { existsSync } from "node:fs"
import * as path from "node:path"
import type { Cell, Fixture, FixtureSeries, Tolerance, VariantId } from "../../circuits/cat22/reference/format.ts"
import { NOMINAL, VARIANTS } from "../../circuits/cat22/reference/network.ts"
import { manifestDifference, readLog } from "./job-log.ts"
import type { JobManifest } from "./job-log.ts"
import { logPath, planJobs } from "./jobs.ts"
import type { Job } from "./jobs.ts"
import { c6RecordKey, c6RecordSchema, c6Steps, validTime } from "./timing.ts"
import type { C6Record, MeasureName, Threshold, TimedRecord, TimeValidity } from "./timing.ts"
import type { ProvenanceFactory } from "./transient-curves.ts"

// The plan's existing 3-cycle resolution rule (Task 6: a resolved t90 - t10 under 3 cycles is
// resolution-limited), applied here also where the span cannot be checked.
export const RESOLUTION_CYCLES = 3

export const PARTNER_UNRESOLVED_REASON =
  "resolution-limited: partner crossing not resolved and time under 3 cycles after the step"

const PARTNER: Readonly<Record<Threshold, Threshold>> = { t10: "t90", t90: "t10" }

// The writers' timing validity: timing.ts's validTime, plus one rule. When the partner
// crossing of the same measure (t10 for t90, t90 for t10) is not resolved, the 3-cycle span
// cannot be checked; the time is then resolution-limited if it lies under RESOLUTION_CYCLES
// cycles after the step. The envelope has one value per cycle, so such a time is an
// interpolation between the first few cycle values, not a resolved motion.
export function writerValidTime(record: TimedRecord, which: MeasureName, threshold: Threshold, frequencyHz: number): TimeValidity {
  if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) {
    throw new Error(`writerValidTime: frequencyHz must be finite and greater than zero, got ${frequencyHz}`)
  }
  const base = validTime(record, which, threshold)
  if (!base.valid) return base
  const partner = record[which][PARTNER[threshold]]
  if (partner.status !== "resolved" && base.seconds * frequencyHz < RESOLUTION_CYCLES) {
    return { valid: false, reason: `${which} ${threshold}: ${PARTNER_UNRESOLVED_REASON}` }
  }
  return base
}

// A measure is resolution-limited for the writers when timing.ts says so, or when either of
// its times is excluded by the partner rule above.
export function writerResolutionLimited(record: TimedRecord, which: MeasureName, frequencyHz: number): boolean {
  if (record[which].resolutionLimited) return true
  return (["t10", "t90"] as const).some((t) => {
    const v = writerValidTime(record, which, t, frequencyHz)
    return !v.valid && v.reason.endsWith(PARTNER_UNRESOLVED_REASON)
  })
}

export interface LoadedC6Job {
  readonly job: Job
  readonly launchCommit: string
  // In c6Steps() order: up10 away, up10 back, ... down20 back.
  readonly records: readonly C6Record[]
}

function describe(job: Job): string {
  return `c6 ${job.variant} ${job.perturbation} ${job.frequencyHz} Hz`
}

function sameJob(logged: Record<string, unknown>, job: Job): boolean {
  return logged.kind === job.kind && logged.variant === job.variant
    && logged.perturbation === job.perturbation && logged.frequencyHz === job.frequencyHz
}

// One C6 log, refused unless it is this job's, carries the current manifest and holds every
// planned step.
export function loadC6Job(dir: string, job: Job, manifest: JobManifest): LoadedC6Job {
  if (job.kind !== "c6") throw new Error(`loadC6Job: ${job.kind} is not a C6 job`)
  const file = path.join(dir, path.basename(logPath(job)))
  if (!existsSync(file)) throw new Error(`${file}: log missing for job ${describe(job)}`)
  const log = readLog(file, c6RecordSchema(job.frequencyHz))
  if (!sameJob(log.job, job)) throw new Error(`${file}: the log is for ${JSON.stringify(log.job)}, not ${describe(job)}`)
  const difference = manifestDifference(log.manifest, manifest)
  if (difference !== null) throw new Error(`${file}: manifest mismatch, ${difference}`)
  const byKey = new Map(log.records.map((r) => [c6RecordKey(r), r]))
  const records = c6Steps().map((step) => {
    const r = byKey.get(c6RecordKey(step))
    if (r === undefined) throw new Error(`${file}: job ${describe(job)} is missing step ${c6RecordKey(step)}`)
    return r
  })
  return { job, launchCommit: log.launchCommit, records }
}

// Every C6 job of the plan whose perturbation passes `keep`, loaded.
export function loadC6Jobs(dir: string, manifest: JobManifest, keep: (perturbation: string) => boolean): readonly LoadedC6Job[] {
  return planJobs().filter((j) => j.kind === "c6" && keep(j.perturbation)).map((j) => loadC6Job(dir, j, manifest))
}

export function sharedLaunchCommit(loaded: readonly { readonly job: Job; readonly launchCommit: string }[]): string {
  const first = loaded[0]
  if (first === undefined) throw new Error("sharedLaunchCommit: no jobs loaded")
  for (const l of loaded) {
    if (l.launchCommit !== first.launchCommit) {
      throw new Error(`logs differ in launch commit: ${first.launchCommit} (${describe(first.job)}) `
        + `and ${l.launchCommit} (${describe(l.job)})`)
    }
  }
  return first.launchCommit
}

export const C6_COLUMNS: readonly string[] = [
  "sequence", "step", "fromDbv", "toDbv",
  "rawT10Seconds", "rawT10Status", "rawT90Seconds", "rawT90Status", "rawResolutionLimited",
  "afterDriveT10Seconds", "afterDriveT10Status", "afterDriveT90Seconds", "afterDriveT90Status",
  "afterDriveResolutionLimited",
  "preSettled", "preRelativeChange", "settled", "relativeChange", "peakProgress",
]

function timeCell(record: C6Record, which: MeasureName, threshold: Threshold, frequencyHz: number): Cell {
  const v = writerValidTime(record, which, threshold, frequencyHz)
  return v.valid ? v.seconds : null
}

function measureCells(record: C6Record, which: MeasureName, frequencyHz: number): Cell[] {
  const m = record[which]
  return [
    timeCell(record, which, "t10", frequencyHz), m.t10.status, timeCell(record, which, "t90", frequencyHz), m.t90.status,
    writerResolutionLimited(record, which, frequencyHz),
  ]
}

export function c6Row(record: C6Record, frequencyHz: number): readonly Cell[] {
  return [
    record.sequence, record.step, record.fromDbv, record.toDbv,
    ...measureCells(record, "raw", frequencyHz), ...measureCells(record, "afterDrive", frequencyHz),
    record.preSettled, record.preRelativeChange, record.settled, record.relativeChange, record.peakProgress,
  ]
}

export function c6Series(variant: VariantId, frequencyHz: number, records: readonly C6Record[]): FixtureSeries {
  return {
    variant, coordinates: { frequencyHz }, label: `${VARIANTS[variant].label}, ${frequencyHz} Hz`,
    internalCorrectnessOnly: VARIANTS[variant].internalCorrectnessOnly, columns: C6_COLUMNS,
    rows: records.map((r) => c6Row(r, frequencyHz)),
  }
}

export const C6_SECTION = "\"Timing sensitivity and the C6 tolerance\""

export const C6_TOLERANCE: Tolerance = {
  quantity: "Detector timing: afterDrive t10 and t90, the detector's own response after the drive change",
  plusMinus: 10, unit: "percent",
  appliesTo: "valid afterDrive t10/t90 times (non-null cells), stock and studio trick", status: "approved",
  note: "Model agreement against the nominal model, approved by the operator on 2026-12-11; like C1-C5, "
    + "Reconstruction agreement, not fidelity to hardware. afterDrive is C6's timing basis (operator decision, "
    + "2026-12-11). The sensitivity record shows the hardware uncertainty separately (docs/cat22/reference-curves.md, "
    + `section ${C6_SECTION}).`,
}

const C6_STIMULUS = "Sine at pin 10 (ideal source, 0 ohm, 0 V offset) at 1000 and 5000 Hz, its level stepped at 2 s; "
  + "stop 6 s; pin 4 read at 1e12 ohm. Four sequences from -50 dBV: up 10 dB, up 20 dB, down 10 dB, down 20 dB, "
  + "each with a step away and a step back to -50 dBV. Each step is its own run, from its starting level held "
  + "from 0 s to 2 s, so a back step starts from a settled away level, not from the away run's last state. "
  + "Times are counted from the step, from the per-cycle AC RMS envelope; the final value is the mean of the last "
  + "20 cycles. afterDrive (C6's timing basis, by operator decision): 10% and 90% of the change from the first "
  + "whole cycle after the step to the final value, the detector's own response after the drive change. raw "
  + "(reference measurement: times the drive step): 10% and 90% of the whole change from the mean of the 20 "
  + "cycles before the step."

const C6_SETTLING = "The approved settling rule on the trace: the AC RMS of two whole 20-cycle windows agree within "
  + "0.2%. preSettled: the two windows ending at the step; settled: the two ending at the stop. Unsettled records "
  + "are kept, flagged. 64 points per cycle."

const C6_NOTES: readonly string[] = [
  "Simulated. Nominal perturbation only; the perturbed runs are in the timing sensitivity record "
  + "(docs/cat22/data/sensitivity.json).",
  "A time column holds seconds only where the time is valid: its crossing is resolved, the record is "
  + "preSettled and settled, and the measure is not resolutionLimited. Otherwise it is null; the status column "
  + "gives the crossing (resolved, instantaneous: crossed in the first cycle after the step, multiple, none) and "
  + "the flags give the rest.",
  "resolutionLimited applies the 3-cycle resolution rule: true when a resolved t90 - t10 spans under 3 cycles, "
  + "or when one crossing is not resolved (so the span cannot be checked) and the other lies under 3 cycles "
  + "after the step. The envelope has one value per cycle, so such a time is an interpolation between the first "
  + "cycle values, not a resolved motion.",
  "afterDrive is the primary timing measure: by operator decision (2026-12-11) it is C6's timing basis, the "
  + "detector's own response after the drive change, and the tolerance applies to it. raw is a reference "
  + "measurement (it times the drive step): the direct path carries the step to pin 4 within the first cycle, so "
  + "raw times the input step at any resolution. The column order is unchanged (raw columns first); read the "
  + "afterDrive columns as the measurement.",
  "The ±10% tolerance is model agreement: a C6 pass means the timing matches the nominal model, not a real CAT22. "
  + "C6 timing depends strongly on FET values that are Estimated (SPF321_SHUNT); the perturbed runs in "
  + "docs/cat22/data/sensitivity.json show that hardware uncertainty, and it is not part of the tolerance.",
  "peakProgress is the largest raw progress after the step (0 at the pre-step level, 1 at the final level); "
  + "above 1 the envelope overshoots its final level.",
]

// The C6 fixture: the nominal C6 logs of the plan, one series per (variant, frequency).
export function buildC6Fixture(dir: string, manifest: JobManifest, makeProvenance: ProvenanceFactory): Fixture {
  const loaded = loadC6Jobs(dir, manifest, (p) => p === NOMINAL.id)
  const commit = sharedLaunchCommit(loaded)
  return {
    format: "cat22-reference-curve", curve: "C6",
    quantity: "Detector timing: seconds from a level step to 10% and 90% of the pin 4 envelope's change after the "
      + "drive change (afterDrive, the basis); raw kept as a reference",
    provenance: makeProvenance("transient, level step", C6_STIMULUS, C6_SETTLING, commit),
    tolerances: [C6_TOLERANCE],
    series: loaded.map((l) => c6Series(l.job.variant, l.job.frequencyHz, l.records)),
    notes: C6_NOTES,
  }
}
