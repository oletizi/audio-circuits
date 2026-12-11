/**
 * The runner's closing step (tools/pcb/run-closing.ts closingStep, the code tools/pcb/run-layout.ts runs after the
 * whole-board pass; rulings R34f, R34h, R36; review I-1 and m-6). The engine step, the policy-held argv builder and the
 * open-net source (KiCad DRC on the whole-board pass's board, tools/pcb/closing-scope.ts) are passed in, so every
 * branch is driven here without the engine or KiCad: no grid (the scope never read), MORE OPEN NETS THAN route.py's
 * 20-name cap (the pass runs on all of them, R36), a refused scope (recorded and carried on, never thrown), nothing
 * open, and the pass running with only the open nets in scope and every other board net hands-off. Throwaway boards
 * only; ZZ_* footprints resemble nothing this repository designs.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import type { StepResult } from "../../tools/pcb/engine-invocations.ts"
import type { ClosingScope } from "../../tools/pcb/closing-scope.ts"
import { closingStep, SCOPE_STEP, type ClosingDeps, type ClosingInputs } from "../../tools/pcb/run-closing.ts"
import { verdictOf } from "../../tools/pcb/run-checks.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const MANY = Array.from({ length: 27 }, (_, i) => `/N${String(i).padStart(2, "0")}`)

function board(dir: string): string {
  const file = path.join(dir, "routed.kicad_pcb")
  const pad = (n: string, x: number, net: string): string => `\t\t(pad "${n}" smd rect (at ${x} 0) (size 1 1) (layers "B.Cu") (net "${net}"))\n`
  const nets = ["/A", "/B", "/GND", "/A", "/C[1]", ...MANY]
  fs.writeFileSync(file, `(kicad_pcb\n\t(version 20260206)\n\t(layers\n\t\t(0 "F.Cu" signal)\n\t\t(2 "B.Cu" signal)\n\t)\n` +
    `\t(footprint "ZZ_CLOSING_STEP"\n\t\t(layer "B.Cu")\n\t\t(at 10 10)\n\t\t(property "Reference" "U1" (at 0 0 0) (layer "B.SilkS"))\n` +
    `${nets.map((net, i) => pad(String(i + 1), i * 2, net)).join("")}\t)\n)\n`)
  return file
}

type Source = (routed: string, allNets: readonly string[]) => ClosingScope

/** What the fake route.py writes: its output board (a copy of its input, or a changed one) and, as route.py does, its project. */
interface Writes { readonly changed: boolean; readonly project: boolean }
const NORMAL: Writes = { changed: false, project: true }

function setUp(source: Source, gridStep: string | null, exit = 0, writes: Writes = NORMAL): {
  inputs: ClosingInputs; deps: ClosingDeps; calls: { name: string; argv: readonly string[] }[]; built: { nets: readonly string[]; extra: readonly string[] }[]; asked: string[]
} {
  const dir = freshTempScratch("run-closing-")
  const routed = board(dir)
  const calls: { name: string; argv: readonly string[] }[] = []
  const built: { nets: readonly string[]; extra: readonly string[] }[] = []
  const asked: string[] = []
  const deps: ClosingDeps = {
    argvFor: (input, output, nets, extra) => {
      built.push({ nets, extra })
      return ["python", "route.py", input, "--output", output, "--nets", ...nets, ...extra]
    },
    run: (name, argv, cwd, logDir): StepResult => {
      calls.push({ name, argv })
      const out = argv[argv.indexOf("--output") + 1]
      if (exit === 0 && out !== undefined) {
        fs.copyFileSync(routed, out)
        if (writes.changed) fs.appendFileSync(out, "\n")
        if (writes.project) fs.writeFileSync(out.replace(/\.kicad_pcb$/, ".kicad_pro"), "{}\n")
      }
      return { name, argv, cwd, log: path.join(logDir, `${name}.log`), exit, output: "" }
    },
    openNets: (b, all) => {
      asked.push(b)
      return source(b, all)
    },
  }
  const inputs: ClosingInputs = {
    routed, gridStep, steps: dir, cwd: dir, logDir: dir, template: { operation: "routing", label: "route the fixture nets" }, keepNote: null,
  }
  return { inputs, deps, calls, built, asked }
}

