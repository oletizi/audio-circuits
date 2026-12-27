/**
 * A board's substitutions (tools/bom/board-bom.ts `Substitution`) against its derived lines:
 * the refusals for one that cannot mean anything, and the "Substitutions" rows of a `BOM.md`
 * (a board's, tools/bom/render.ts, and a set's, tools/bom/render-set.ts), so a part bought
 * under a different part number from the model's is never bought in silence.
 *
 * Only the derived line knows the model's part number and whether that number is the line's
 * match, so these checks live here rather than in the bom.json parser.
 */
import { excludedKeys, type BoardBom, type Substitution } from "./board-bom.ts"
import { typeBinds } from "./fit.ts"
import { sortLines } from "./ordering.ts"
import type { BomLine } from "./types.ts"

export const SUBSTITUTION_HEADER = ["Designators", "Model part", "Bought as", "Why"] as const

/** The sentence over each "Substitutions" table: what a row means, said plainly. */
export const SUBSTITUTION_NOTE =
  "Each part below is bought under a different part number from the one the circuit model names, " +
  "standing in for it; every other requirement of its line is checked as usual."

function checkSubstitution(line: BomLine, substitution: Substitution, excluded: boolean, where: string): void {
  const what = `${where}: substitutions["${line.key}"]`
  if (excluded) {
    throw new Error(
      `${what} is for a line this board excludes (not bought here), so there is nothing for "${substitution.standIn}" ` +
        "to stand in for. Remove the substitution, or remove the line from \"excluded\" if it is bought after all.",
    )
  }
  if (!typeBinds(line)) {
    throw new Error(
      `${what} is for a ${line.kind} line on a ${line.physical.kind} footprint, which is matched on its value, ` +
        "ratings and footprint, not on its part number (tools/bom/fit.ts `typeBinds`), so a stand-in part number " +
        "would change nothing. Remove the substitution and choose any part that fits the line.",
    )
  }
  if (line.partType === undefined) {
    throw new Error(
      `${what} is for a line whose model part states no part number, so there is nothing for ` +
        `"${substitution.standIn}" to stand in for. Remove the substitution, or give the model part its part number.`,
    )
  }
  if (substitution.standIn === line.partType) {
    throw new Error(
      `${what}.standIn ("${substitution.standIn}") is the model's own part number, so it stands in for nothing. ` +
        "Remove the substitution: the line already matches that part.",
    )
  }
}

/**
 * Refuses every substitution in `bom` that cannot mean anything: one keyed on a line the
 * circuit does not have (unlike a stale allowance, which is reported as removed: a stand-in
 * for a part the circuit no longer has would otherwise sit unread), one for an excluded line,
 * one for a line not matched on its part number, and one whose stand-in is the model's own
 * part. `where` names the bom.json; tools/bom/run.ts calls this with the board's file.
 */
export function checkSubstitutions(lines: readonly BomLine[], bom: BoardBom, where: string): void {
  const lineByKey = new Map(lines.map((line) => [line.key, line]))
  const excluded = excludedKeys(bom)
  for (const [key, substitution] of Object.entries(bom.substitutions)) {
    const line = lineByKey.get(key)
    if (line === undefined) {
      throw new Error(
        `${where}: substitutions["${key}"] names no line of this board's circuit. Correct the key to one ` +
          "`make bom` reports, or remove the substitution if the line is gone.",
      )
    }
    checkSubstitution(line, substitution, excluded.has(key), where)
  }
}

/** One row of cells per substituted line, in line order; empty when the board has none. */
export function substitutionCells(lines: readonly BomLine[], bom: BoardBom): readonly (readonly string[])[] {
  return sortLines(lines.filter((line) => bom.substitutions[line.key] !== undefined)).map((line) => {
    const substitution = bom.substitutions[line.key]
    if (substitution === undefined || line.partType === undefined) {
      throw new Error(
        `substitutionCells: the substitution for "${line.key}" was not validated against its line before ` +
          "rendering. Call checkSubstitutions (tools/bom/substitution.ts) first, as tools/bom/run.ts does.",
      )
    }
    return [line.designators.join(", "), line.partType, substitution.standIn, substitution.why]
  })
}
