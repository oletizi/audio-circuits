/**
 * One routed h7 Seed stack module board, read off its `.kicad_pcb` for the cross-board checks (plan 4 Task 7,
 * `./stack-check.ts`): its footprints (reference, footprint name, face, pose, pads with their nets, courtyard box) and its
 * Edge.Cuts extent. It changes nothing on the board.
 *
 * WHICH FILE: the approved candidate, the board the owner gave his verdict on and the one that will be fabricated. Its
 * path is the `kicad-pcb` row of the board directory's `LAYOUT-APPROVAL.md` (`tools/pcb/layout-approval.ts`), and its bytes
 * are held to that row's sha256 before anything is read: a check of a board other than the approved one says nothing
 * about what is fabricated. `routedBoardFromFile` reads any file without that binding, for the negative controls, which
 * work on copies.
 */
import fs from "node:fs"
import path from "node:path"
import { child, children, parseSexpr, type SNode } from "../../lib/kicad/sexpr.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { LAYOUT_APPROVAL_FILE, readLayoutApproval } from "../pcb/layout-approval.ts"
import { sha256Text } from "../pcb/input-set.ts"
import { placedCourtyards } from "../pcb/board-outline.ts"
import { toBoard } from "../pcb/pour-geometry.ts"

export interface RoutedPad {
  readonly number: string
  /** The pad's centre in the board's own KiCad frame. */
  readonly x: number
  readonly y: number
  /** The net as KiCad writes it, with its leading "/" for a schematic net; undefined where the pad carries no net. */
  readonly net: string | undefined
}

export interface RoutedFootprint {
  readonly ref: string
  readonly fpid: string
  readonly layer: string
  readonly x: number
  readonly y: number
  readonly rotation: number
  readonly locked: boolean
  readonly boardOnly: boolean
  readonly pads: readonly RoutedPad[]
  /** The courtyard's box in the board's own frame; undefined for a footprint that draws none. */
  readonly courtyard: { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number } | undefined
}

export interface RoutedBoard {
  readonly board: LaidOutBoard
  readonly path: string
  readonly footprints: readonly RoutedFootprint[]
  /** The Edge.Cuts extent in the board's own frame. */
  readonly outline: { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number }
}

/** A board's directory under `drafted/h7-seed-stack/`. */
export const boardDirName = (board: LaidOutBoard): string => `h7-seed-stack-${board.replace("_", "-")}`

const num = (v: string | undefined, where: string): number => {
  const n = Number(v)
  if (v === undefined || !Number.isFinite(n)) throw new Error(`${where}: ${String(v)} is not a number`)
  return n
}

function footprintOf(node: SNode, where: string): RoutedFootprint {
  const ref = node.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")?.atoms[1]
  if (ref === undefined) throw new Error(`${where}: a footprint ${node.atoms[0] ?? "?"} carries no Reference property`)
  const at = child(node, "at")?.atoms ?? []
  const x = num(at[0], `${where} ${ref} (at)`)
  const y = num(at[1], `${where} ${ref} (at)`)
  const rotation = at[2] === undefined ? 0 : num(at[2], `${where} ${ref} rotation`)
  const layer = child(node, "layer")?.atoms[0]
  if (layer === undefined) throw new Error(`${where}: footprint ${ref} has no (layer ...), so its face is unknown`)
  const pads = children(node, "pad").map((pad) => {
    const local = child(pad, "at")?.atoms ?? []
    const [px, py] = toBoard([num(local[0], `${where} ${ref} pad`), num(local[1], `${where} ${ref} pad`)], [x, y], rotation)
    const number = pad.atoms[0]
    if (number === undefined) throw new Error(`${where}: a (pad ...) of footprint ${ref} carries no pad number, so its bus pin and net cannot be matched`)
    return { number, x: round(px), y: round(py), net: child(pad, "net")?.atoms.at(-1) }
  })
  const lockedNode = child(node, "locked")
  const fpid = node.atoms[0]
  if (fpid === undefined) throw new Error(`${where}: the (footprint ...) node of ${ref} carries no footprint name, so its footprint cannot be compared with the bus's or the census's`)
  return {
    ref,
    fpid,
    layer,
    x,
    y,
    rotation,
    locked: node.atoms.includes("locked") || lockedNode?.atoms[0] === "yes",
    boardOnly: child(node, "attr")?.atoms.includes("board_only") ?? false,
    pads,
    courtyard: undefined,
  }
}

