/**
 * G371's candidate selection (`tools/pcb/select-candidate.ts`) and the via count each run records (`runVias`): among a
 * board's runs whose verdict is pass, the fewest vias, the tie broken as the policy's candidate_selection.tie_break
 * says; every refusal named. Throwaway board directories with hand-written run.json files and a minimal policy; no
 * engine and no KiCad.
 */
import { afterAll, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { runVias, selectCandidate, SELECTION_FILE, tieBreakOf } from "../../tools/pcb/select-candidate.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const TIE = "PROPOSED by the drafter, not the owner's, needing his acceptance: among passing candidates with the same fewest via count, the one with the lowest seed. A tie-break by seed carries no judgement of the layouts; it only makes the choice reproducible."

/** A run as its run.json records it; `approval` and `engine` default to the board's current binding and "E1". */
interface Run { readonly seed: number; readonly verdict: string; readonly vias?: number | null; readonly approval?: string; readonly engine?: string; readonly keepouts?: unknown }

const U2 = { reference: "U2", layer: "F.Cu", keepPadRowOpen: false, source: "G373" }
const drawn = (decl: unknown): unknown => [{ name: "route keepout: U2 F.Cu (G373)", decl, polygon: [[0, 0], [1, 0], [1, 1]] }]

const sha = (file: string): string => createHash("sha256").update(fs.readFileSync(file)).digest("hex")

function board(runs: readonly Run[], selection: unknown = { tie_break: TIE }): string {
  const dir = freshTempScratch("select-candidate-")
  fs.writeFileSync(path.join(dir, "policy.json"), JSON.stringify({ candidate_selection: selection }))
  for (const f of ["intent.json", "rules.json", "f.txt"]) fs.writeFileSync(path.join(dir, f), `${f}\n`)
  fs.writeFileSync(path.join(dir, "pcb-board.json"), JSON.stringify({ basename: "zz", fabFloor: "f.txt", projectLibraries: {}, policy: "policy.json", intent: "intent.json", rules: "rules.json" }))
  const rows = ["intent.json", "rules.json", "policy.json", "f.txt"].map((f) => `| ${f} | \`${sha(path.join(dir, f))}\` |`)
  fs.writeFileSync(path.join(dir, "APPROVAL.md"), `# approval\n\n| file | sha256 |\n| --- | --- |\n${rows.join("\n")}\n`)
  const current = sha(path.join(dir, "APPROVAL.md"))
  for (const r of runs) {
    fs.mkdirSync(path.join(dir, "runs", String(r.seed)), { recursive: true })
    const { seed, verdict, vias } = r
    const keepouts = r.keepouts === undefined ? { routeKeepouts: [] } : r.keepouts === "absent" ? {} : { routeKeepouts: r.keepouts }
    const record = { seed, verdict, engineCommit: r.engine ?? "E1", approval: { sha256: r.approval ?? current }, ...keepouts, ...(vias === undefined ? {} : { vias }) }
    fs.writeFileSync(path.join(dir, "runs", String(seed), "run.json"), JSON.stringify(record))
  }
  return dir
}

test("the fewest vias among the passing runs is chosen; failing runs are listed apart, whatever their count", () => {
  const dir = board([{ seed: 1, verdict: "pass", vias: 12 }, { seed: 2, verdict: "fail", vias: 0 }, { seed: 3, verdict: "pass", vias: 4 }, { seed: 4, verdict: "incomplete", vias: 1 }])
  const s = selectCandidate(dir)
  expect(s.selected).toEqual({ seed: 3, vias: 4 })
  expect(s.passing).toEqual([{ seed: 1, vias: 12 }, { seed: 3, vias: 4 }])
  expect(s.notPassing).toEqual([{ seed: 2, verdict: "fail", vias: 0 }, { seed: 4, verdict: "incomplete", vias: 1 }])
  const written: unknown = JSON.parse(fs.readFileSync(path.join(dir, "runs", SELECTION_FILE), "utf8"))
  expect(written).toMatchObject({ selected: { seed: 3, vias: 4 } })
  // the binding the runs were made under, and every considered run.json's sha256
  expect(s.binding).toEqual({ approvalSha256: sha(path.join(dir, "APPROVAL.md")), engineCommit: "E1", routeKeepouts: [] })
  expect(s.runRecords).toEqual([1, 2, 3, 4].map((seed) => ({ seed, sha256: sha(path.join(dir, "runs", String(seed), "run.json")) })))
  expect(written).toMatchObject({ binding: s.binding, runRecords: s.runRecords })
})

test("candidates made under different bindings are refused, each seed and its value named", () => {
  const two = board([{ seed: 1, verdict: "pass", vias: 2 }, { seed: 2, verdict: "pass", vias: 1, engine: "E2" }])
  expect(() => selectCandidate(two)).toThrow(/passing runs were made by different engines: seed 1 E1, seed 2 E2/)
  const other = "a".repeat(64)
  const mixed = board([{ seed: 1, verdict: "pass", vias: 2 }, { seed: 3, verdict: "pass", vias: 1, approval: other }])
  expect(() => selectCandidate(mixed)).toThrow(new RegExp(`seed 3 ${other}`))
  // all alike, but not the board's current approval
  const old = board([{ seed: 1, verdict: "pass", vias: 2, approval: other }, { seed: 2, verdict: "pass", vias: 1, approval: other }])
  expect(() => selectCandidate(old)).toThrow(/not the board's current APPROVAL.md .*seed 1 a{64}, seed 2 a{64}/)
  // a failing run under another binding is not a candidate and does not refuse
  expect(selectCandidate(board([{ seed: 1, verdict: "pass", vias: 2 }, { seed: 2, verdict: "fail", vias: 0, engine: "E9" }])).selected).toEqual({ seed: 1, vias: 2 })
})

test("candidates whose drawn keep-outs differ, or are not the board's current declaration, are refused (routeKeepouts is not bound by APPROVAL.md)", () => {
  const mixed = board([{ seed: 1, verdict: "pass", vias: 2 }, { seed: 2, verdict: "pass", vias: 1, keepouts: drawn(U2) }])
  expect(() => selectCandidate(mixed)).toThrow(/passing runs drew different route keep-outs: seed 1 \[\], seed 2 \[\{"reference":"U2"/)
  const notNow = board([{ seed: 1, verdict: "pass", vias: 2, keepouts: drawn(U2) }])
  expect(() => selectCandidate(notNow)).toThrow(/not the board's current routeKeepouts \(\[\]\)/)
  expect(() => selectCandidate(board([{ seed: 1, verdict: "pass", vias: 2, keepouts: "absent" }]))).toThrow(/seed 1 none recorded/)
})

test("a stale APPROVAL.md refuses the selection", () => {
  const dir = board([{ seed: 1, verdict: "pass", vias: 2 }])
  fs.appendFileSync(path.join(dir, "rules.json"), "changed\n")
  expect(() => selectCandidate(dir)).toThrow(/the approval is stale/)
})

test("a refusal removes an earlier selection, so none is left standing", () => {
  const dir = board([{ seed: 1, verdict: "pass", vias: 2 }])
  selectCandidate(dir)
  const file = path.join(dir, "runs", SELECTION_FILE)
  expect(fs.existsSync(file)).toBe(true)
  fs.writeFileSync(path.join(dir, "runs", "1", "run.json"), JSON.stringify({ seed: 1, verdict: "fail", engineCommit: "E1", approval: { sha256: sha(path.join(dir, "APPROVAL.md")) }, vias: 2 }))
  expect(() => selectCandidate(dir)).toThrow(/no run passed/)
  expect(fs.existsSync(file)).toBe(false)
})

test("a tie goes to the lowest seed, as the policy's tie_break says", () => {
  const stack: unknown = JSON.parse(fs.readFileSync(path.resolve(import.meta.dir, "../../drafted/h7-seed-stack/layout-criteria/placement-policy.json"), "utf8"))
  expect(tieBreakOf(typeof stack === "object" && stack !== null ? Reflect.get(Reflect.get(stack, "candidate_selection"), "tie_break") : undefined)).toBe("lowest-seed")
  const s = selectCandidate(board([{ seed: 7, verdict: "pass", vias: 3 }, { seed: 2, verdict: "pass", vias: 3 }, { seed: 5, verdict: "pass", vias: 9 }]))
  expect(s.selected).toEqual({ seed: 2, vias: 3 })
})

test("refusals: no tie_break, an unread tie_break, a passing run with no via count, no passing run, no runs", () => {
  const runs: readonly Run[] = [{ seed: 1, verdict: "pass", vias: 2 }]
  expect(() => selectCandidate(board(runs, {}))).toThrow(/candidate_selection.tie_break/)
  expect(() => selectCandidate(board(runs, null))).toThrow(/candidate_selection/)
  expect(() => tieBreakOf("the one the owner likes best")).toThrow(/does not recognise/)
  expect(() => selectCandidate(board([{ seed: 1, verdict: "pass" }]))).toThrow(/seed 1 passed and its run.json records no via count/)
  expect(() => selectCandidate(board([{ seed: 1, verdict: "pass", vias: null }]))).toThrow(/seed 1 passed and its run.json records no via count/)
  const none = board([{ seed: 1, verdict: "fail", vias: 0 }])
  expect(() => selectCandidate(none)).toThrow(/no run passed every check, so nothing is selected: seed 1 fail/)
  expect(fs.existsSync(path.join(none, "runs", SELECTION_FILE))).toBe(false)
  expect(() => selectCandidate(board([]))).toThrow(/no run.json under/)
})

test("a run's via count is the final board's vias; with no final board it is null and says why", () => {
  const dir = freshTempScratch("select-candidate-")
  const final = path.join(dir, "final.kicad_pcb")
  const via = (x: number): string => `\t(via\n\t\t(at ${x} 0)\n\t\t(size 0.8)\n\t\t(drill 0.4)\n\t\t(layers "F.Cu" "B.Cu")\n\t\t(net 1)\n\t)\n`
  fs.writeFileSync(final, `(kicad_pcb\n\t(version 20260206)\n${via(1)}${via(2)}${via(3)})\n`)
  expect(runVias(final, null)).toEqual({ vias: 3, viasNote: `counted on ${final} (tools/pcb/routed-survey.ts copperGeometry, vias.vias)` })
  expect(runVias(null, "route: route.py exited 1")).toEqual({ vias: null, viasNote: "no final board: the run stopped at route: route.py exited 1" })
})
