/**
 * The six panel pots as the board had them IN LAYOUT B, read with KiCad's pcbnew (`./board-pots.py`), paired into
 * layout B's three columns. Nothing here is typed in: a pot, pad or body circle the board lacks throws, naming it.
 *
 * A RECORD OF A SUPERSEDED STATE. The owner turned RV5, RV6, RV9 and RV10 a quarter turn (docs/known-gaps.md G324),
 * which took the front and back pots out of shared columns; the current board has no columns for this file to pair.
 * So the pots are read from the board as committed at `POT_RECORD_REVISION`, the last revision with layout B's pot
 * poses, never from the working board: the two drawings that use this file (`./pot-terminals.ts` and
 * `../pot-legs-at-seed/pot-legs-at-seed.ts`) show what the owner decided on, and no check reads them as current.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { defaultKicadPython } from "../../../lib/kicad/install.ts"

export const BOARD_FILE = "drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb"
/** The board's last revision before G324's turn (`9b6bc524`, the owner's J1/J2 placement); its pots are layout B's. */
export const POT_RECORD_REVISION = "9b6bc524"

export interface Pin { readonly number: string; readonly x: number; readonly y: number; readonly size: number; readonly drill: number }
export interface Pot {
  readonly ref: string
  readonly cx: number
  readonly cy: number
  readonly bodyR: number
  readonly pins: readonly Pin[]
  /** +1 when the pins lie toward larger y (toward the player) from the shaft, -1 otherwise. */
  readonly toward: 1 | -1
  /** The pin row's distance from the shaft, along y. */
  readonly rowOffset: number
}
export interface Column {
  readonly rear: Pot
  readonly front: Pot
  readonly xs: readonly number[]
  /** The y span both pots' legs occupy: from the front pot's pin row to the rear pot's. */
  readonly sharedFrom: number
  readonly sharedTo: number
  /** Body circle to body circle along the line of the shafts. */
  readonly bodyGap: number
}

const fail = (what: string): never => {
  throw new Error(`pot-terminals board-data.ts: ${what}; the drawing does not default it`)
}
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const numberAt = (o: Record<string, unknown>, k: string, where: string): number => {
  const v = o[k]
  return typeof v === "number" && Number.isFinite(v) ? v : fail(`${where}.${k} is not a number in pcbnew's output`)
}
const stringAt = (o: Record<string, unknown>, k: string, where: string): string => {
  const v = o[k]
  return typeof v === "string" ? v : fail(`${where}.${k} is not a string in pcbnew's output`)
}

function readBoard(repo: string): Record<string, unknown> {
  const show = spawnSync("git", ["-C", repo, "show", `${POT_RECORD_REVISION}:${BOARD_FILE}`], { encoding: "utf8", maxBuffer: 1 << 28 })
  if (show.status !== 0) fail(`git show ${POT_RECORD_REVISION}:${BOARD_FILE} exited ${String(show.status)}: ${show.stderr}`)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pot-record-"))
  try {
    const board = path.join(dir, path.basename(BOARD_FILE))
    fs.writeFileSync(board, show.stdout)
    const script = path.join(import.meta.dir, "board-pots.py")
    const run = spawnSync(defaultKicadPython(), ["-I", script, board], { encoding: "utf8" })
    if (run.status !== 0) fail(`board-pots.py exited ${String(run.status)}: ${run.stderr}`)
    const parsed: unknown = JSON.parse(run.stdout)
    return isRecord(parsed) ? parsed : fail("board-pots.py did not print a JSON object")
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

function toPot(ref: string, raw: unknown): Pot {
  if (!isRecord(raw)) return fail(`${ref} is missing from the board`)
  if (stringAt(raw, "side", ref) !== "top") fail(`${ref} is not on the top face`)
  const body = isRecord(raw["body"]) ? raw["body"] : fail(`${ref} has no F.Fab body circle`)
  const padsRaw = Array.isArray(raw["pads"]) ? raw["pads"] : fail(`${ref} has no pads`)
  const pins: Pin[] = padsRaw.map((p, i) => {
    const o = isRecord(p) ? p : fail(`${ref} pad ${i} is not an object`)
    const w = `${ref}.pads[${i}]`
    return { number: stringAt(o, "number", w), x: numberAt(o, "x", w), y: numberAt(o, "y", w), size: numberAt(o, "size", w), drill: numberAt(o, "drill", w) }
  })
  if (pins.length !== 3) fail(`${ref} has ${pins.length} pads, not the RV16AF-41's three`)
  const cx = numberAt(body, "cx", `${ref}.body`)
  const cy = numberAt(body, "cy", `${ref}.body`)
  const rowYs = new Set(pins.map((p) => p.y))
  if (rowYs.size !== 1) fail(`${ref}'s pins are not in one row across x`)
  const rowY = pins[0]?.y ?? fail(`${ref} has no first pin`)
  return { ref, cx, cy, bodyR: numberAt(body, "r", `${ref}.body`), pins, toward: rowY > cy ? 1 : -1, rowOffset: Math.abs(rowY - cy) }
}

const REFS = ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"] as const
const xsKey = (p: Pot): string => p.pins.map((q) => q.x.toFixed(3)).sort().join(",")

export function readColumns(repo: string): { pots: readonly Pot[]; columns: readonly Column[] } {
  const raw = readBoard(repo)
  const pots = REFS.map((r) => toPot(r, raw[r]))
  const groups = new Map<string, Pot[]>()
  for (const p of pots) groups.set(xsKey(p), [...(groups.get(xsKey(p)) ?? []), p])
  const columns: Column[] = []
  for (const [key, group] of groups) {
    if (group.length !== 2) fail(`pin columns ${key} carry ${group.length} pots, not a front and a rear one`)
    const [a, b] = group
    if (a === undefined || b === undefined) return fail(`pin columns ${key} lost a pot`)
    const rear = a.cy < b.cy ? a : b
    const front = a.cy < b.cy ? b : a
    const rearRow = rear.cy + rear.toward * rear.rowOffset
    const frontRow = front.cy + front.toward * front.rowOffset
    columns.push({
      rear, front,
      xs: rear.pins.map((p) => p.x).sort((m, n) => m - n),
      sharedFrom: Math.min(rearRow, frontRow),
      sharedTo: Math.max(rearRow, frontRow),
      bodyGap: front.cy - rear.cy - rear.bodyR - front.bodyR,
    })
  }
  if (columns.length !== 3) fail(`${columns.length} pot columns found, not layout B's three`)
  return { pots, columns: columns.sort((m, n) => (m.xs[0] ?? 0) - (n.xs[0] ?? 0)) }
}
