/**
 * `measureFit`: every fit check's rows for an assembled part set (checks 1, 3-5 in
 * fit-checks.ts, 2 in fit-face.ts, 6-8 in fit-reach.ts, the controls' mounting in fit-modes.ts,
 * the board against the enclosure in fit-board.ts), from geometric passes over the assembly STEP:
 * every part seated on the board at the face-part fit (owner, docs/known-gaps.md G355: nothing is
 * lifted to meet the face), and the controls at each mounting height checked.
 *
 * `judgeFit` judges the rows (fit.ts) and gives each control its mounting verdict
 * (fit-modes.ts resolveModes). `bun tools/cad/fit-run.ts <part-set.json>` prints the results as a
 * markdown table, with a count line in which "not run", "no limit", "provisional" and "owner
 * decision" are never counted as passes.
 *
 * `writeBuildState` writes the assembly as shown: the board at the face-part fit, each control at
 * the height of a way of mounting it that fits (its body on the face if that fits, else two nuts),
 * or seated where none is shown to fit.
 */
import fs from "node:fs"
import path from "node:path"
import { assemble, TEMPLATE, type Assembly } from "./assemble.ts"
import { readFootprints, readForkBoard } from "./board.ts"
import { repoRoot, runCadJson } from "./env.ts"
import { judge, loadEnclosureRules, type EnclosureRules, type FitMeasurement, type FitResult } from "./fit.ts"
import { bossRows, bossSegments, ledLeadRows, panelRows, resolveOwned, wallPairs, wallRows } from "./fit-board.ts"
import { check1, check3, check4, check5, context, faceParts } from "./fit-checks.ts"
import { check2, faceFit } from "./fit-face.ts"
import { attachFindings } from "./fit-findings.ts"
import { measurePasses, requireBodies } from "./fit-geometry.ts"
import { clearPass, displayLifts, modePasses, modeRows, passMoves, resolveModes, seatedJackPairs } from "./fit-modes.ts"
import { refineCheck1 } from "./fit-owner.ts"
import { boardRows, check6, check7, check8, ledJackClearance, lidPairs, probes, proposeOnPads } from "./fit-reach.ts"
import { loadPartSet, type PartSet } from "./part-set.ts"
import { countLine } from "./report.ts"
import { parseTaydaTemplate } from "./template.ts"

export function measureFit(a: Assembly, set: PartSet): FitMeasurement[] {
  const base = context(a, set)
  const c = { ...base, fit: faceFit(base) }
  const bodies = a.bodies.map((b) => b.name)
  const scratch = path.join(path.dirname(a.step), "fit")
  const faceRefs = faceParts(c).map((p) => p.ref)
  const seatedPass = { name: "seated", moves: passMoves(c, bodies, {}), distances: [...lidPairs({ bodies }), ...seatedJackPairs(c, faceRefs), ...wallPairs(c, bodies)], probes: probes(c), segments: bossSegments(c) }
  const [seated, face, low] = measurePasses(a.step, [seatedPass, ...modePasses(c, bodies)], scratch)
  if (seated === undefined || face === undefined) throw new Error("the geometric pass returned fewer passes than asked for")
  requireBodies(bodies, seated)
  const cp = clearPass(c, bodies, seated)
  const clear = cp === null ? null : (measurePasses(a.step, [cp], path.join(scratch, "clear"))[0] ?? null)
  const c2 = check2(c)
  const rows = [
    ...refineCheck1(c, check1(c, seated), c2),
    ...ledJackClearance(c, seated),
    ...ledLeadRows(c, seated),
    ...wallRows(c, seated),
    ...bossRows(c, seated),
    ...panelRows(c),
    ...c2,
    ...check3(c),
    ...check4(c),
    ...check5(c),
    ...check6(c),
    ...modeRows(c, seated, face, low ?? null, clear),
    ...check7(c, seated),
    ...check8(c, seated),
  ]
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
    if (n !== 1 && !rows.some((r) => r.check === n)) throw new Error(`check ${n} produced no rows for part set ${set.name}: a check that measures nothing must say why, not vanish`)
  }
  return attachFindings(boardRows(c, proposeOnPads(c, rows)))
}

/** The rows judged, each control's mounting row given its verdict from its mode rows, and each own-hole wall row counted unless its owning check already fails on it. */
export function judgeFit(rows: readonly FitMeasurement[], rules: EnclosureRules): FitResult[] {
  return resolveOwned(resolveModes(judge(rows, rules)))
}

/**
 * Write the assembly as shown to `out`: every board-borne body at the face-part fit, each control at
 * the height `displayLifts` picks from the judged results. Returns the moves and, per control, why.
 */
export function writeBuildState(a: Assembly, set: PartSet, results: readonly FitResult[], out: string): { moves: Record<string, [number, number, number]>; shown: Record<string, { lift: number; why: string }> } {
  const base = context(a, set)
  const c = { ...base, fit: faceFit(base) }
  const shown = displayLifts(results)
  const moves = passMoves(c, a.bodies.map((b) => b.name), Object.fromEntries(Object.entries(shown).map(([r, v]) => [r, v.lift])))
  fs.mkdirSync(path.dirname(out), { recursive: true })
  const file = path.join(path.dirname(out), "build-state-moves.json")
  fs.writeFileSync(file, JSON.stringify(moves))
  const r = runCadJson("move_assembly.py", [a.step, file, out])
  if (typeof r !== "object" || r === null || !("step" in r) || r.step !== out) throw new Error("move_assembly.py did not report writing the build-state STEP; the script and tools/cad/fit-run.ts disagree")
  return { moves, shown }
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
    ...results.map((r) => `| ${r.check} | ${r.hole ?? ""} | ${cell(r.mode !== undefined ? `(mode row) ${r.subject}` : r.ownedBy !== undefined ? `(not counted: ${r.ownedBy}) ${r.subject}` : r.subject)} | ${r.measured_mm === null ? "" : `${r.measured_mm} ${r.unit}`} | ${r.limit_mm === null ? "" : Number(r.limit_mm.toFixed(3))} | ${r.verdict} | ${cell(r.limitSource)} | ${cell(r.note)} |`),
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
  console.log(resultsTable(judgeFit(measureFit(a, set), loadEnclosureRules())))
}

if (import.meta.main) main(process.argv.slice(2))
