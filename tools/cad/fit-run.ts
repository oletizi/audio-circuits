/**
 * `measureFit`: every fit check's rows for an assembled part set (checks 1, 3-5 in
 * fit-checks.ts, 2 in fit-face.ts, 6-8 and the jack clearances in fit-reach.ts), from one
 * geometric pass over the assembly STEP in its build state (fit-checks.ts).
 *
 * `bun tools/cad/fit-run.ts <part-set.json>` assembles the set, measures, judges against
 * docs/soundsketch/enclosure/enclosure.json and prints the results as a markdown table, with a
 * count line in which "not run", "no limit", "provisional" and "owner decision" are never
 * counted as passes. Check 1 rows a collision verdict would misreport are rewritten by
 * fit-owner.ts (a toggle graze points at the spacing finding).
 *
 * `writeBuildState` writes the assembly in that same build state, so the STEP for Onshape and
 * the renders show what was measured rather than the jack-centred pose the assembly is built in.
 */
import fs from "node:fs"
import path from "node:path"
import { assemble, TEMPLATE, type Assembly } from "./assemble.ts"
import { readFootprints, readForkBoard } from "./board.ts"
import { repoRoot, runCadJson } from "./env.ts"
import { judge, loadEnclosureRules, measureGeometry, type FitMeasurement, type FitResult } from "./fit.ts"
import { check1, check3, check4, check5, context } from "./fit-checks.ts"
import { check2, faceFit } from "./fit-face.ts"
import { altClearances, annotateAlternatives } from "./fit-alt.ts"
import { attachFindings } from "./fit-findings.ts"
import { refineCheck1 } from "./fit-owner.ts"
import { buildMoves, check6, check7, check8, jackClearance, jackPairs, lidPairs, probes } from "./fit-reach.ts"
import { loadPartSet, type PartSet } from "./part-set.ts"
import { countLine } from "./report.ts"
import { parseTaydaTemplate } from "./template.ts"

/** The moves that turn the assembled pose into the build state the checks measure (fit-reach.ts buildMoves). */
export function buildStateMoves(a: Assembly, set: PartSet): Record<string, [number, number, number]> {
  const base = context(a, set)
  return buildMoves({ ...base, fit: faceFit(base) }, a.bodies.map((b) => b.name))
}

/** Write the assembly in its build state to `out`; returns the moves applied, for the report to state. */
export function writeBuildState(a: Assembly, set: PartSet, out: string): Record<string, [number, number, number]> {
  const moves = buildStateMoves(a, set)
  const file = path.join(path.dirname(out), "build-state-moves.json")
  fs.writeFileSync(file, JSON.stringify(moves))
  const r = runCadJson("move_assembly.py", [a.step, file, out])
  if (typeof r !== "object" || r === null || !("step" in r) || r.step !== out) throw new Error("move_assembly.py did not report writing the build-state STEP; the script and tools/cad/fit-run.ts disagree")
  return moves
}

export function measureFit(a: Assembly, set: PartSet): FitMeasurement[] {
  const base = context(a, set)
  const c = { ...base, fit: faceFit(base) }
  const bodies = a.bodies.map((b) => b.name)
  const g = measureGeometry(a.step, { distances: [...lidPairs({ bodies }), ...jackPairs(c)], probes: probes(c), moves: buildMoves(c, bodies) }, path.join(path.dirname(a.step), "fit"))
  const c2 = check2(c)
  const rows = [...refineCheck1(c, check1(c, g), c2), ...jackClearance(c, g), ...c2, ...check3(c), ...check4(c), ...check5(c), ...check6(c), ...check7(c, g), ...check8(c, g)]
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
    if (n !== 1 && !rows.some((r) => r.check === n)) throw new Error(`check ${n} produced no rows for part set ${set.name}: a check that measures nothing must say why, not vanish`)
  }
  // the owner's other ways to build the pots, measured for the jack clearances only (fit-alt.ts)
  return attachFindings(annotateAlternatives(c, rows, altClearances(c, a, bodies)))
}

function cell(s: string): string {
  return s.replace(/\|/g, "/").replace(/\n/g, " ")
}

export function resultsTable(results: readonly FitResult[]): string {
  const lines = [
    countLine(results),
    "",
    "| check | hole | subject | measured | limit | verdict | limit source | note |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...results.map((r) => `| ${r.check} | ${r.hole ?? ""} | ${cell(r.subject)} | ${r.measured_mm === null ? "" : `${r.measured_mm} ${r.unit}`} | ${r.limit_mm === null ? "" : Number(r.limit_mm.toFixed(3))} | ${r.verdict} | ${cell(r.limitSource)} | ${cell(r.note)} |`),
  ]
  return lines.join("\n")
}

function main(argv: readonly string[]): void {
  const file = argv[0]
  if (file === undefined) throw new Error("usage: bun tools/cad/fit-run.ts <part-set.json>")
  const fps = readFootprints(readForkBoard())
  const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), TEMPLATE), "utf8"))
  const set = loadPartSet(file, fps.map((f) => f.ref), holes)
  const a = assemble(set, path.join(repoRoot(), "build", "soundsketch-enclosure", set.name))
  console.log(`part set ${set.name}, fork commit ${a.forkCommit}, wall_origin reading ${a.reading}`)
  console.log(resultsTable(judge(measureFit(a, set), loadEnclosureRules())))
}

if (import.meta.main) main(process.argv.slice(2))
