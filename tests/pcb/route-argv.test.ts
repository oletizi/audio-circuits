/**
 * Every route.py argv the runner builds carries the route policy's literal required flags (G371: `--via-cost 1500` on
 * every route invocation, `tools/pcb/route-argv.ts`), and an argv that misses one or states another value is refused,
 * as `place`'s `--clearance` is (`tools/pcb/run-stage.ts`). Throwaway policies, and the stack's own policy read only.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { checkArgv, operationPolicy } from "../../tools/pcb/policy-flags.ts"
import { literalRouteFlags, routeArgv } from "../../tools/pcb/route-argv.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const PREFIX = ["python", "py_router/route.py", "in.kicad_pcb", "--output", "out.kicad_pcb"]
const STACK_POLICY = path.resolve(import.meta.dir, "../../drafted/h7-seed-stack/layout-criteria/placement-policy.json")

function policy(required: readonly Readonly<Record<string, string>>[]): string {
  const file = path.join(freshTempScratch("route-argv-"), "policy.json")
  fs.writeFileSync(file, JSON.stringify({
    operations: { route: { required, allowed: [{ flag: "--nets" }, { flag: "--output" }, { flag: "--no-fix-drc-settings" }, { flag: "--grid-step", value: "0.05" }] } },
  }))
  return file
}

const VIA = policy([{ flag: "--fab-overrides", value: "floor.txt" }, { flag: "--via-cost", value: "1500" }])

test("the policy's literal required flags are appended to every route argv; a prose value is not", () => {
  expect(literalRouteFlags(VIA, "zz")).toEqual(["--via-cost", "1500"])
  const argv = routeArgv(VIA, "zz", PREFIX, ["*"], "floor.txt", ["--no-fix-drc-settings"], ["--grid-step", "0.05"])
  expect(argv).toEqual([...PREFIX, "--nets", "*", "--fab-overrides", "floor.txt", "--via-cost", "1500", "--no-fix-drc-settings", "--grid-step", "0.05"])
  const none = policy([{ flag: "--fab-overrides", value: "floor.txt" }])
  expect(literalRouteFlags(none, "zz")).toEqual([])
  expect(routeArgv(none, "zz", PREFIX, ["/A"], "floor.txt", [], [])).toEqual([...PREFIX, "--nets", "/A", "--fab-overrides", "floor.txt"])
})

test("an argv missing --via-cost, or at 600, is refused; at 1500 it holds", () => {
  const route = operationPolicy(VIA, "route")
  const base = ["in.kicad_pcb", "--output", "o", "--nets", "*", "--fab-overrides", "floor.txt"]
  expect(() => checkArgv(route, base, VIA, true)).toThrow(/--via-cost is required and missing/)
  expect(() => checkArgv(route, [...base, "--via-cost", "600"], VIA, true)).toThrow(/--via-cost 600: the policy requires --via-cost 1500/)
  expect(() => checkArgv(route, [...base, "--via-cost", "1500"], VIA, true)).not.toThrow()
})

test("the stack's policy puts --via-cost 1500 on every route the runner builds", () => {
  expect(literalRouteFlags(STACK_POLICY, "h7-seed-stack-bypass")).toEqual(["--via-cost", "1500"])
  expect(routeArgv(STACK_POLICY, "h7-seed-stack-bypass", PREFIX, ["*"], "drafted/h7-seed-stack/layout-criteria/route-fab-floor.txt", [], []).join(" ")).toContain("--via-cost 1500")
})
