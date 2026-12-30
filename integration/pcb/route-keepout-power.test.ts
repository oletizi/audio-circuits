/**
 * G370 ON THE POWER BOARD: the keep-out step keeps the router out from under the laid-down U2, measured by routing a
 * scratch copy of a placed power board with and without the area, with the run's own router argv, and judging each with
 * KiCad's DRC against the board's own `.kicad_dru` (G357's rules).
 *
 * THE PLACED BOARD is `tests/fixtures/pcb/route-keepout/h7-seed-stack-power-run5-placement.kicad_pcb`, a byte copy of
 * `drafted/h7-seed-stack/h7-seed-stack-power/runs/5/placement/h7-seed-stack-power.kicad_pcb` (sha256 760be2d9...46b1),
 * the placement of the run task-6-diagnosis.md's cause 2 was read from (seed 5, `--clearance 0.25`, graded with no
 * error; its routed board had 13 DRC errors, 12 of them G357's items_not_allowed). Runs are gitignored (ruling R32), so
 * the placement is committed here. It is staged beside the board's CURRENT `.kicad_pro` and `.kicad_dru`, read-only
 * copies, so the rules it is judged by are the approved ones; when the run was made they had the same sha256
 * (f6dfe4ee... and 7437e2e8...).
 *
 * THE ARGV is the runner's: the pour (`route_planes.py`, the recorded zone-refill template, `/GND` on B.Cu,
 * `--no-fix-drc-settings`) and the whole-board route (`route.py`, the recorded routing template with `--nets *`,
 * `--fab-overrides <fab floor>`, `--no-fix-drc-settings`), as run 5 ran them; nothing else is passed. Run 5 had no
 * fine-pitch pass and no closing pass (nothing was left open), so neither is run here.
 *
 * THE AREA IS U2'S WHOLE FRONT COURTYARD since the owner's G373 (power's pcb-board.json, keepPadRowOpen false), which
 * superseded G370's open pad row after power seed 8's tracks entered the open band (diag372.md, part A).
 *
 * The negative control routes the same board without the area and must reproduce G357's violations; without it a
 * clean result could be a router that happened not to go under U2.
 */
import { afterAll, describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { loadPcbBoardConfig, type PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { fill, loadEngine, runStep, template } from "../../tools/pcb/engine-invocations.ts"
import { operationPolicy } from "../../tools/pcb/policy-flags.ts"
import { ROUTE_KEEPOUT_OPERATION } from "../../tools/pcb/route-keepout-config.ts"
import { appliedFrom, drawRouteKeepouts, keepoutVerdict, requireRouteKeepoutPolicy, surveyRouteKeepouts, type AppliedRouteKeepout } from "../../tools/pcb/route-keepouts.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")
const BOARD_DIR = path.join(REPO, "drafted/h7-seed-stack/h7-seed-stack-power")
const PLACED = path.join(REPO, "tests/fixtures/pcb/route-keepout/h7-seed-stack-power-run5-placement.kicad_pcb")
const G357 = "(G357)"

interface Violation { readonly type: string; readonly description: string }

/** Stages `board` beside the power board's own project and rules, in `dir`. */
function stage(config: PcbBoardConfig, board: string, dir: string): string {
  fs.mkdirSync(dir, { recursive: true })
  const out = path.join(dir, `${config.basename}.kicad_pcb`)
  fs.copyFileSync(board, out)
  for (const suffix of [".kicad_pro", ".kicad_dru"]) fs.copyFileSync(path.join(BOARD_DIR, `${config.basename}${suffix}`), path.join(dir, `${config.basename}${suffix}`))
  return out
}

/** Pours and routes `placed` with the runner's argv; returns the routed board staged for DRC and the route log. */
function pourAndRoute(config: PcbBoardConfig, placed: string, dir: string): { readonly final: string; readonly summary: string } {
  const engine = loadEngine(REPO)
  const logs = path.join(dir, "logs")
  const pourT = template(engine, "zone-refill", "create an unfilled pour on B.Cu")
  const poured = path.join(dir, "steps", "poured.kicad_pcb")
  fs.mkdirSync(path.dirname(poured), { recursive: true })
  const pour = runStep("pour", [...fill(engine, pourT, { input: placed, output: poured, net: "/GND", layer: "B.Cu" }), "--no-fix-drc-settings"], path.join(REPO, pourT.cwd), logs)
  if (pour.exit !== 0 || !fs.existsSync(poured)) throw new Error(`the pour failed (log ${pour.log})`)
  const routeT = template(engine, "routing", "route the fixture nets")
  const netsAt = routeT.template.indexOf("--nets")
  const routed = path.join(dir, "steps", "routed.kicad_pcb")
  const argv = [...fill(engine, { ...routeT, template: routeT.template.slice(0, netsAt) }, { input: poured, output: routed }), "--nets", "*", "--fab-overrides", config.fabFloor, "--no-fix-drc-settings"]
  const route = runStep("route", argv, path.join(REPO, routeT.cwd), logs)
  if (route.exit !== 0 || !fs.existsSync(routed)) throw new Error(`the route failed (log ${route.log})`)
  const summary = route.output.split("\n").find((l) => l.startsWith("JSON_SUMMARY_MIN:")) ?? ""
  return { final: stage(config, routed, path.join(dir, "final")), summary }
}

/** KiCad's DRC on `board` (zones refilled, every severity, no schematic parity): its violations and unconnected count. */
function drc(board: string): { readonly violations: readonly Violation[]; readonly unconnected: number } {
  const report = path.join(path.dirname(board), "drc.json")
  const run = spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "--refill-zones", "-o", report, board], { encoding: "utf8" })
  if (run.status !== 0) throw new Error(`kicad-cli pcb drc exited ${String(run.status)}: ${run.stderr}`)
  const parsed: { violations: Violation[]; unconnected_items: unknown[] } = JSON.parse(fs.readFileSync(report, "utf8"))
  return { violations: parsed.violations, unconnected: parsed.unconnected_items.length }
}

