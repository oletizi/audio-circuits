// Finds one band's control-voltage range of the gain-stage sweep (plan Task 4) and writes it to
// build/cat22-reference/gain-stage/range-band<n>.json, with the launch commit and the
// measurement manifest taken before the first simulation.
//   bun tools/cat22-reference/find-gain-stage-range.ts --band <1|2|3|4>
import * as fs from "node:fs"
import * as path from "node:path"
import { GAIN_STAGE_BANDS, gainStageBaseline } from "./gain-stage-deck.ts"
import type { GainStageBand } from "./gain-stage-deck.ts"
import { CONTROL_STEP_VOLTS, findRange, limiterKneeVolts, RAIL_LIMIT_VOLTS, RANGE_FREQUENCY_HZ, smallSignalMeasure, TARGET_ATTENUATION_DB } from "./gain-stage-range.ts"
import type { BandRange } from "./gain-stage-range.ts"
import { launchCommit, measurementManifest } from "./job-log.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const OUT_DIR = path.join(ROOT, "build/cat22-reference/gain-stage")

function parseBand(args: readonly string[]): GainStageBand {
  const i = args.indexOf("--band")
  const text = i < 0 ? undefined : args[i + 1]
  if (text === undefined) throw new Error("usage: find-gain-stage-range.ts --band <1|2|3|4>")
  const band = GAIN_STAGE_BANDS.find((b) => String(b) === text)
  if (band === undefined) throw new Error(`find-gain-stage-range: --band must be one of ${GAIN_STAGE_BANDS.join(", ")}, got ${text}`)
  return band
}

const band = parseBand(process.argv.slice(2))
const commit = launchCommit()
const manifest = measurementManifest()
const started = Date.now()
const baseline = await gainStageBaseline(band)
const found = await findRange(band, smallSignalMeasure(band, baseline))
const range: BandRange = { ...found, launchCommit: commit }
const out = path.join(OUT_DIR, `range-band${band}.json`)
fs.mkdirSync(OUT_DIR, { recursive: true })
fs.writeFileSync(out, `${JSON.stringify({
  what: `Control-voltage range of the gain-stage sweep, band ${band}: small-signal AC gain at ${RANGE_FREQUENCY_HZ} Hz ` +
    `from the stimulus node to the compressor output net, with the control line forced from its baseline in ` +
    `${CONTROL_STEP_VOLTS} V steps until ${TARGET_ATTENUATION_DB} dB attenuation, a shunt FET's Vgs reaching 0 V, ` +
    `or more than ${RAIL_LIMIT_VOLTS} V (operator decision 2). Simulated.`,
  source: "tools/cat22-reference/find-gain-stage-range.ts",
  frequencyHz: RANGE_FREQUENCY_HZ,
  controlStepVolts: CONTROL_STEP_VOLTS,
  limiterKneeVolts: limiterKneeVolts(),
  ...range,
  manifest,
}, null, 1)}\n`)
const last = range.points[range.points.length - 1]
if (last === undefined) throw new Error(`band ${band}: the range has no points`)
console.log(`wrote ${out}`)
console.log(`band ${band}: stop ${range.stop}, ${range.points.length} points, control ${range.points[0]?.controlVolts} to ` +
  `${last.controlVolts} V, max attenuation ${range.maxAttenuationDb.toFixed(3)} dB, last Vgs ${last.vgs.join(", ")}, ` +
  `${((Date.now() - started) / 1000).toFixed(1)} s`)
