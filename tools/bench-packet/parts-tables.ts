/**
 * Reads the hand-typed parts table out of a BENCH.md into one row per designator.
 *
 * WHY THIS LIVES IN tools/ WITH NO PRODUCTION CALLER: its only consumer is a test. It parses his
 * authored tables so a test can bind them to the model, and the packet itself prints them as prose.
 * It is here because it is tool-shaped code that reads his files, not because something imports it.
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
 * knowledge and asks the caller, who has the model: a `PartsModel`. It says which designators exist and whether
 * a value is a possible reading for one of them. For a row of several designators:
 *   - one comma-item: shared. It is the only reading, and the later comparison checks it.
 *   - otherwise the candidates are the positional reading (only when the item count equals the
 *     designator count) and the shared reading (the cell verbatim). A candidate stands when
 *     every one of its pairings is consistent.
 *   - no candidate stands: refuse, naming the line.
 *   - both stand and disagree about any pairing: refuse, naming the line.
 * Every designator of a row is resolved against the model BEFORE any value is judged: a designator
 * on no model component is not a parse question, and an inconsistent value must not shadow it.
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

/** What the caller knows from the circuit model. The parser holds no kind-specific knowledge. */
export interface PartsModel {
  /** Whether the designator is on a model component. */
  readonly hasDesignator: (designator: string) => boolean
  /** Whether `value` is a possible reading for `designator`. Only asked of designators that exist. */
  readonly isConsistent: (designator: string, value: string) => boolean
}

function expandRow(designators: readonly string[], valueCell: string, model: PartsModel, where: string): readonly PartsRow[] {
  const shared = designators.map((designator) => ({ designator, value: valueCell }))
  const items = valueCell.split(",").map((item) => item.trim())
  if (designators.length === 1 || items.length === 1) return shared
  const unknown = designators.filter((designator) => !model.hasDesignator(designator))
  if (unknown.length > 0) {
    throw new Error(
      `${where}: ${unknown.join(", ")} ${unknown.length === 1 ? "is" : "are"} on no model component. Fix the designator in the BENCH.md, or add the part to the model. ` +
      "This is not read as an inconsistent value or as an ambiguous list.",
    )
  }
  const stands = (rows: readonly PartsRow[]) => rows.every((r) => model.isConsistent(r.designator, r.value))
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
export function parsePartsTable(source: string, path: string, model: PartsModel): readonly PartsRow[] {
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
    rows.push(...expandRow(designators, cells[1], model, where))
  }
  if (rows.length === 0) throw new Error(`${path}: no parts-table rows found. Expected a table headed "| Designator |".`)
  return rows
}
