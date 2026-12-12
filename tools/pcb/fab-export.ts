/**
 * THE FABRICATION PACKAGE, GATED ON THE OWNER'S RECORDED LAYOUT VERDICT (h7 Seed bench board plan, Task 11).
 *
 * `exportFab(config)` exports the board that `LAYOUT-APPROVAL.md`'s `kicad-pcb` row names, and nothing else. It does
 * NOT export the board directory's own `<basename>.kicad_pcb`: the verdict binds the candidate that was shown (on the
 * h7 Seed bench board, `runs/17/final/h7-seed-bench.kicad_pcb`), and the seed board beside the record is the run's
 * input, not what the owner looked at. The path is read from the record, never written here.
 *
 * In order, and each step refuses before the next one runs:
 * 1. the record is read (`./layout-approval.ts`); no record, no `kicad-pcb` row, or a row whose file is missing refuses;
 * 2. `verifyLayoutApproval` recomputes every row; any role whose sha256 differs refuses, naming it. NOTHING HAS BEEN
 *    WRITTEN YET, anywhere - not the stage, not `fab/`. A criterion, the project, the policy or the layout data edited
 *    after approval is caught here by its own role even when the board's bytes are unchanged;
 * 2a. the approved run's `run.json` (the record's run.json row) is read, and anything but a top-level verdict "pass"
 *    refuses: its run-time checks need the run's engine artifacts and are read from it, not re-run (`approvedRun`);
 * 3. the approved board is staged in scratch beside the board directory's own project, rules, sheets and library
 *    tables (`stageBoard`), and every check of the board's profile runs on it (`layoutChecks`,
 *    `./run-checks-layout.ts`). A check that fails OR is refused refuses the package: a refusal is never a pass;
 * 4. KiCad's own exports, from the staged board: `pcb export gerbers` once per layer (every copper layer the board
 *    declares, both masks, both silkscreens, Edge.Cuts), `pcb export drill` with separate PTH and NPTH Excellon files,
 *    and `pcb export ipcd356`; the board's width and height come from `pcb export stats`, KiCad's own measurement;
 * 5. only then is `<board-dir>/fab/` written: `<basename>-fab.zip` and `MANIFEST.txt` beside it (a copy inside the zip).
 *
 * BARE BOARDS: no paste layers, no position file and no BOM. A fully specified BOM binds for assembly, not for a bare
 * board (CLAUDE.md, G245).
 *
 * THE PACKAGE IS NOT BYTE-REPRODUCIBLE, and that is KiCad's, not a defect here: every Gerber carries an X2
 * `%TF.CreationDate` and every drill file a date in its header, so two exports of the same board differ in those lines.
 * The manifest's sha256s are of THIS export's files, and the zip's own entry times are fixed so the container adds no
 * further variance.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"
import { child, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import { sha256Text } from "./input-set.ts"
import { LAYOUT_APPROVAL_FILE, readLayoutApproval, verifyLayoutApproval } from "./layout-approval.ts"
import type { CheckResult } from "./run-checks.ts"
import { layoutChecks } from "./run-checks-layout.ts"
import { stageBoard } from "./run-stage.ts"

export const FAB_DIR = "fab"
export const MANIFEST_FILE = "MANIFEST.txt"
/** The scratch stage's name prefix under the system temporary directory; it is removed when the export ends. */
export const FAB_STAGE_PREFIX = "fab-export-stage-"
/** The price break this package's size is stated against, in mm. A figure, not a judgement. */
export const PRICE_BREAK_MM = 100
const REPO_ROOT = path.resolve(import.meta.dir, "../..")
/** Every zip entry's time, so the container adds no variance of its own (the DOS epoch is 1980). */
const FIXED_ENTRY_TIME = new Date("1980-01-01T00:00:00Z")

export interface FabFile {
  readonly name: string
  readonly sha256: string
  /** The layer a Gerber plots, or what the file is. */
  readonly what: string
}

