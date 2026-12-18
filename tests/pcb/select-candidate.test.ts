/**
 * G371's candidate selection (`tools/pcb/select-candidate.ts`) and the via count each run records (`runVias`): among a
 * board's runs whose verdict is pass, the fewest vias, the tie broken as the policy's candidate_selection.tie_break
 * says; every refusal named. Throwaway board directories with hand-written run.json files and a minimal policy; no
 * engine and no KiCad.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { runVias, selectCandidate, SELECTION_FILE, tieBreakOf } from "../../tools/pcb/select-candidate.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const TIE = "PROPOSED by the drafter, not the owner's, needing his acceptance: among passing candidates with the same fewest via count, the one with the lowest seed. A tie-break by seed carries no judgement of the layouts; it only makes the choice reproducible."

interface Run { readonly seed: number; readonly verdict: string; readonly vias?: number | null }

function board(runs: readonly Run[], selection: unknown = { tie_break: TIE }): string {
  const dir = freshTempScratch("select-candidate-")
  fs.writeFileSync(path.join(dir, "policy.json"), JSON.stringify({ candidate_selection: selection }))
  fs.writeFileSync(path.join(dir, "pcb-board.json"), JSON.stringify({ basename: "zz", fabFloor: "f.txt", projectLibraries: {}, policy: "policy.json" }))
  for (const r of runs) {
    fs.mkdirSync(path.join(dir, "runs", String(r.seed)), { recursive: true })
    const { seed, verdict, vias } = r
    fs.writeFileSync(path.join(dir, "runs", String(seed), "run.json"), JSON.stringify({ seed, verdict, ...(vias === undefined ? {} : { vias }) }))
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