function outlineOf(root: SNode, where: string): RoutedBoard["outline"] {
  const xs: number[] = []
  const ys: number[] = []
  for (const g of root.nodes.filter((n) => /^gr_(poly|line|rect)$/.test(n.name) && child(n, "layer")?.atoms[0] === "Edge.Cuts")) {
    for (const key of ["start", "end"]) {
      const p = child(g, key)?.atoms
      if (p !== undefined) {
        xs.push(num(p[0], `${where} Edge.Cuts`))
        ys.push(num(p[1], `${where} Edge.Cuts`))
      }
    }
    // An empty node for a shape with no (pts ...): a gr_line or gr_rect has none and gives its points by start and end
    // above, so this adds nothing for it. A malformed gr_poly with no points would add nothing too: the refusal below
    // catches it when it is the only shape, and otherwise the outline check (stack-check.ts, against MODULE_SIZES) sees
    // the extent it leaves wrong.
    for (const xy of children(child(g, "pts") ?? { name: "", atoms: [], nodes: [] }, "xy")) {
      xs.push(num(xy.atoms[0], `${where} Edge.Cuts`))
      ys.push(num(xy.atoms[1], `${where} Edge.Cuts`))
    }
  }
  if (xs.length === 0) throw new Error(`${where}: no gr_poly, gr_line or gr_rect on Edge.Cuts, so the board has no outline to place it in the stack by`)
  return { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }
}

/** Any board file, read without the approval binding (the negative controls' copies). */
export function routedBoardFromFile(board: LaidOutBoard, file: string): RoutedBoard {
  const text = fs.readFileSync(file, "utf8")
  const root = parseSexpr(text)
  const boxes = new Map(placedCourtyards(text, file).map((c) => [c.ref, c.box]))
  const footprints = children(root, "footprint").map((n) => {
    const f = footprintOf(n, file)
    return { ...f, courtyard: boxes.get(f.ref) }
  })
  return { board, path: file, footprints, outline: outlineOf(root, file) }
}

/** The approved routed board of `board`: the LAYOUT-APPROVAL.md `kicad-pcb` row's file, held to its sha256. */
export function approvedRoutedBoard(repoRoot: string, board: LaidOutBoard): RoutedBoard {
  const dir = path.join(repoRoot, "drafted", "h7-seed-stack", boardDirName(board))
  const approval = readLayoutApproval(path.join(dir, LAYOUT_APPROVAL_FILE))
  const row = approval.rows.find((r) => r.role === "kicad-pcb")
  if (row === undefined) throw new Error(`${approval.file}: no kicad-pcb row, so it names no approved board to check; the verdict is recorded with the board it binds (tools/pcb/layout-approval.ts)`)
  const file = path.resolve(dir, row.path)
  if (!fs.existsSync(file)) throw new Error(`${approval.file}: the approved board ${row.path} is not on disk at ${file}`)
  const sha = sha256Text(fs.readFileSync(file))
  if (sha !== row.sha256) {
    throw new Error(`${file}: sha256 ${sha} is not the ${row.sha256} its verdict binds (${approval.file}); the cross-board checks hold the approved bytes, the board that will be fabricated, and do not check a changed one`)
  }
  return routedBoardFromFile(board, file)
}

/** The six module boards' approved routed candidates, in LAID_OUT_BOARDS order. */
export function approvedRoutedBoards(repoRoot: string): readonly RoutedBoard[] {
  return LAID_OUT_BOARDS.map((b) => approvedRoutedBoard(repoRoot, b))
}

const round = (v: number): number => Math.round(v * 1e6) / 1e6