export interface FabPackage {
  readonly zip: string
  readonly manifest: string
  /** The approved board that was exported, absolute. */
  readonly board: string
  readonly boardSha256: string
  readonly widthMm: number
  readonly heightMm: number
  readonly priceBreak: string
  readonly files: readonly FabFile[]
  /** The profile's layout checks, re-run on the approved board. */
  readonly checks: readonly CheckResult[]
  /** The approved run, whose verdict and run-time checks are read from its run.json. */
  readonly run: ApprovedRun
}

const refuse = (config: PcbBoardConfig, what: string): never => {
  throw new Error(`fab export of ${config.dir} REFUSED, nothing written: ${what}`)
}

/** The board the verdict binds: the record's `kicad-pcb` row, resolved against the board directory. */
export function approvedBoard(config: PcbBoardConfig): string {
  const record = path.join(config.dir, LAYOUT_APPROVAL_FILE)
  if (!fs.existsSync(record)) {
    return refuse(config, `no ${LAYOUT_APPROVAL_FILE} beside the board. A fabrication package exports only a layout the owner has given a verdict on, recorded there with the table it binds (tools/pcb/layout-approval.ts); there is no default board to export`)
  }
  const row = readLayoutApproval(record).rows.find((r) => r.role === "kicad-pcb")
  if (row === undefined) return refuse(config, `${record} has no kicad-pcb row, so it names no board; the package exports the board the verdict binds and will not guess one`)
  const board = path.resolve(config.dir, row.path)
  if (!fs.existsSync(board)) return refuse(config, `${record}'s kicad-pcb row names ${row.path}, which does not exist at ${board}; the approved board is the only one this exports`)
  return board
}

/** The approved run: its `run.json` (the record's run.json row), its verdict and its checks, read and never re-run. */
export interface ApprovedRun {
  readonly manifest: string
  readonly verdict: string
  readonly checks: readonly string[]
}

/**
 * The run the verdict binds, refused unless its own top-level verdict is "pass" (review m-2). The run-time checks it
 * records (the engine's DRC and connectivity, the fab floor, the KiCad DRC and parity on the run's final board) need the
 * run's engine artifacts and are not re-run here, so a run that did not pass them refuses the package.
 */
export function approvedRun(config: PcbBoardConfig, record: string): ApprovedRun {
  const row = readLayoutApproval(record).rows.find((r) => r.role === "run.json")
  if (row === undefined) return refuse(config, `${record} has no run.json row, so the run the verdict was given on is unknown and its verdict cannot be read`)
  const manifest = path.resolve(config.dir, row.path)
  if (!fs.existsSync(manifest)) return refuse(config, `${record}'s run.json row names ${row.path}, which does not exist at ${manifest}`)
  const raw: unknown = JSON.parse(fs.readFileSync(manifest, "utf8"))
  const verdict: unknown = typeof raw === "object" && raw !== null ? Reflect.get(raw, "verdict") : undefined
  if (verdict !== "pass") {
    return refuse(config, `the approved run ${row.path} has verdict ${JSON.stringify(verdict)}, not "pass"; its run-time checks are read from it and not re-run, so a run that did not pass them is not fabricated`)
  }
  const listed: unknown = typeof raw === "object" && raw !== null ? Reflect.get(raw, "checks") : undefined
  // The manifest states the run's checks as the run recorded them, so a record that does not state them refuses
  // rather than printing a placeholder (fix round 2): a missing or non-array `checks`, an empty one (a "pass" over no
  // check is a pass on nothing), or an entry without a string `name` and `status`.
  if (!Array.isArray(listed)) {
    return refuse(config, `the approved run ${manifest} carries ${listed === undefined ? "no" : `a non-array (${typeof listed})`} \`checks\`; the manifest states the run's checks as recorded there, and none is supplied in their place`)
  }
  if (listed.length === 0) return refuse(config, `the approved run ${manifest} lists no checks, so its verdict "pass" judged nothing`)
  const checks = listed.map((c: unknown, i) => {
    const name: unknown = typeof c === "object" && c !== null ? Reflect.get(c, "name") : undefined
    const status: unknown = typeof c === "object" && c !== null ? Reflect.get(c, "status") : undefined
    if (typeof name !== "string" || typeof status !== "string") {
      return refuse(config, `the approved run ${manifest} checks[${i}] is ${JSON.stringify(c)}, not an entry with a string "name" and "status"; the manifest states each check as the run recorded it`)
    }
    return `${name} ${status}`
  })
  return { manifest, verdict, checks }
}