const SCOPE_ARGV = ["pcb", "drc", "--format", "json", "--severity-all", "--refill-zones", "-o", "/scratch/closing-scope-drc.json", "/scratch/b.kicad_pcb"]
const fixed = (nets: readonly string[]): Source => () => ({ nets, reportPath: "/scratch/closing-scope-drc.json", argv: SCOPE_ARGV, exit: 0 })
const refusing = (why: string): Source => () => {
  throw new Error(why)
}

test("no grid stated: NOT RUN, and the open-net source is never asked (R34h)", () => {
  const { inputs, deps, calls, asked } = setUp(refusing("must not be asked"), null)
  const out = closingStep(inputs, deps)
  expect(out.step.deviation).toStartWith("NOT RUN: ")
  expect(out.step.deviation).toContain("R34h")
  expect([out.refused, out.stoppedAt, out.ran, out.board]).toEqual([null, null, null, inputs.routed])
  expect([calls, asked]).toEqual([[], []])
})

test("MORE OPEN NETS THAN route.py's 20-NAME CAP: the closing pass RUNS on every one of them, not refused (R36)", () => {
  const { inputs, deps, built, asked } = setUp(fixed(MANY), "0.05")
  const out = closingStep(inputs, deps)
  expect(asked).toEqual([inputs.routed])
  expect(out.refused).toBeNull()
  expect(out.step.deviation).not.toStartWith("REFUSED")
  const nets = built[0]?.nets ?? []
  expect(nets.filter((n) => !n.startsWith("!"))).toEqual(MANY)
  expect(nets.filter((n) => n.startsWith("!"))).toEqual(["!/A", "!/B", "!/C[[]1]", "!/GND"])
  expect(out.step.deviation).toContain("the 27 net(s) KiCad DRC finds unconnected")
  expect(out.step.deviation).toContain("/scratch/closing-scope-drc.json")
})

test("a scope source that refuses REFUSES the closing pass by name; the run carries on and grades fail (I-1)", () => {
  const { inputs, deps, calls } = setUp(refusing("drc.json: an unconnected item names no net on the board"), "0.05")
  const out = closingStep(inputs, deps)
  expect(out.step.deviation).toStartWith("REFUSED: ")
  expect(out.refused ?? "").toMatch(/names no net on the board/)
  expect([out.stoppedAt, out.ran, out.board]).toEqual([null, null, inputs.routed])
  expect(calls).toEqual([])
  // run-layout passes `refused` to verdictOf: passing checks still grade "fail".
  expect(verdictOf([{ name: "drc-routed", status: "pass", detail: "" }], out.refused !== null)).toBe("fail")
})

test("a closing scope that cannot be built (an open net not on the board) is REFUSED the same way, never thrown (n-3)", () => {
  const { inputs, deps, calls } = setUp(fixed(["/NOT_ON_BOARD"]), "0.05")
  const out = closingStep(inputs, deps)
  expect(out.step.deviation).toStartWith("REFUSED: ")
  expect(out.refused ?? "").toMatch(/not on the board the whole-board pass routed/)
  expect([out.stoppedAt, out.board]).toEqual([null, inputs.routed])
  expect(calls).toEqual([])
})

test("nothing open: NOT RUN, with the whole-board board carried on", () => {
  const { inputs, deps, calls } = setUp(fixed([]), "0.05")
  const out = closingStep(inputs, deps)
  expect(out.step.deviation).toStartWith("NOT RUN: KiCad DRC finds no unconnected item")
  expect([out.refused, out.board]).toEqual([null, inputs.routed])
  expect(calls).toEqual([])
})

