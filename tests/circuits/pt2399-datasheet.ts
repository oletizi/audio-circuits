/**
 * **THE ONE READER FOR `docs/pt2399-core/DATASHEET.md`.**
 *
 * Every PT2399 figure the bench experiment circuits and their tests need
 * enters the code through this module and is parsed out of the committed
 * transcription, never restated. There is one transcription in the repository;
 * editing it changes what these readers return, and removing the passage a
 * reader anchors on makes that reader throw.
 *
 * This is a reader and not a test, but it lives under `tests/` because only
 * tests consume it. Nothing in `circuits/` or `lib/` may import from here.
 *
 * Every reader takes the document path as an optional parameter defaulting to
 * `DATASHEET`, so a test can point it at a mutilated copy. There are no
 * fallbacks and no default values: a missing anchor throws, naming the anchor
 * and the file.
 */
import { readFileSync } from "node:fs"
import path from "node:path"

const REPO_ROOT = path.resolve(import.meta.dir, "..", "..")
export const DATASHEET: string = path.join(REPO_ROOT, "docs/pt2399-core/DATASHEET.md")

/** ElectroSmash's fitted current law, `I(mA) = SCALE / (td_ms - ASYMPTOTE)`. */
export const ES_SCALE = 28.65
export const ES_ASYMPTOTE = 29.7

export interface Row {
  readonly ohms: number
  readonly hertz: number
  readonly milliseconds: number
  readonly thdPercent: number
}

/** `27.6K` -> 27600, `894` -> 894, `0.5` -> 0.5. Refuses anything else rather
 * than coercing, because a cell this parser silently reads as 0 would sail
 * through every assertion below. */
function quantity(cell: string, suffix: string): number {
  const text = cell.replace(/\*/g, "").trim()
  const body = suffix === "" ? text : text.slice(0, -suffix.length)
  if (suffix !== "" && !text.endsWith(suffix)) {
    throw new Error(`Table 1 cell "${cell}" does not end in "${suffix}"`)
  }
  const multiplier = body.endsWith("K") ? 1e3 : body.endsWith("M") ? 1e6 : 1
  const digits = multiplier === 1 ? body : body.slice(0, -1)
  const value = Number(digits)
  if (!Number.isFinite(value)) throw new Error(`Table 1 cell "${cell}" is not a number`)
  return value * multiplier
}

/** Read Table 1 out of the committed transcription. One copy, in the document
 * that names its source; this test derives from it and never restates it. */
export function tableOne(file: string = DATASHEET): readonly Row[] {
  const doc = readFileSync(file, "utf8")
  const heading = "## Table 1: VCO frequency vs delay time"
  const start = doc.indexOf(heading)
  if (start < 0) throw new Error(`${file} no longer contains "${heading}"`)
  const end = doc.indexOf("Notes, verbatim:", start)
  if (end < 0) throw new Error(`${file} no longer contains Table 1's notes`)

  const rows: Row[] = []
  for (const line of doc.slice(start, end).split("\n")) {
    if (!line.trimStart().startsWith("|")) continue
    const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim())
    if (cells.length !== 4) continue
    if (cells[0] === "R" || cells[0].startsWith("---")) continue
    rows.push({
      ohms: quantity(cells[0], ""),
      hertz: quantity(cells[1], ""),
      milliseconds: quantity(cells[2], "ms"),
      thdPercent: quantity(cells[3], "%"),
    })
  }
  return rows
}

/** The voltage pin 6 would have to sit at for the two sources to agree. */
export function impliedVolts(row: Row): number {
  const milliamps = ES_SCALE / (row.milliseconds - ES_ASYMPTOTE)
  return milliamps * 1e-3 * row.ohms
}

/** `1`, `K` -> 1000: the one reading of a value-and-multiplier pair, shared by the sentence readers. */
function scaled(digits: string, multiplier: string): number {
  return Number(digits) * (multiplier === "K" ? 1e3 : multiplier === "M" ? 1e6 : 1)
}

/** The ohms in note 5's own sentence, `We do not recommend the "R" value below
 * 1KΩ when power on.` Below this the datasheet declines to recommend. */
export function noteFiveFloorOhms(file: string = DATASHEET): number {
  const doc = readFileSync(file, "utf8")
  const anchor = "We do not recommend the “R” value below"
  const match = /We do not recommend the “R” value below\s+([0-9.]+)\s*([KM]?)Ω/.exec(doc)
  if (match === null) throw new Error(`${file} no longer contains note 5's sentence "${anchor} <value>Ω"`)
  return scaled(match[1], match[2])
}

