/**
 * THE RUNNER'S KEEP-OUT STEP (G370): before the pour and the route, a KiCad rule area forbidding tracks and vias is
 * drawn over each part the board's `pcb-board.json` names in `routeKeepouts` (`./route-keepout-config.ts`), and after
 * the route a check confirms each is still there and that no track or via of any net lies in it.
 *
 * WHY A RULE AREA. The router honours KiCad keep-out rule areas in the board it reads (py_router/obstacle_map.py
 * add_rule_area_keepout_obstacles: tracks on the area's layers, vias on any), and reads only clearance rules from the
 * `.kicad_dru` (task-6-diagnosis.md cause 2). So the power board's G357 rules under its laid-down U2 reach the router
 * only as geometry, and this step draws that geometry. KiCad's DRC still judges the board by the `.kicad_dru`; the area
 * is stricter than G357 (it also keeps U2's own nets off its body), the cost the owner accepted in G370.
 *
 * WHERE THE AREA COMES FROM: the PLACED board, through KiCad's pcbnew (`./route-keepout.py region`): the part's
 * courtyard on its side, less a band over its pad row whose width is the pads' own reach toward the body plus the fab
 * floor's copper `clearance` (the board's `fabFloor`, route-fab-floor.txt). No coordinate is written here.
 *
 * THE POLICY GOVERNS IT. The step is an operation of the approved placement policy, `route-keepout`
 * (`ROUTE_KEEPOUT_OPERATION`); `requireRouteKeepoutPolicy` refuses a board that declares keep-outs while its policy does
 * not list that operation, and holds each region argv to the operation's flag lists, as every engine step is held.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import { assertStillParses, withoutTopLevelForms, withTopLevelForms } from "./board-forms.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import { derivedUuid } from "./board-geometry.ts"
import { checkArgv, operationPolicy } from "./policy-flags.ts"
import { ROUTE_KEEPOUT_OPERATION, routeKeepoutName, type RouteKeepoutDecl } from "./route-keepout-config.ts"
import { readFabFloor } from "./routed-survey.ts"

export const ROUTE_KEEPOUT_SCRIPT = path.join(import.meta.dir, "route-keepout.py")
export const ROUTE_KEEPOUT_STEP = "route-keepout"
export const ROUTE_KEEPOUT_CHECK = "route-keepouts"
/** The fab floor key the pad-row band takes its clearance from. */
export const PAD_ROW_CLEARANCE_KEY = "clearance"
/** The prefix every area this step draws is named with; a re-run on the same board replaces them all. */
const NAME_PREFIX = "route keepout: "

export type Point = readonly [number, number]

/** One keep-out as the run drew it: recorded in `run.json`, and what the post-route check holds the board to. */
export interface AppliedRouteKeepout {
  readonly name: string
  readonly decl: RouteKeepoutDecl
  /** The band's figures (`route-keepout.py`'s `padRow`), or null when the declaration keeps the pad row closed. */
  readonly padRow: Readonly<Record<string, unknown>> | null
  readonly courtyardAreaMm2: number
  readonly areaMm2: number
  readonly polygon: readonly Point[]
}

/** A python verb's run, for the run's step record. */
export interface KeepoutStepRun {
  readonly name: string
  readonly argv: readonly string[]
  readonly cwd: string
  readonly exit: number | null
  readonly log: string
}

/** The pad-row clearance the board's fab floor states, or refused by name. */
export function padRowClearance(config: PcbBoardConfig): number {
  const value = readFabFloor(config.fabFloor).get(PAD_ROW_CLEARANCE_KEY)
  if (value === undefined) {
    throw new Error(`${config.fabFloor} states no "${PAD_ROW_CLEARANCE_KEY}"; a keep-out that leaves a pad row open takes its band's clearance from it, and it is not defaulted`)
  }
  return value
}

/** The band's clearance for one declaration: the fab floor's, read only when the pad row is left open. */
function bandClearance(config: PcbBoardConfig, decl: RouteKeepoutDecl): number | null {
  return decl.keepPadRowOpen ? padRowClearance(config) : null
}

/** The `region` argv for one declaration: what the step runs and what the policy's flag lists hold. */
export function regionArgv(python: string, board: string, decl: RouteKeepoutDecl, clearance: number | null): string[] {
  if (decl.keepPadRowOpen && clearance === null) throw new Error(`${decl.reference}: the pad row is left open and no band clearance was given`)
  const band = decl.keepPadRowOpen ? ["--pad-row-clearance", String(clearance)] : []
  return [python, ROUTE_KEEPOUT_SCRIPT, "region", board, "--reference", decl.reference, "--layer", decl.layer, ...band]
}