/** The vias whose copper touches U2's whole front courtyard (the region with no band), from the routed board. */
function viasUnderU2(config: PcbBoardConfig, board: string, logs: string): readonly string[] {
  const whole = { ...config, routeKeepouts: [{ reference: "U2", layer: "F.Cu" as const, keepPadRowOpen: false, source: "G370" }] }
  const scratch = stage(config, board, path.join(path.dirname(board), "courtyard"))
  const courtyard: AppliedRouteKeepout | undefined = drawRouteKeepouts(whole, scratch, logs).applied[0]
  if (courtyard === undefined) throw new Error("no courtyard region")
  const [surveyed] = surveyRouteKeepouts(board, [appliedFrom(courtyard.decl, JSON.stringify(courtyard), "courtyard")], logs)
  return (surveyed?.intruders ?? []).filter((i) => i.kind === "via").map((i) => `${i.net} at ${i.at.join(", ")}`)
}

const g357 = (vs: readonly Violation[]): readonly Violation[] => vs.filter((v) => v.description.includes(G357))
const count = (vs: readonly Violation[]): Readonly<Record<string, number>> =>
  vs.reduce<Record<string, number>>((acc, v) => ({ ...acc, [`${v.type}: ${v.description}`]: (acc[`${v.type}: ${v.description}`] ?? 0) + 1 }), {})

describe("G370: the keep-out step on the power board's laid-down U2", () => {
  const config = loadPcbBoardConfig(BOARD_DIR)

  test("the power board declares the keep-out, and the runner refuses it exactly while the policy does not list the step", () => {
    // G373 closed the whole courtyard, pad row included (keepPadRowOpen false), superseding G370's open pad row.
    expect(config.routeKeepouts).toEqual([{ reference: "U2", layer: "F.Cu", keepPadRowOpen: false, source: "G373" }])
    const policy = config.policy
    if (policy === undefined) throw new Error("the power board declares no policy")
    const listed = (() => {
      try {
        operationPolicy(policy, ROUTE_KEEPOUT_OPERATION)
        return true
      } catch {
        return false
      }
    })()
    if (listed) expect(() => requireRouteKeepoutPolicy(config)).not.toThrow()
    else expect(() => requireRouteKeepoutPolicy(config)).toThrow(/has no operations.route-keepout/)
  })

  test("routed with the area: no G357 violation, no track or via in the area, no via under U2, nothing left open", () => {
    const dir = freshTempScratch("route-keepout-power-with-")
    const placed = stage(config, PLACED, path.join(dir, "route-keepout"))
    const drawn = drawRouteKeepouts(config, placed, path.join(dir, "logs"))
    expect(drawn.applied.map((a) => a.name)).toEqual(["route keepout: U2 F.Cu (G373)"])
    const { final, summary } = pourAndRoute(config, placed, dir)
    const report = drc(final)
    console.log(`with the area: ${summary}\n  DRC errors: ${JSON.stringify(count(report.violations.filter((v) => v.type !== "silk_overlap" && v.type !== "silk_over_copper" && v.type !== "silk_edge_clearance" && v.type !== "lib_footprint_issues")))}; unconnected ${report.unconnected}`)
    expect(count(g357(report.violations))).toEqual({})
    expect(report.violations.filter((v) => v.type === "items_not_allowed")).toEqual([])
    expect(report.unconnected).toBe(0)
    expect(keepoutVerdict(surveyRouteKeepouts(final, drawn.applied, path.join(dir, "logs")))).toMatchObject({ status: "pass" })
    expect(viasUnderU2(config, final, path.join(dir, "logs"))).toEqual([])
  })

  test("the negative control, routed without the area, reproduces G357's violations under U2", () => {
    const dir = freshTempScratch("route-keepout-power-without-")
    const placed = stage(config, PLACED, path.join(dir, "placement"))
    const { final, summary } = pourAndRoute(config, placed, dir)
    const report = drc(final)
    const found = g357(report.violations)
    console.log(`without the area: ${summary}\n  G357 violations: ${JSON.stringify(count(found))}; unconnected ${report.unconnected}`)
    expect(found.filter((v) => v.type === "items_not_allowed").length).toBeGreaterThan(0)
    console.log(`  vias under U2: ${JSON.stringify(viasUnderU2(config, final, path.join(dir, "logs")))}`)
  })
})
