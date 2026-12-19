/**
 * G376: a board's own route flags in a policy shared by several boards (`operations.route.per_board.<basename>`,
 * `tools/pcb/route-argv.ts`). The seed board alone routes at --via-cost 15000 on every pass and --grid-step 0.05 on its
 * whole-board pass; every other board's argv is unchanged; every argv is still held to the policy, the override's
 * literal the only value allowed for its board; a malformed override, or one naming no board of the policy, is refused
 * by name. Throwaway policies and board directories, and the repository's own policies read only.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { checkArgv } from "../../tools/pcb/policy-flags.ts"
import { effectiveRouteFlags, routeArgv, routePolicyFor, wholeBoardRouteFlags } from "../../tools/pcb/route-argv.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { preflightPolicyChecks } from "../../tools/pcb/policy-preflight.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")
const PREFIX = ["python", "py_router/route.py", "in.kicad_pcb", "--output", "out.kicad_pcb"]
const ALLOWED = [{ flag: "--nets" }, { flag: "--output" }, { flag: "--no-fix-drc-settings" }, { flag: "--grid-step", value: "0.05" }]
const REQUIRED = [{ flag: "--fab-overrides", value: "floor.txt" }, { flag: "--via-cost", value: "1500" }]
const SEED = { required: [{ flag: "--via-cost", value: "15000", reason: "G376" }], whole_board: [{ flag: "--grid-step", value: "0.05", reason: "G376" }] }

/** A stack: `criteria/policy.json` shared by boards `a` and `b`, each a directory whose pcb-board.json names it. */
function stack(perBoard: unknown): string {
  const root = freshTempScratch("route-per-board-")
  fs.mkdirSync(path.join(root, "criteria"))
  const file = path.join(root, "criteria", "policy.json")
  fs.writeFileSync(file, JSON.stringify({ operations: { route: { required: REQUIRED, allowed: ALLOWED, ...(perBoard === undefined ? {} : { per_board: perBoard }) } } }))
  for (const b of ["a", "b"]) {
    fs.mkdirSync(path.join(root, b))
    fs.writeFileSync(path.join(root, b, "pcb-board.json"), JSON.stringify({ basename: b, fabFloor: "f.txt", projectLibraries: {}, policy: "../criteria/policy.json" }))
  }
  return file
}

const argv = (policy: string, board: string, extra: readonly string[]): string[] => routeArgv(policy, board, PREFIX, ["*"], "floor.txt", ["--no-fix-drc-settings"], extra)

test("the overridden board carries its via cost on every pass and its grid on the whole-board pass; the other is unchanged", () => {
  const p = stack({ a: SEED })
  const whole = argv(p, "a", wholeBoardRouteFlags(p, "a"))
  expect(whole).toEqual([...PREFIX, "--nets", "*", "--fab-overrides", "floor.txt", "--via-cost", "15000", "--no-fix-drc-settings", "--grid-step", "0.05"])
  const closing = argv(p, "a", ["--grid-step", "0.05"])
  expect(closing.filter((t) => t === "--grid-step")).toHaveLength(1)
  expect(closing.slice(closing.indexOf("--via-cost"), closing.indexOf("--via-cost") + 2)).toEqual(["--via-cost", "15000"])
  expect(wholeBoardRouteFlags(p, "b")).toEqual([])
  expect(argv(p, "b", wholeBoardRouteFlags(p, "b"))).toEqual([...PREFIX, "--nets", "*", "--fab-overrides", "floor.txt", "--via-cost", "1500", "--no-fix-drc-settings"])
  expect(effectiveRouteFlags(p, "a")).toEqual({ board: "a", perBoard: true, required: ["--via-cost", "15000"], wholeBoard: ["--grid-step", "0.05"] })
  expect(effectiveRouteFlags(p, "b")).toEqual({ board: "b", perBoard: false, required: ["--via-cost", "1500"], wholeBoard: [] })
})