/**
 * Refuses, before anything is written, a board that declares keep-outs while its approved policy does not govern the
 * step, or whose region argv the policy's lists do not allow. A board that declares none passes untouched.
 */
export function requireRouteKeepoutPolicy(config: PcbBoardConfig): void {
  const decls = config.routeKeepouts ?? []
  if (decls.length === 0) return
  if (config.policy === undefined) throw new Error(`${config.dir}/pcb-board.json declares "routeKeepouts" and no "policy"; the keep-out step runs only where an approved policy lists it`)
  const op = operationPolicy(config.policy, ROUTE_KEEPOUT_OPERATION)
  for (const decl of decls) checkArgv(op, regionArgv("python", "<placed board>", decl, bandClearance(config, decl)).slice(2), config.policy, true)
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function runPython(name: string, argv: readonly string[], logDir: string): { readonly run: KeepoutStepRun; readonly stdout: string; readonly stderr: string } {
  const [command, ...args] = argv
  if (command === undefined) throw new Error(`${name}: an empty command line`)
  const cwd = path.dirname(ROUTE_KEEPOUT_SCRIPT)
  const done = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 1 << 26 })
  if (done.error !== undefined) throw new Error(`${name}: could not run ${command}: ${done.error.message}`)
  fs.mkdirSync(logDir, { recursive: true })
  const log = path.join(logDir, `${name}.log`)
  fs.writeFileSync(log, `$ ${argv.join(" ")}\n(cwd ${cwd})\n\n${done.stdout}${done.stderr}\nEXIT=${String(done.status)}\n`)
  return { run: { name, argv, cwd, exit: done.status, log }, stdout: done.stdout, stderr: done.stderr }
}

function pointOf(p: unknown, where: string): Point {
  if (!Array.isArray(p) || typeof p[0] !== "number" || typeof p[1] !== "number") throw new Error(`${where} is not [x, y]`)
  return [p[0], p[1]]
}

function polygonOf(value: unknown, where: string): readonly Point[] {
  if (!Array.isArray(value) || value.length < 3) throw new Error(`${where}: no polygon of three or more points`)
  return value.map((p: unknown, i): Point => pointOf(p, `${where}: point ${i}`))
}

/** The region `route-keepout.py` printed, as the run records it; refuses a malformed print. */
export function appliedFrom(decl: RouteKeepoutDecl, printed: string, where: string): AppliedRouteKeepout {
  const raw: unknown = JSON.parse(printed)
  if (!isRecord(raw)) throw new Error(`${where}: printed no object`)
  const area = raw["areaMm2"]
  const courtyard = raw["courtyardAreaMm2"]
  if (typeof area !== "number" || typeof courtyard !== "number") throw new Error(`${where}: no areaMm2 or courtyardAreaMm2`)
  const padRow = raw["padRow"]
  if (decl.keepPadRowOpen !== isRecord(padRow)) throw new Error(`${where}: keepPadRowOpen is ${String(decl.keepPadRowOpen)} but the region ${isRecord(padRow) ? "has" : "has no"} pad-row band`)
  return { name: routeKeepoutName(decl), decl, padRow: isRecord(padRow) ? padRow : null, courtyardAreaMm2: courtyard, areaMm2: area, polygon: polygonOf(raw["polygon"], where) }
}

const n = (v: number): string => String(Number(v.toFixed(4)))

/** One area as a KiCad rule area: tracks and vias not allowed on its one layer; pads, pours and footprints allowed. */
export function ruleAreaForm(a: AppliedRouteKeepout): string {
  return [
    "(zone",
    "\t\t(net 0)",
    '\t\t(net_name "")',
    `\t\t(layers "${a.decl.layer}")`,
    `\t\t(uuid "${derivedUuid(`route-keepout:${a.name}`)}")`,
    `\t\t(name "${a.name}")`,
    "\t\t(hatch edge 0.5)",
    "\t\t(connect_pads",
    "\t\t\t(clearance 0)",
    "\t\t)",
    "\t\t(min_thickness 0.25)",
    "\t\t(filled_areas_thickness no)",
    "\t\t(keepout",
    "\t\t\t(tracks not_allowed)",
    "\t\t\t(vias not_allowed)",
    "\t\t\t(pads allowed)",
    "\t\t\t(copperpour allowed)",
    "\t\t\t(footprints allowed)",
    "\t\t)",
    "\t\t(placement",
    "\t\t\t(enabled no)",
    '\t\t\t(sheetname "")',
    "\t\t)",
    "\t\t(polygon",
    "\t\t\t(pts",
    ...a.polygon.map(([x, y]) => `\t\t\t\t(xy ${n(x)} ${n(y)})`),
    "\t\t\t)",
    "\t\t)",
    "\t)",
  ].join("\n")
}

