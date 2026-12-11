/**
 * The runner's closing step (tools/pcb/run-closing.ts closingStep, the code tools/pcb/run-layout.ts runs after the
 * whole-board pass; rulings R34f, R34h; review I-1 and m-6). The engine step and the policy-held argv builder are passed
 * in, so every branch is driven here without the engine: no grid (summary never read), a refused summary (capped,
 * missing, not JSON: recorded and carried on, never thrown), nothing open, and the pass running with only the open nets
 * in scope and every other board net hands-off. Throwaway boards only; ZZ_* footprints resemble nothing this
 * repository designs.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import type { StepResult } from "../../tools/pcb/engine-invocations.ts"
import { closingStep, type ClosingDeps, type ClosingInputs } from "../../tools/pcb/run-closing.ts"
import { verdictOf } from "../../tools/pcb/run-checks.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const summary = (o: Readonly<Record<string, unknown>>): string => `Routing...\nJSON_SUMMARY_MIN: ${JSON.stringify(o)}\n`
const OPEN = summary({ failed_single: ["/B"], open_single: [], terminal_restores_broken: [], pad_pairs_open: { count: 2, nets: ["/GND", "/B"] } })
const CLEAN = summary({ failed_single: [], open_single: [], terminal_restores_broken: [], pad_pairs_open: { count: 0, nets: [] } })
const CAPPED = summary({ failed_single: [...Array.from({ length: 20 }, (_, i) => `/N${i}`), "+7 more"], open_single: [], terminal_restores_broken: [], pad_pairs_open: { count: 27, nets: [] } })

function board(dir: string): string {
  const file = path.join(dir, "routed.kicad_pcb")
  const pad = (n: string, x: number, net: string): string => `\t\t(pad "${n}" smd rect (at ${x} 0) (size 1 1) (layers "B.Cu") (net "${net}"))\n`
  fs.writeFileSync(file, `(kicad_pcb\n\t(version 20260206)\n\t(layers\n\t\t(0 "F.Cu" signal)\n\t\t(2 "B.Cu" signal)\n\t)\n` +
    `\t(footprint "ZZ_CLOSING_STEP"\n\t\t(layer "B.Cu")\n\t\t(at 10 10)\n\t\t(property "Reference" "U1" (at 0 0 0) (layer "B.SilkS"))\n` +
    `${pad("1", 0, "/A")}${pad("2", 2, "/B")}${pad("3", 4, "/GND")}${pad("4", 6, "/A")}${pad("5", 8, "/C[1]")}\t)\n)\n`)
  return file
}

function setUp(routeOutput: string, gridStep: string | null, exit = 0): {
  inputs: ClosingInputs; deps: ClosingDeps; calls: { name: string; argv: readonly string[] }[]; built: { nets: readonly string[]; extra: readonly string[] }[]
} {
  const dir = freshTempScratch("run-closing-")
  const routed = board(dir)
  const calls: { name: string; argv: readonly string[] }[] = []
  const built: { nets: readonly string[]; extra: readonly string[] }[] = []
  const deps: ClosingDeps = {
    argvFor: (input, output, nets, extra) => {
      built.push({ nets, extra })
      return ["python", "route.py", input, "--output", output, "--nets", ...nets, ...extra]
    },
    run: (name, argv, cwd, logDir): StepResult => {
      calls.push({ name, argv })
      const out = argv[argv.indexOf("--output") + 1]
      if (exit === 0 && out !== undefined) fs.copyFileSync(routed, out)
      return { name, argv, cwd, log: path.join(logDir, `${name}.log`), exit, output: CLEAN }
    },
  }
  const inputs: ClosingInputs = {
    routed, routeOutput, routeLog: path.join(dir, "route.log"), gridStep, steps: dir, cwd: dir, logDir: dir,
    template: { operation: "routing", label: "route the fixture nets" }, keepNote: null,
  }
  return { inputs, deps, calls, built }
}

test("no grid stated: NOT RUN, and the whole-board summary is never read - an unreadable one does not refuse (R34h)", () => {
  const { inputs, deps, calls } = setUp("Routing...\nJSON_SUMMARY_MIN: {\"truncat", null)
  const out = closingStep(inputs, deps)
  expect(out.step.deviation).toStartWith("NOT RUN: ")
  expect(out.step.deviation).toContain("R34h")
  expect([out.refused, out.stoppedAt, out.ran, out.board]).toEqual([null, null, null, inputs.routed])
  expect(calls).toEqual([])
})

test("a capped, missing or truncated summary REFUSES the closing pass by name; the run carries on and grades fail (I-1)", () => {
  for (const [log, reason] of [[CAPPED, /is capped/], ["Routing...\n", /printed no JSON_SUMMARY_MIN/], ["JSON_SUMMARY_MIN: {\"failed\": ", /is not JSON/]] as const) {
    const { inputs, deps, calls } = setUp(log, "0.05")
    const out = closingStep(inputs, deps)
    expect(out.step.deviation).toStartWith("REFUSED: ")
    expect(out.step.deviation).toMatch(reason)
    expect(out.refused ?? "").toMatch(reason)
    expect([out.stoppedAt, out.ran, out.board]).toEqual([null, null, inputs.routed])
    expect(calls).toEqual([])
    // run-layout passes `refused` to verdictOf: passing checks still grade "fail".
    expect(verdictOf([{ name: "drc-routed", status: "pass", detail: "" }], out.refused !== null)).toBe("fail")
  }
})

test("a closing scope that cannot be built (an open net not on the board) is REFUSED the same way, never thrown (n-3)", () => {
  const elsewhere = summary({ failed_single: ["/NOT_ON_BOARD"], open_single: [], terminal_restores_broken: [], pad_pairs_open: { count: 1, nets: [] } })
  const { inputs, deps, calls } = setUp(elsewhere, "0.05")
  const out = closingStep(inputs, deps)
  expect(out.step.deviation).toStartWith("REFUSED: ")
  expect(out.refused ?? "").toMatch(/not on the board it routed/)
  expect([out.stoppedAt, out.board]).toEqual([null, inputs.routed])
  expect(calls).toEqual([])
})

test("nothing open: NOT RUN, with the whole-board board carried on", () => {
  const { inputs, deps, calls } = setUp(CLEAN, "0.05")
  const out = closingStep(inputs, deps)
  expect(out.step.deviation).toStartWith("NOT RUN: the whole-board pass left no net open")
  expect([out.refused, out.board]).toEqual([null, inputs.routed])
  expect(calls).toEqual([])
})

test("open nets and a stated grid: the pass runs on the open nets alone, every other board net hands-off, at the grid (m-6)", () => {
  const { inputs, deps, calls, built } = setUp(OPEN, "0.05")
  const out = closingStep(inputs, deps)
  expect(built).toEqual([{ nets: ["/B", "/GND", "!/A", "!/C[[]1]"], extra: ["--grid-step", "0.05"] }])
  expect(calls.map((c) => c.name)).toEqual(["route-closing"])
  expect(out.board).toBe(path.join(inputs.steps, "routed-closing.kicad_pcb"))
  expect(out.ran?.project).toBe(path.join(inputs.steps, "routed-closing.kicad_pro"))
  expect([out.refused, out.stoppedAt]).toEqual([null, null])
  expect(out.step.deviation).toContain("the 2 net(s) the whole-board pass left open (/B, /GND")
})

test("a closing pass route.py fails stops the run there, as every other route step does", () => {
  const { inputs, deps } = setUp(OPEN, "0.05", 1)
  const out = closingStep(inputs, deps)
  expect(out.stoppedAt).toBe("route-closing: route.py exited 1")
  expect(out.board).toBe(inputs.routed)
})