test("the override's literal is the only value allowed for its board, and the shared one stays the only one for the rest", () => {
  const p = stack({ a: SEED })
  const base = ["in", "--output", "o", "--nets", "*", "--fab-overrides", "floor.txt"]
  expect(() => checkArgv(routePolicyFor(p, "a"), [...base, "--via-cost", "1500"], p, true)).toThrow(/--via-cost 1500: the policy requires --via-cost 15000/)
  expect(() => checkArgv(routePolicyFor(p, "b"), [...base, "--via-cost", "15000"], p, true)).toThrow(/--via-cost 15000: the policy requires --via-cost 1500/)
})

test("a malformed override, or one naming no board of the policy, is refused by name", () => {
  expect(() => routePolicyFor(stack({ c: SEED }), "a")).toThrow(/per_board names "c", which is not a board of this policy \(a, b\)/)
  expect(() => routePolicyFor(stack([]), "a")).toThrow(/per_board must be an object/)
  expect(() => routePolicyFor(stack({ a: { ...SEED, allowed: [] } }), "a")).toThrow(/per_board.a: unknown key "allowed"/)
  expect(() => routePolicyFor(stack({ a: { required: [{ flag: "--via-cost", value: "high" }] } }), "a")).toThrow(/per_board.a.required\[0\]: --via-cost must state a literal number/)
  expect(() => routePolicyFor(stack({ a: { required: [{ flag: "--grid-step", value: "0.05" }] } }), "a")).toThrow(/per_board.a.required\[0\]: --grid-step is not a required flag of route/)
  expect(() => routePolicyFor(stack({ a: { whole_board: [{ flag: "--grid-step", value: "0.1" }] } }), "a")).toThrow(/per_board.a.whole_board\[0\]: --grid-step 0.1 is not allowed by route: .*only at 0.05/)
  expect(() => routePolicyFor(stack({ a: { whole_board: [{ flag: "--layers", value: "2" }] } }), "a")).toThrow(/--layers 2 is not allowed by route/)
})

test("the bench's and pt2399-core's argv are unchanged; of the stack, only a board the policy overrides changes", () => {
  for (const [policy, board] of [["drafted/h7-seed-bench/h7-seed-bench/placement-policy.json", "h7-seed-bench"], ["circuits/pt2399-core/placement-policy.json", "pt2399-core"]] as const) {
    expect(effectiveRouteFlags(path.join(REPO, policy), board)).toMatchObject({ perBoard: false, wholeBoard: [] })
  }
  const stackPolicy = path.join(REPO, "drafted/h7-seed-stack/layout-criteria/placement-policy.json")
  for (const b of ["power", "bypass", "audio-in", "audio-out"]) {
    expect(effectiveRouteFlags(stackPolicy, `h7-seed-stack-${b}`)).toEqual({ board: `h7-seed-stack-${b}`, perBoard: false, required: ["--via-cost", "1500"], wholeBoard: [] })
  }
  // G376 (d06abaf7): the seed board, 15000 on every pass and the 0.05 grid on its whole-board pass.
  expect(effectiveRouteFlags(stackPolicy, "h7-seed-stack-seed")).toEqual({ board: "h7-seed-stack-seed", perBoard: true, required: ["--via-cost", "15000"], wholeBoard: ["--grid-step", "0.05"] })
  // G378: the io board, as a trial, with G376's settings.
  expect(effectiveRouteFlags(stackPolicy, "h7-seed-stack-io")).toEqual({ board: "h7-seed-stack-io", perBoard: true, required: ["--via-cost", "15000"], wholeBoard: ["--grid-step", "0.05"] })
})

test("a malformed per-board entry refuses the run at preflight, before anything is placed", () => {
  const bad = stack({ c: SEED })
  expect(() => preflightPolicyChecks(loadPcbBoardConfig(path.join(path.dirname(path.dirname(bad)), "a")))).toThrow(/per_board names "c"/)
  const good = stack({ a: SEED })
  expect(() => preflightPolicyChecks(loadPcbBoardConfig(path.join(path.dirname(path.dirname(good)), "b")))).not.toThrow()
})