/** `boardText` with every area this step drew removed and `applied` written in their place. */
export function withRouteKeepouts(boardText: string, where: string, applied: readonly AppliedRouteKeepout[]): string {
  const stripped = withoutTopLevelForms(boardText, where, (form, body) => form.name === "zone" && body.includes(`(name "${NAME_PREFIX}`))
  if (applied.length === 0) return stripped.text
  const text = withTopLevelForms(stripped.text, where, applied.map(ruleAreaForm))
  assertStillParses(text, where)
  return text
}

/**
 * Draws the board's declared keep-outs onto `board` (a staged copy of the placement, rewritten in place). Returns
 * each region's run and the areas drawn; a region that refuses throws with its reason.
 */
export function drawRouteKeepouts(config: PcbBoardConfig, board: string, logDir: string): { readonly runs: readonly KeepoutStepRun[]; readonly applied: readonly AppliedRouteKeepout[] } {
  const decls = config.routeKeepouts ?? []
  const python = defaultKicadPython()
  const runs: KeepoutStepRun[] = []
  const applied: AppliedRouteKeepout[] = []
  for (const [i, decl] of decls.entries()) {
    const done = runPython(`${ROUTE_KEEPOUT_STEP}-${i + 1}`, regionArgv(python, board, decl, bandClearance(config, decl)), logDir)
    runs.push(done.run)
    if (done.run.exit !== 0) throw new Error(`${ROUTE_KEEPOUT_STEP} ${decl.reference} ${decl.layer}: route-keepout.py exited ${String(done.run.exit)}: ${done.stderr.trim()} (log ${done.run.log})`)
    applied.push(appliedFrom(decl, done.stdout, `${ROUTE_KEEPOUT_STEP} ${decl.reference}`))
  }
  fs.writeFileSync(board, withRouteKeepouts(fs.readFileSync(board, "utf8"), board, applied))
  return { runs, applied }
}

export interface SurveyedArea {
  readonly name: string
  readonly problems: readonly string[]
  readonly intruders: readonly { readonly kind: string; readonly net: string; readonly at: Point }[]
}

/** Each applied area on `board` as `route-keepout.py survey` finds it. */
export function surveyRouteKeepouts(board: string, applied: readonly AppliedRouteKeepout[], logDir: string): readonly SurveyedArea[] {
  fs.mkdirSync(logDir, { recursive: true })
  const areas = path.join(logDir, "route-keepouts.json")
  fs.writeFileSync(areas, `${JSON.stringify(applied.map((a) => ({ name: a.name, layer: a.decl.layer, polygon: a.polygon })), null, 2)}\n`)
  const done = runPython("route-keepouts-survey", [defaultKicadPython(), ROUTE_KEEPOUT_SCRIPT, "survey", board, areas], logDir)
  if (done.run.exit !== 0) throw new Error(`route-keepout.py survey exited ${String(done.run.exit)}: ${done.stderr.trim()} (log ${done.run.log})`)
  const raw: unknown = JSON.parse(done.stdout)
  if (!Array.isArray(raw) || raw.length !== applied.length) throw new Error(`route-keepout.py survey printed ${Array.isArray(raw) ? raw.length : "no list of"} area(s) for ${applied.length}`)
  return raw.map((r: unknown): SurveyedArea => {
    if (!isRecord(r) || typeof r["name"] !== "string" || !Array.isArray(r["problems"]) || !Array.isArray(r["intruders"])) throw new Error("route-keepout.py survey printed a malformed area")
    return {
      name: r["name"],
      problems: r["problems"].map(String),
      intruders: r["intruders"].map((i: unknown) => {
        if (!isRecord(i)) throw new Error("route-keepout.py survey printed a malformed intruder")
        return { kind: String(i["kind"]), net: String(i["net"]), at: pointOf(i["at"], "route-keepout.py survey: an intruder's position") }
      }),
    }
  })
}

/** The post-route check's verdict on the surveyed areas. */
export function keepoutVerdict(surveyed: readonly SurveyedArea[]): { readonly status: "pass" | "fail"; readonly detail: string } {
  const problems = surveyed.flatMap((s) => [
    ...s.problems.map((p) => `${s.name}: ${p}`),
    ...s.intruders.map((i) => `${s.name}: a ${i.kind} of ${i.net === "" ? "no net" : i.net} at (${i.at[0]}, ${i.at[1]}) lies in it`),
  ])
  return problems.length === 0
    ? { status: "pass", detail: `${surveyed.length} keep-out(s) present as drawn; no track or via of any net in any (${surveyed.map((s) => s.name).join("; ")})` }
    : { status: "fail", detail: problems.join("; ") }
}