/** The copper, mask, silkscreen and outline layers a bare board is made from, by their canonical names. */
export function fabLayers(boardText: string, where: string): readonly string[] {
  const table = child(parseSexpr(boardText), "layers")
  if (table === undefined) throw new Error(`${where} has no (layers ...) table, so its copper layers cannot be read`)
  const names = table.nodes.map((n) => n.atoms[0]).filter((n): n is string => n !== undefined)
  const copper = names.filter((n) => n.endsWith(".Cu"))
  if (copper.length === 0) throw new Error(`${where} declares no copper layer; there is nothing to fabricate`)
  const fixed = ["F.Mask", "B.Mask", "F.SilkS", "B.SilkS", "Edge.Cuts"]
  const missing = fixed.filter((n) => !names.includes(n))
  if (missing.length > 0) throw new Error(`${where}'s layer table has no ${missing.join(", ")}; a bare board's package plots every mask, silkscreen and the outline, and none is skipped`)
  return [...copper, ...fixed]
}

function kicad(args: readonly string[], what: string): void {
  const cli = KICAD_CLI
  if (!fs.existsSync(cli)) throw new Error(`kicad-cli not found at ${cli}; set KICAD_CLI or install KiCad (lib/kicad/install.ts). ${what} cannot be exported without it`)
  const run = spawnSync(cli, [...args], { encoding: "utf8" })
  if (run.error !== undefined || run.status !== 0) throw new Error(`kicad-cli ${args.slice(0, 3).join(" ")} (${what}) failed, exit ${String(run.status)}: ${run.error?.message ?? run.stderr.trim()}`)
}

/** Each file `dir` gained between two listings. */
const gained = (dir: string, before: ReadonlySet<string>): readonly string[] => fs.readdirSync(dir).filter((f) => !before.has(f))

/** One Gerber per layer, each identified by the file its own export call added; the job file is not part of a bare board. */
function exportGerbers(board: string, layers: readonly string[], out: string): readonly FabFile[] {
  const files: FabFile[] = []
  for (const layer of layers) {
    const before = new Set(fs.readdirSync(out))
    kicad(["pcb", "export", "gerbers", "--layers", layer, "--output", `${out}/`, board], `the ${layer} Gerber`)
    const added = gained(out, before)
    for (const job of added.filter((f) => f.endsWith(".gbrjob"))) fs.rmSync(path.join(out, job))
    const plots = added.filter((f) => !f.endsWith(".gbrjob"))
    if (plots.length !== 1) throw new Error(`kicad-cli's ${layer} Gerber export added ${plots.length} plot file(s) (${plots.join(", ") || "none"}), not one; a layer that plots to nothing is not in the package`)
    const name = plots[0] ?? ""
    files.push({ name, sha256: sha256Text(fs.readFileSync(path.join(out, name))), what: `Gerber ${layer}` })
  }
  return files
}

