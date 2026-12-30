/**
 * A board's NAMED required rules in a shared policy (`acceptance_predicate.rules_required_per_board.<basename>`,
 * `tools/pcb/required-rules.ts`): the shared rule count cannot tell the io and seed boards' zone_exclusive from any
 * other seventh rule, so each board may name rules its grade must have run. The names are read from the grader's own
 * `--json` findings (`rules_run`, a list of names), and a board whose grade did not run one fails the policy check.
 * Malformed entries, and a key that is no board of the policy, are refused by name. Throwaway files only.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { requiredRulesFor, requiredRulesHeld } from "../../tools/pcb/required-rules.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

/** A shared policy in `criteria/` used by boards `a` and `b`, with `entry` as its rules_required_per_board. */
function stack(entry: unknown): string {
  const root = freshTempScratch("required-rules-")
  fs.mkdirSync(path.join(root, "criteria"))
  const file = path.join(root, "criteria", "policy.json")
  fs.writeFileSync(file, JSON.stringify({ acceptance_predicate: { rejected_if: [], ...(entry === undefined ? {} : { rules_required_per_board: entry }) } }))
  for (const b of ["a", "b"]) {
    fs.mkdirSync(path.join(root, b))
    fs.writeFileSync(path.join(root, b, "pcb-board.json"), JSON.stringify({ basename: b, policy: "../criteria/policy.json" }))
  }
  return file
}

test("a board's named rules are read; a board not named, or a policy with no entry, requires none", () => {
  const p = stack({ a: ["zone_exclusive"] })
  expect(requiredRulesFor(p, "a")).toEqual(["zone_exclusive"])
  expect(requiredRulesFor(p, "b")).toEqual([])
  expect(requiredRulesFor(stack(undefined), "a")).toEqual([])
})

test("malformed entries and unknown boards are refused by name", () => {
  expect(() => requiredRulesFor(stack({ c: ["zone_exclusive"] }), "a")).toThrow(/rules_required_per_board names "c", which is not a board of this policy \(a, b\)/)
  expect(() => requiredRulesFor(stack([]), "a")).toThrow(/rules_required_per_board must be an object/)
  expect(() => requiredRulesFor(stack({ a: "zone_exclusive" }), "a")).toThrow(/rules_required_per_board.a must be a non-empty list of rule names/)
  expect(() => requiredRulesFor(stack({ a: [] }), "a")).toThrow(/non-empty list/)
  expect(() => requiredRulesFor(stack({ a: [""] }), "a")).toThrow(/rules_required_per_board.a\[0\] is not a rule name/)
  expect(() => requiredRulesFor(stack({ a: ["zone_exclusive", "zone_exclusive"] }), "a")).toThrow(/names zone_exclusive twice/)
})

test("the grade's findings must list every named rule as run; a missing or unreadable report fails, never passes", () => {
  const dir = freshTempScratch("required-rules-")
  const findings = path.join(dir, "findings.json")
  fs.writeFileSync(findings, JSON.stringify({ rules_run: ["zone_containment", "zone_side", "zone_exclusive", "keepout"], rules_skipped: {} }))
  expect(requiredRulesHeld(["zone_exclusive"], findings)).toEqual([])
  expect(requiredRulesHeld([], path.join(dir, "absent.json"))).toEqual([])
  fs.writeFileSync(findings, JSON.stringify({ rules_run: ["zone_containment", "zone_side", "keepout"], rules_skipped: { zone_exclusive: "no block is exclusive" } }))
  expect(requiredRulesHeld(["zone_exclusive"], findings)).toEqual(["the grade did not run zone_exclusive, which the policy requires on this board (skipped: no block is exclusive)"])
  expect(requiredRulesHeld(["zone_exclusive"], path.join(dir, "absent.json"))[0]).toMatch(/no grader findings at .*absent.json/)
  fs.writeFileSync(findings, JSON.stringify({ rules_run: 7 }))
  expect(requiredRulesHeld(["zone_exclusive"], findings)[0]).toMatch(/carry no rules_run list of names/)
})