/** The MINIMUM pin-6 resistance that stays inside the recommended operating conditions, from the
 * sentence `9.2K if you stay inside recommended conditions, 1K if you are willing to leave them.`
 * Lower resistance means a faster clock, so R below this runs the chip past its recommended fck cap
 * and R at or above it is inside the conditions. */
export function recommendedMinOhms(file: string = DATASHEET): number {
  const doc = readFileSync(file, "utf8")
  const match = /([0-9.]+)\s*([KM]?)\s+if you stay inside recommended conditions/.exec(doc)
  if (match === null) {
    throw new Error(`${file} no longer contains the sentence "<value> if you stay inside recommended conditions"`)
  }
  return scaled(match[1], match[2])
}

/** Pin 6's working voltage: the mean implied voltage over Table 1's rows at
 * 2 KΩ and above. The table steps coarsely below that and the implied voltage
 * drifts upward, so the fine span is the one that states the figure. */
export function pin6Volts(file: string = DATASHEET): number {
  const volts = tableOne(file).filter((r) => r.ohms >= 2000).map(impliedVolts)
  if (volts.length === 0) throw new Error(`${file}: Table 1 has no rows at 2 KΩ or above to derive pin 6's voltage from`)
  return volts.reduce((a, b) => a + b, 0) / volts.length
}

/** The auto-reset window, from the `Reset Time = 400 ms` line. */
export function resetMilliseconds(file: string = DATASHEET): number {
  const doc = readFileSync(file, "utf8")
  const match = /Reset Time\s*=\s*([0-9.]+)\s*ms/.exec(doc)
  if (match === null) throw new Error(`${file} no longer contains the Auto reset line "Reset Time = <n> ms"`)
  return Number(match[1])
}

/** The cells of the first table row whose first two cells are `parameter` and
 * `symbol` and which has exactly `width` cells, or null. */
function tableRow(doc: string, parameter: string, symbol: string, width: number): readonly string[] | null {
  for (const line of doc.split("\n")) {
    if (!line.trimStart().startsWith("|")) continue
    const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim())
    if (cells.length === width && cells[0] === parameter && cells[1] === symbol) return cells
  }
  return null
}

function figure(cell: string, what: string, file: string): number {
  const value = Number(cell)
  if (cell === "" || cell === "-" || !Number.isFinite(value)) {
    throw new Error(`${file}: ${what} cell "${cell}" is not a number`)
  }
  return value
}

/** Icc's maximum, from the `Supply current | Icc` row of the AC
 * characteristics table (Min, Typ, Max, Unit). The recommended-conditions
 * table carries no Icc row, and the absolute-maximum row (100 mA) has a
 * different shape and is a different claim. */
export function iccMaxMilliamps(file: string = DATASHEET): number {
  const cells = tableRow(readFileSync(file, "utf8"), "Supply current", "Icc", 7)
  if (cells === null) throw new Error(`${file} no longer contains the characteristics row "Supply current | Icc"`)
  if (cells[6] !== "mA") throw new Error(`${file}: Icc row unit is "${cells[6]}", expected "mA"`)
  return figure(cells[5], "Icc maximum", file)
}

/** The recommended-operating-conditions `Supply voltage | Vcc` row. */
export function vccRecommended(file: string = DATASHEET): {
  readonly min: number
  readonly typical: number
  readonly max: number
} {
  const cells = tableRow(readFileSync(file, "utf8"), "Supply voltage", "Vcc", 6)
  if (cells === null) throw new Error(`${file} no longer contains the recommended-conditions row "Supply voltage | Vcc"`)
  if (cells[5] !== "V") throw new Error(`${file}: Vcc row unit is "${cells[5]}", expected "V"`)
  return {
    min: figure(cells[2], "Vcc minimum", file),
    typical: figure(cells[3], "Vcc typical", file),
    max: figure(cells[4], "Vcc maximum", file),
  }
}

/** ElectroSmash's delay law, the inverse of its current law:
 * `td_ms = ASYMPTOTE + SCALE / I(mA)`. */
export function delayMillisecondsFor(milliamps: number): number {
  if (!(milliamps > 0)) throw new Error(`delayMillisecondsFor needs a positive current, got ${milliamps} mA`)
  return ES_ASYMPTOTE + ES_SCALE / milliamps
}