function exportDrills(board: string, out: string): readonly FabFile[] {
  const before = new Set(fs.readdirSync(out))
  kicad(["pcb", "export", "drill", "--format", "excellon", "--excellon-separate-th", "--excellon-units", "mm", "--drill-origin", "absolute", "--output", `${out}/`, board], "the drill files")
  const added = gained(out, before)
  const pick = (suffix: string, what: string): FabFile => {
    const name = added.find((f) => f.endsWith(suffix))
    if (name === undefined) throw new Error(`kicad-cli's drill export wrote no *${suffix} (it wrote ${added.join(", ") || "nothing"}); the package carries separate PTH and NPTH Excellon files`)
    return { name, sha256: sha256Text(fs.readFileSync(path.join(out, name))), what }
  }
  const files = [pick("-PTH.drl", "Excellon, plated holes"), pick("-NPTH.drl", "Excellon, non-plated holes")]
  const stray = added.filter((f) => !files.some((d) => d.name === f))
  if (stray.length > 0) throw new Error(`kicad-cli's drill export wrote ${stray.join(", ")} beside the two Excellon files; the package lists every file it holds, so an unaccounted one refuses`)
  return files
}

function exportNetlist(board: string, out: string, basename: string): FabFile {
  const name = `${basename}.d356`
  kicad(["pcb", "export", "ipcd356", "--output", path.join(out, name), board], "the IPC-D-356 netlist")
  const file = path.join(out, name)
  if (!fs.existsSync(file)) throw new Error(`kicad-cli exited 0 on the IPC-D-356 export but wrote no ${file}`)
  return { name, sha256: sha256Text(fs.readFileSync(file)), what: "IPC-D-356 netlist" }
}

/** The board's width and height in mm, as KiCad's own statistics report them. */
export function boardSize(board: string, scratch: string): { readonly widthMm: number; readonly heightMm: number } {
  const report = path.join(scratch, "stats.json")
  kicad(["pcb", "export", "stats", "--format", "json", "--units", "mm", "--output", report, board], "the board statistics")
  const raw: unknown = JSON.parse(fs.readFileSync(report, "utf8"))
  const stats = typeof raw === "object" && raw !== null ? Reflect.get(raw, "board") : undefined
  const mm = (key: string): number => {
    const value: unknown = typeof stats === "object" && stats !== null ? Reflect.get(stats, key) : undefined
    const match = typeof value === "string" ? /^([0-9.]+) mm$/.exec(value) : null
    if (match?.[1] === undefined) throw new Error(`kicad-cli pcb export stats gave board.${key} ${JSON.stringify(value)}, not "<number> mm"; the manifest states the size KiCad measures and will not estimate one`)
    return Number(match[1])
  }
  const hasOutline: unknown = typeof stats === "object" && stats !== null ? Reflect.get(stats, "has_outline") : undefined
  if (hasOutline !== true) throw new Error(`kicad-cli pcb export stats reports no board outline on ${board}; a board with no outline has no size to fabricate`)
  return { widthMm: mm("width"), heightMm: mm("height") }
}

const figure = (mm: number): string => String(Number(mm.toFixed(4)))

/** The size against the 100 x 100 mm price break: "within", or how far each axis exceeds it. */
export function priceBreakLine(widthMm: number, heightMm: number): string {
  const over = (mm: number): number => Math.max(0, mm - PRICE_BREAK_MM)
  const head = `${PRICE_BREAK_MM} x ${PRICE_BREAK_MM} mm price break:`
  return over(widthMm) === 0 && over(heightMm) === 0 ? `${head} within` : `${head} exceeds by ${figure(over(widthMm))} x ${figure(over(heightMm))}`
}

