/**
 * Reads the hand-typed parts table out of a BENCH.md into one row per designator.
 *
 * The packet prints those tables as the parts list; no BOM is generated (G245). This module only
 * reads them, so that a test can pin them to the circuit model.
 *
 * Column 1 is the designators and column 2 is the values. Any further column is ignored: both
 * committed tables carry a notes column that has commas of its own, and a split taken over the
 * whole row would read the notes as values.
 *
 * A source holding a `| Designator |` header row is read as that table alone, because a BENCH.md
 * carries other tables (a fitted-values worksheet, a reading sheet) whose first column is not a
 * designator list. A source with no such header is read as bare table rows, which is the form the
 * fixtures use.
 *
 * Grouped rows. Counting commas cannot tell `| SW1, SW2 | SP3T, SPDT |` (a list) from
 * `| RV5, RV6 | 100K linear, wired as dividers |` (one phrase): both are two designators against
 * two comma-items and neither side parses as a value. So the parser holds no kind-specific
 * knowledge and asks the caller, who has the model: `isConsistent(designator, value)` says whether
 * that value is a possible reading for that designator. For a row of several designators:
 *   - one comma-item: shared. It is the only reading, and the later comparison checks it.
 *   - otherwise the candidates are the positional reading (only when the item count equals the
 *     designator count) and the shared reading (the cell verbatim). A candidate stands when
 *     every one of its pairings is consistent.
 *   - no candidate stands: refuse, naming the line.
 *   - both stand and disagree about any pairing: refuse, naming the line.
 * A single-designator row is the cell verbatim and is not consulted.
 */
export interface PartsRow {
  readonly designator: string
  readonly value: string
}

const HEADER = /^\|\s*Designator\s*\|/
const SEPARATOR = /^\|[\s:|-]+\|?\s*$/

function cellsOf(line: string): readonly string[] {
  const inner = line.trim().replace(/^\|/, "").replace(/\|$/, "")
  return inner.split("|").map((cell) => cell.trim())
}

/**
 * Whether `value` is a possible reading for `designator`. Supplied by the caller from the model.
 * It returns false for an inconsistent value and THROWS for a designator it cannot judge, so the
 * refusal names the real cause; the parser prefixes the line.
 */
export type IsConsistent = (designator: string, value: string) => boolean

function expandRow(designators: readonly string[], valueCell: string, isConsistent: IsConsistent, where: string): readonly PartsRow[] {
  const shared = designators.map((designator) => ({ designator, value: valueCell }))
  const items = valueCell.split(",").map((item) => item.trim())
  if (designators.length === 1 || items.length === 1) return shared
  // The predicate may throw to say WHY a pairing cannot be judged (a designator on no model
  // component, say), which is a different fault from an inconsistent value. The line is added here.
  const consult = (designator: string, value: string): boolean => {
    try {
      return isConsistent(designator, value)
    } catch (error) {
      throw new Error(`${where}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  const stands = (rows: readonly PartsRow[]) => rows.every((r) => consult(r.designator, r.value))
  const positional = items.length === designators.length
    ? designators.map((designator, i) => ({ designator, value: items[i] }))
    : undefined
  const positionalStands = positional !== undefined && stands(positional)
  const sharedStands = stands(shared)
  if (positionalStands && sharedStands) {
    throw new Error(
      `${where}: ${designators.join(", ")} against "${valueCell}" reads as a list AND as one shared value, and the model accepts both, ` +
      "so the parser will not choose. Not defaulted, because the wrong choice prints a part with the wrong value. Reword the cell in the BENCH.md.",
    )
  }
  if (positionalStands) return positional
  if (sharedStands) return shared
  throw new Error(
    `${where}: ${designators.join(", ")} against "${valueCell}" is consistent with the model neither as a list` +
    `${positional === undefined ? " (the item count differs from the designator count)" : ""} nor as one shared value. ` +
    "Not defaulted, because either guess would print a part with the wrong value. Fix the row in the BENCH.md, or the model.",
  )
}

/** One row per designator, in source order. Throws, naming `path:line`, on a row it cannot read. */
export function parsePartsTable(source: string, path: string, isConsistent: IsConsistent): readonly PartsRow[] {
  const lines = source.split("\n")
  const headerAt = lines.findIndex((line) => HEADER.test(line))
  const first = headerAt === -1 ? 0 : headerAt + 1
  const rows: PartsRow[] = []
  for (let i = first; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim().startsWith("|")) {
      if (headerAt !== -1) break
      continue
    }
    if (SEPARATOR.test(line.trim())) continue
    const where = `${path}:${i + 1}`
    const cells = cellsOf(line)
    if (cells.length < 2) throw new Error(`${where}: a parts-table row needs a designator cell and a value cell, found ${cells.length} cell(s): ${line}`)
    const designators = cells[0].split(",").map((d) => d.trim())
    if (designators.some((d) => d === "")) throw new Error(`${where}: empty designator in "${cells[0]}"`)
    if (cells[1] === "") throw new Error(`${where}: no value for ${designators.join(", ")}. A part with no value is not printed as blank.`)
    rows.push(...expandRow(designators, cells[1], isConsistent, where))
  }
  if (rows.length === 0) throw new Error(`${path}: no parts-table rows found. Expected a table headed "| Designator |".`)
  return rows
}
