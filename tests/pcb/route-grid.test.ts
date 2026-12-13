/**
 * The fine-pitch pass's grid step (tools/pcb/route-order.ts finePassGridStep, CR-BENCH-ROUTE-GRID, G338): read from the
 * approved policy's route.allowed `--grid-step` entry, never defaulted; and an allowed flag stated at a literal number
 * is allowed at that number only (tools/pcb/policy-flags.ts argvProblems). Throwaway policy files only.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { argvProblems, operationPolicy } from "../../tools/pcb/policy-flags.ts"
import { finePassGridStep, GRID_STEP_FLAG } from "../../tools/pcb/route-order.ts"

const REPO = path.resolve(import.meta.dir, "../..")

function withPolicy(allowed: readonly Readonly<Record<string, string>>[], body: (policy: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "route-grid-"))
  try {
    const policy = path.join(dir, "placement-policy.json")
    const route = { required: [{ flag: "--fab-overrides", value: "floor.txt", reason: "r" }], allowed: [{ flag: "--nets", reason: "r" }, ...allowed], forbidden: [] }
    fs.writeFileSync(policy, JSON.stringify({ operations: { route } }))
    body(policy)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test("the step is the policy's literal value; a policy that lists no --grid-step gets none", () => {
  withPolicy([{ flag: GRID_STEP_FLAG, value: "0.05", reason: "r" }], (policy) => expect(finePassGridStep(policy)).toBe("0.05"))
  withPolicy([], (policy) => expect(finePassGridStep(policy)).toBeNull())
})

test("a --grid-step entry without one positive literal value is refused by name, never defaulted", () => {
  withPolicy([{ flag: GRID_STEP_FLAG, reason: "r" }], (policy) => expect(() => finePassGridStep(policy)).toThrow(/without exactly one positive literal "value"/))
  withPolicy([{ flag: GRID_STEP_FLAG, value: "on the fine-pitch pass", reason: "r" }], (policy) => expect(() => finePassGridStep(policy)).toThrow(/does not default it/))
  withPolicy([{ flag: GRID_STEP_FLAG, value: "0", reason: "r" }], (policy) => expect(() => finePassGridStep(policy)).toThrow(/positive literal/))
  withPolicy(
    [{ flag: GRID_STEP_FLAG, value: "0.05", reason: "r" }, { flag: GRID_STEP_FLAG, value: "0.025", reason: "r" }],
    (policy) => expect(() => finePassGridStep(policy)).toThrow(/exactly one/),
  )
})

test("an allowed flag stated at a literal number is allowed at that number only; a prose value still gates nothing", () => {
  withPolicy([{ flag: GRID_STEP_FLAG, value: "0.05", reason: "r" }, { flag: "--output", value: "the run's own path", reason: "r" }], (policy) => {
    const route = operationPolicy(policy, "route")
    expect(argvProblems(route, ["--nets", "*", "--fab-overrides", "floor.txt", GRID_STEP_FLAG, "0.05"], true)).toEqual([])
    expect(argvProblems(route, ["--nets", "*", "--fab-overrides", "floor.txt", GRID_STEP_FLAG, "0.025"], true)).toEqual([
      `${GRID_STEP_FLAG} 0.025: the policy allows ${GRID_STEP_FLAG} only at 0.05`,
    ])
    expect(argvProblems(route, ["--fab-overrides", "floor.txt", GRID_STEP_FLAG], true)).toEqual([
      `${GRID_STEP_FLAG} undefined: the policy allows ${GRID_STEP_FLAG} only at 0.05`,
    ])
    expect(argvProblems(route, ["--fab-overrides", "floor.txt", "--output", "x.kicad_pcb"], true)).toEqual([])
  })
})

test("the bench's approved policy states the fine-pitch grid; the box's states none, so a box run is unchanged", () => {
  expect(finePassGridStep(path.join(REPO, "drafted/h7-seed-bench/h7-seed-bench/placement-policy.json"))).toBe("0.05")
  expect(finePassGridStep(path.join(REPO, "drafted/h7-seed-prototype/h7-seed-prototype/placement-policy.json"))).toBeNull()
})