function manifestText(config: PcbBoardConfig, pkg: Omit<FabPackage, "zip" | "manifest">): string {
  return [
    `${config.basename} fabrication package: bare boards (no paste layers, no position file, no BOM)`,
    `board: ${path.relative(config.dir, pkg.board)} (the kicad-pcb row of ${LAYOUT_APPROVAL_FILE}), sha256 ${pkg.boardSha256}`,
    `approval: ${LAYOUT_APPROVAL_FILE}, every row verified unchanged before export`,
    `run: ${path.relative(config.dir, pkg.run.manifest)} (the run.json row of ${LAYOUT_APPROVAL_FILE}), verdict ${pkg.run.verdict}`,
    `run checks (read from that run.json, not re-run): ${pkg.run.checks.join(", ")}`,
    `profile checks (re-run on the approved board for this export): ${pkg.checks.map((c) => `${c.name} ${c.status}`).join(", ")}`,
    `size: ${figure(pkg.widthMm)} x ${figure(pkg.heightMm)} mm (width x height, kicad-cli pcb export stats)`,
    pkg.priceBreak,
    "",
    "files (sha256  name  what):",
    ...pkg.files.map((f) => `${f.sha256}  ${f.name}  ${f.what}`),
    "",
  ].join("\n")
}

function zipInto(zip: string, dir: string, names: readonly string[]): void {
  for (const name of names) fs.utimesSync(path.join(dir, name), FIXED_ENTRY_TIME, FIXED_ENTRY_TIME)
  const run = spawnSync("zip", ["-X", "-D", "-q", zip, ...names], { cwd: dir, encoding: "utf8" })
  if (run.error !== undefined || run.status !== 0) throw new Error(`zip ${zip} failed, exit ${String(run.status)}: ${run.error?.message ?? run.stderr.trim()}; the package is one archive and is not left as loose files`)
}

/** The fabrication package of the approved board (see the module comment for what refuses, and when). */
export async function exportFab(config: PcbBoardConfig): Promise<FabPackage> {
  const board = approvedBoard(config)
  const record = path.join(config.dir, LAYOUT_APPROVAL_FILE)
  const differs = await verifyLayoutApproval(config, readLayoutApproval(record))
  if (differs.length > 0) {
    refuse(config, `${record} no longer binds what is on disk; these roles differ from the verdict: ${differs.join(", ")}. A verdict binds what was shown, so a changed input needs a new verdict, never an export`)
  }
  const run = approvedRun(config, record)
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), FAB_STAGE_PREFIX))
  try {
    const staged = stageBoard(config, board, path.join(scratch, "board"))
    const logDir = path.join(scratch, "logs")
    fs.mkdirSync(logDir)
    const checks = await layoutChecks({
      config, repoRoot: REPO_ROOT, final: staged, placement: staged, panel: undefined, logDir,
      engineProjects: [], engineLogs: [], enginePython: "", engineDir: "",
    })
    const standing = checks.filter((c) => c.status !== "pass")
    if (checks.length === 0) refuse(config, "the board's profile listed no layout check; a package no check ran on is not exported")
    if (standing.length > 0) {
      refuse(config, `${standing.length} of the board's ${checks.length} profile check(s) did not pass on the approved board: ${standing.map((c) => `${c.name} ${c.status} (${c.detail})`).join(" | ")}`)
    }
    const out = path.join(scratch, "out")
    fs.mkdirSync(out)
    const files = [...exportGerbers(staged, fabLayers(fs.readFileSync(staged, "utf8"), board), out), ...exportDrills(staged, out), exportNetlist(staged, out, config.basename)]
    const { widthMm, heightMm } = boardSize(staged, scratch)
    const contents = { board, boardSha256: sha256Text(fs.readFileSync(board)), widthMm, heightMm, priceBreak: priceBreakLine(widthMm, heightMm), files, checks, run }
    fs.writeFileSync(path.join(out, MANIFEST_FILE), manifestText(config, contents))
    const zipName = `${config.basename}-fab.zip`
    zipInto(path.join(scratch, zipName), out, [...files.map((f) => f.name), MANIFEST_FILE])
    const fab = path.join(config.dir, FAB_DIR)
    fs.mkdirSync(fab, { recursive: true })
    const zip = path.join(fab, zipName)
    const manifest = path.join(fab, MANIFEST_FILE)
    fs.copyFileSync(path.join(scratch, zipName), zip)
    fs.copyFileSync(path.join(out, MANIFEST_FILE), manifest)
    return { zip, manifest, ...contents }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}
