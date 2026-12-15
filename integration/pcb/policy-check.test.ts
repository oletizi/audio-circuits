/**
 * THE POLICY CHECK (`tools/pcb/policy-check.ts`, plan 2 Task 9, Review Focus 6): the grader run on a board, and the
 * approved placement policy's `acceptance_predicate` applied to what it reports. The predicate is read from the policy
 * file, clause by clause; a clause the check does not know refuses, so an amended policy is never half-applied.
 *
 * pt2399-core's own approved policy carries no `acceptance_predicate` (it predates the format), so the DRC-clean
 * control stages pt2399-core's placed fixture as a board directory (`./run-layout-fixture.ts`) and gives that copy's
 * policy the h7 Seed prototype's approved predicate, with ONE figure changed for this board: the rule count. h7's
 * resolved intent runs seven rules; pt2399-core's runs five (its floorplan-intent.json `what_this_file_does_not_check`:
 * "RESOLVED against a board, zone_containment runs too ... so five run"). That edit is to a test fixture in scratch.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { runDrc, verdictOf } from "../../tools/pcb/drc.ts"
import { acceptancePredicate, applyPredicate, policyHolds } from "../../tools/pcb/policy-check.ts"
import { stageRunBoard } from "../../tests/pcb/run-layout-fixture.ts"
import { movePart, sha256Of } from "../../tests/pcb/layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const H7_POLICY = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype/placement-policy.json")
const h7Policy = (): Record<string, unknown> => {
  const raw: unknown = JSON.parse(fs.readFileSync(H7_POLICY, "utf8"))
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error(`${H7_POLICY} is not an object`)
  return { ...raw }
}

/** h7's approved predicate with the rule count set to `rules` (see the module comment). */
function predicateFor(rules: number): unknown {
  const predicate: unknown = h7Policy()["acceptance_predicate"]
  const text = JSON.stringify(predicate)
  if (!text.includes("`rules_run` is less than 7")) throw new Error("the h7 predicate no longer reads '`rules_run` is less than 7'; re-read it before adapting it")
  return JSON.parse(text.split("`rules_run` is less than 7").join(`\`rules_run\` is less than ${rules}`))
}

function stagedWithPredicate(tag: string): string {
  const dir = path.join(freshTempScratch(`policy-${tag}-`), "board")
  stageRunBoard(dir)
  const file = path.join(dir, "placement-policy.json")
  const policy: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (typeof policy !== "object" || policy === null) throw new Error(`${file} is not an object`)
  fs.writeFileSync(file, `${JSON.stringify({ ...policy, acceptance_predicate: predicateFor(5) }, null, 2)}\n`)
  return dir
}

const SUMMARY = (fields: Record<string, unknown>): string => `some text\nJSON_SUMMARY: ${JSON.stringify(fields)}\n`

describe("the policy check", () => {
  test("a DRC-clean policy violation is refused", async () => {
    const config = loadPcbBoardConfig(stagedWithPredicate("decap"))
    const board = path.join(config.dir, "pt2399-core.kicad_pcb")
    const held = await policyHolds(board, config)
    expect(held.reasons).toEqual([])
    expect(held.status).toBe("pass")

    // C1, bound to U1 under the 10.0 mm decap rule, moved to the board's empty corner: KiCad's DRC is clean under the
    // unrouted policy, and the approved predicate rejects it.
    movePart(board, "C1", 40, 40, 0, "top")
    const drc = runDrc(board, { parity: "kicad", schematicPath: path.join(config.dir, "pt2399-core.kicad_sch") })
    expect(verdictOf(drc, { routed: false }).pass).toBe(true)
    const broken = await policyHolds(board, config)
    expect(broken.status).toBe("fail")
    expect(broken.reasons.join(" ")).toContain("errors")
    expect(broken.reasons.join(" ")).toContain("decap_distance")
  }, 120_000)

  test("a missing, malformed or incomplete grader report fails, never passes", () => {
    const predicate = acceptancePredicate({ acceptance_predicate: predicateFor(5) }, "test policy")
    const dir = freshTempScratch("policy-report-")
    const board = path.join(dir, "board.kicad_pcb")
    fs.writeFileSync(board, "(kicad_pcb)\n")
    const resolved = path.join(dir, "resolved-intent.json")
    fs.writeFileSync(resolved, JSON.stringify({ context: { resolved_against: { board_sha256: sha256Of(board) } } }))
    const good = { errors: 0, rules_run: 5 }
    expect(applyPredicate(predicate, { status: 0, output: SUMMARY(good) }, resolved, board).status).toBe("pass")

    const cases: readonly [string, { status: number | null; output: string }, string][] = [
      ["no summary line", { status: 0, output: "graded\n" }, "JSON_SUMMARY"],
      ["a summary that does not parse", { status: 0, output: "JSON_SUMMARY: {not json\n" }, "does not parse"],
      ["a summary missing errors", { status: 0, output: SUMMARY({ rules_run: 5 }) }, "errors"],
      ["a summary missing rules_run", { status: 0, output: SUMMARY({ errors: 0 }) }, "rules_run"],
      ["a grader crash", { status: 1, output: SUMMARY(good) }, "exit 1"],
      ["a grader that never ran", { status: null, output: "" }, "exit null"],
      ["fewer rules than the intent runs", { status: 0, output: SUMMARY({ errors: 0, rules_run: 4 }) }, "rules_run 4"],
    ]
    for (const [what, run, reason] of cases) {
      const result = applyPredicate(predicate, run, resolved, board)
      expect({ what, status: result.status }).toEqual({ what, status: "fail" })
      expect({ what, reason: result.reasons.join(" ").includes(reason) }).toEqual({ what, reason: true })
    }

    // A resolved intent from another board.
    fs.writeFileSync(resolved, JSON.stringify({ context: { resolved_against: { board_sha256: "0".repeat(64) } } }))
    const stale = applyPredicate(predicate, { status: 0, output: SUMMARY(good) }, resolved, board)
    expect(stale.status).toBe("fail")
    expect(stale.reasons.join(" ")).toContain("board_sha256")
  })

  test("a policy with no predicate, or a clause the check does not know, refuses", () => {
    expect(() => acceptancePredicate({ operations: {} }, "pt2399-core's policy")).toThrow("acceptance_predicate")
    const predicate: unknown = predicateFor(5)
    if (typeof predicate !== "object" || predicate === null) throw new Error("no predicate")
    const rejected: unknown = Reflect.get(predicate, "rejected_if")
    if (!Array.isArray(rejected)) throw new Error("no rejected_if")
    const amended = { ...predicate, rejected_if: [...rejected, { when: "the board is blue", why: "test" }] }
    expect(() => acceptancePredicate({ acceptance_predicate: amended }, "test policy")).toThrow("the board is blue")
  })

  test("the h7 Seed prototype's approved predicate is read clause by clause", () => {
    const predicate = acceptancePredicate(h7Policy(), H7_POLICY)
    expect(predicate.minRulesRun).toBe(7)
    expect(predicate.maxErrors).toBe(0)
    expect(predicate.exits).toEqual([0, 4])
    expect(predicate.requiredFields).toEqual(["rules_run", "errors"])
    expect(predicate.boardBound).toBe(true)
  })
})