test("open nets and a stated grid: the pass runs on the open nets alone, every other board net hands-off, at the grid (m-6)", () => {
  const { inputs, deps, calls, built } = setUp(fixed(["/B", "/GND"]), "0.05")
  const out = closingStep(inputs, deps)
  expect(built).toEqual([{ nets: ["/B", "/GND", "!/A", "!/C[[]1]", ...MANY.map((n) => `!${n}`)], extra: ["--grid-step", "0.05"] }])
  expect(calls.map((c) => c.name)).toEqual(["route-closing"])
  expect(out.board).toBe(path.join(inputs.steps, "routed-closing.kicad_pcb"))
  expect(out.ran?.project).toBe(path.join(inputs.steps, "routed-closing.kicad_pro"))
  expect([out.refused, out.stoppedAt]).toEqual([null, null])
  expect(out.step.deviation).toContain("the 2 net(s) KiCad DRC finds unconnected (/B, /GND)")
})

test("a closing pass route.py fails stops the run there, as every other route step does", () => {
  const { inputs, deps } = setUp(fixed(["/B"]), "0.05", 1)
  const out = closingStep(inputs, deps)
  expect(out.stoppedAt).toBe("route-closing: route.py exited 1")
  expect(out.board).toBe(inputs.routed)
})

test("THE SCOPE DRC IS A STEP OF ITS OWN in the run's record: its argv, exit and report; refused or not asked as it was (review m-7)", () => {
  const ran = setUp(fixed(["/B"]), "0.05")
  const scope = closingStep(ran.inputs, ran.deps).scopeStep
  expect(scope?.name).toBe(SCOPE_STEP)
  expect(scope?.argv).toEqual(SCOPE_ARGV)
  expect(scope?.exit).toBe(0)
  expect(scope?.log).toBe("/scratch/closing-scope-drc.json")
  expect(scope?.deviation ?? "").toMatch(/1 open net\(s\)/)
  const refused = setUp(refusing("kicad-cli pcb drc exited 3"), "0.05")
  const r = closingStep(refused.inputs, refused.deps).scopeStep
  expect(r?.name).toBe(SCOPE_STEP)
  expect(r?.deviation ?? "").toMatch(/^COULD NOT NAME EVERY OPEN NET.*kicad-cli pcb drc exited 3/)
  // Counted once by the size search, on route-closing: the scope step does not also start "REFUSED: ".
  expect(r?.deviation.startsWith("REFUSED: ")).toBe(false)
  const none = setUp(fixed(["/B"]), null)
  expect(closingStep(none.inputs, none.deps).scopeStep).toBeNull()
})

test("R37k: a closing pass that gains nothing and writes no project carries the whole-board pass's board and project", () => {
  // Seed 4 of the G343 measurement: route.py recovered nothing, wrote its output byte-identical to its input and no
  // routed-closing.kicad_pro, so engine-project-fab-standard read a project that was not there and failed.
  const { inputs, deps } = setUp(fixed(["/GND"]), "0.05", 0, { changed: false, project: false })
  const project = inputs.routed.replace(/\.kicad_pcb$/, ".kicad_pro")
  fs.writeFileSync(project, "{}\n")
  const out = closingStep(inputs, deps)
  expect([out.board, out.ran?.project, out.stoppedAt, out.refused]).toEqual([inputs.routed, project, null, null])
  expect(out.step.deviation).toContain("byte-identical to its input")
})

test("R37k: a closing pass that changes the board but writes no project stops the run by name", () => {
  const { inputs, deps } = setUp(fixed(["/GND"]), "0.05", 0, { changed: true, project: false })
  const out = closingStep(inputs, deps)
  expect(out.board).toBe(inputs.routed)
  expect(out.stoppedAt ?? "").toMatch(/wrote no project beside a changed board/)
})

test("R37k: a closing pass that gains nothing, with no project beside the whole-board pass's board either, stops by name (review M5)", () => {
  const { inputs, deps } = setUp(fixed(["/GND"]), "0.05", 0, { changed: false, project: false })
  const out = closingStep(inputs, deps)
  expect(out.board).toBe(inputs.routed)
  expect(out.stoppedAt ?? "").toMatch(/no project beside the whole-board pass's board either/)
})
