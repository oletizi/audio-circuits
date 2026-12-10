/**
 * **PIN 6 OF THE PT2399 HAS NO STATED VOLTAGE, AND THIS TEST IS WHY WE DESIGN
 * AGAINST 2.5 V ANYWAY.**
 *
 * `docs/pt2399-core/DATASHEET.md` records that Princeton's datasheet states
 * neither a voltage nor a maximum current for pin 6. Everything that drives
 * that pin with anything other than a plain resistor - a current sink, a
 * transistor, an LFO interface - has to assume something about it, and an
 * assumption nobody can check is how a remembered figure becomes a design
 * input.
 *
 * Two documents that each decline to measure it nevertheless imply it
 * together, and that is the whole content of this test:
 *
 * - **Princeton's Table 1** maps external resistance to delay time. It never
 *   mentions current or voltage. It is transcribed in `DATASHEET.md`, and
 *   THIS TEST READS IT FROM THERE rather than carrying its own copy, so there
 *   is one transcription in the repository and editing it breaks this test.
 * - **ElectroSmash's analysis** fits delay time to pin-6 CURRENT:
 *   `I(mA) = 28.65 / (delay_ms - 29.70)`. That fit used delay, never
 *   resistance.
 *
 * So `I_electrosmash x R_princeton` is a voltage neither source computed, from
 * two columns that were never fitted to each other. If pin 6 is a fixed
 * voltage into the external resistor, that product is constant and equal to
 * it. It is, at 2.5 V, and that agreement is evidence rather than repetition.
 *
 * **WHAT THIS TEST IS NOT.** It is not a measurement of a chip, and it cannot
 * become one. Both inputs are third-party publications; if Princeton's table
 * and ElectroSmash's fit share an error, this test agrees with the error. The
 * bench reading on the owner's board is the thing that would settle it, and
 * until that exists this test says only that the 2.5 V working figure is
 * consistent with both published sources rather than recalled from the air.
 *
 * Sources and their revisions are named in `docs/pt2399-core/DATASHEET.md`.
 * The ElectroSmash formula is from
 * `https://electrosmash.mas-effects.com/pt2399-analysis.html`, section
 * "Note: Pin 6 current:", where it is ASSERTED - the page gives no derivation
 * and no measurement for it.
 */
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import path from "node:path"

const REPO_ROOT = path.resolve(import.meta.dir, "..", "..")
const DATASHEET = path.join(REPO_ROOT, "docs/pt2399-core/DATASHEET.md")

/** ElectroSmash's fitted current law, `I(mA) = SCALE / (td_ms - ASYMPTOTE)`. */
const ES_SCALE = 28.65
const ES_ASYMPTOTE = 29.7

/** Princeton note 5's floor: below this the datasheet declines to recommend. */
const FLOOR_OHMS = 1000

interface Row {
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
function tableOne(): readonly Row[] {
  const doc = readFileSync(DATASHEET, "utf8")
  const heading = "## Table 1: VCO frequency vs delay time"
  const start = doc.indexOf(heading)
  if (start < 0) throw new Error(`${DATASHEET} no longer contains "${heading}"`)
  const end = doc.indexOf("Notes, verbatim:", start)
  if (end < 0) throw new Error(`${DATASHEET} no longer contains Table 1's notes`)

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
function impliedVolts(row: Row): number {
  const milliamps = ES_SCALE / (row.milliseconds - ES_ASYMPTOTE)
  return milliamps * 1e-3 * row.ohms
}

const ROWS = tableOne()

test("Table 1 transcribes as 28 rows that move monotonically", () => {
  expect(ROWS).toHaveLength(28)
  for (let i = 1; i < ROWS.length; i++) {
    expect(ROWS[i].ohms).toBeLessThan(ROWS[i - 1].ohms)
    expect(ROWS[i].hertz).toBeGreaterThan(ROWS[i - 1].hertz)
    expect(ROWS[i].milliseconds).toBeLessThan(ROWS[i - 1].milliseconds)
  }
})

test("every tabulated delay is longer than the fitted law's asymptote", () => {
  // Below 29.7 ms the ElectroSmash fit returns a negative or infinite current.
  // Table 1 bottoms out at 31.3 ms, so the law is defined over the whole
  // table - but a future edit could break that, and silently.
  for (const row of ROWS) expect(row.milliseconds).toBeGreaterThan(ES_ASYMPTOTE)
})

test("above note 5's floor the two sources imply a pin-6 voltage near 2.5 V", () => {
  const above = ROWS.filter((r) => r.ohms >= FLOOR_OHMS)
  expect(above).toHaveLength(23)
  const volts = above.map(impliedVolts)
  const mean = volts.reduce((a, b) => a + b, 0) / volts.length
  expect(mean).toBeCloseTo(2.5, 1)
  for (const v of volts) {
    expect(v).toBeGreaterThan(2.4)
    expect(v).toBeLessThan(2.9)
  }
})

test("over the finely tabulated span the agreement is within 5 percent", () => {
  // Princeton's table steps coarsely once R drops under about 2K, and the
  // implied voltage drifts upward there. Across the span where the table is
  // fine-grained the two sources agree tightly, and that is the span any
  // sane external drive works in.
  const fine = ROWS.filter((r) => r.ohms >= 2000)
  expect(fine.length).toBeGreaterThanOrEqual(19)
  for (const row of fine) {
    const error = Math.abs(impliedVolts(row) - 2.5) / 2.5
    expect(error).toBeLessThan(0.05)
  }
})

test("the model breaks below the floor, which is where the floor is", () => {
  // The last row (R = 0.5) implies a pin-6 voltage of about 9 mV: the fitted
  // law and the resistance column stop describing the same thing. Princeton
  // prints exactly the sub-1K rows in inverse video and declines to recommend
  // them. Asserted so that the breakdown is a recorded property rather than
  // something a later reader rediscovers as a bug in this test.
  const last = ROWS[ROWS.length - 1]
  expect(last.ohms).toBe(0.5)
  expect(impliedVolts(last)).toBeLessThan(1.0)
})

test("the document still carries note 5, which is the floor's only authority", () => {
  const doc = readFileSync(DATASHEET, "utf8")
  expect(doc).toContain("We do not recommend the “R” value below 1KΩ when power on.")
  expect(doc).toContain("NOT STATED")
})
