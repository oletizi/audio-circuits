/**
 * THE CROSS-BOARD CHECKS (h7 Seed stack plan 4 Task 7; Review Focus 1-4): whether the six routed module boards will
 * physically stack, read off the approved candidates (`./routed-board.ts`). Each check passes alone on every per-board
 * run and can still fail here, because what it compares is shared between boards. Every figure is read from the frame
 * (`circuits/h7-seed-stack/layout/`), the bus (`circuits/h7-seed-stack/bus.ts`) or a cited record; this file chooses none.
 *
 * - header-nets: every pad of J38 and J39 carries the net `BUS_PINS` gives its bus pin through `busPinPlacement`; a
 *   reserved spare (null) carries no net or KiCad's `unconnected-...` (Review Focus 4).
 * - header-pose / standoff-pose: every header pad and every standoff hole, carried into the stack frame (`toStackFrame`,
 *   each board mirrored about its own Edge.Cuts width), is on the frame's point (`partPinStackPoint`, `standoffHoles`) to
 *   0.01; the header parts are the bus's footprints, on F, locked (Review Focus 1).
 * - outline: each board's Edge.Cuts starts at the shared west and top edges (0, 0) and is its MODULE_SIZES width and
 *   depth, since the region where a neighbour stands over a part is read from it.
 * - heights: every placed part's height (the census, `heights.ts` `heightCensus`, injected as `HeightSource`) on its
 *   face. On F, the limit `heightLimit()` where another board can stand over it (the approved rule's own test, G359:
 *   its courtyard's least x below the other board's width and least y below its depth, each other board's outline read
 *   from ITS routed file), none on the rearmost board (`REARMOST`); on B, every lead within `LEAD_PROTRUSION` but the
 *   stack-through tails. A part on the board with no census line, a census part not on the board, a footprint that
 *   differs from the census's, or a part body on B is a finding, never a skip (Review Focus 2).
 * - panel-poses: the controls board's panel parts at their panel poses (Review Focus 3). THE CONTROLS BOARD IS SET ASIDE
 *   (G356) and has no layout, so this does not run, and the report names it as not run with the reason.
 * - depth: the six module boards' depth behind the panel, against the case's, the controls board excluded (G356).
 *
 * `bun tools/stack/stack-check.ts` checks the approved boards; exit 1 on any finding.
 */
import fs from "node:fs"
import path from "node:path"
import { BUS_HEADER_PARTS, BUS_PINS, busPinPlacement } from "../../circuits/h7-seed-stack/bus.ts"
import { MIN_WIDTH, MODULE_FACING, MOUNTING_HOLE_FOOTPRINT, boardOutline, busHeaderPose, partPinStackPoint, standoffHoles } from "../../circuits/h7-seed-stack/layout/anchors.ts"
import { MODULE_SIZES } from "../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { BOARD_THICKNESS, LEAD_PROTRUSION, heightLimit, pitch, toStackFrame } from "../../circuits/h7-seed-stack/layout/frame.ts"
import { REARMOST, STACK_THROUGH_FOOTPRINTS, type CensusLine } from "../../circuits/h7-seed-stack/layout/heights.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { EURORACK_MAX_DEPTH_MM } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { approvedRoutedBoards, type RoutedBoard, type RoutedFootprint } from "./routed-board.ts"

export type CheckName = "header-nets" | "header-pose" | "standoff-pose" | "outline" | "heights" | "depth"

/** Each board's parts with their heights, per face; `heightCensus` in use, a changed record in a negative control. */
export type HeightSource = (board: LaidOutBoard) => readonly CensusLine[]

export interface ControlsStatus {
  readonly laidOut: false
  readonly reason: string
}

export interface StackFinding {
  readonly board: string
  readonly check: CheckName
  readonly detail: string
}

export interface Tallest {
  readonly ref: string
  readonly height: number
}

export interface BoardFigures {
  readonly board: LaidOutBoard
  readonly header: { readonly pads: number; readonly netsChecked: number; readonly maxDelta: number }
  readonly holes: { readonly count: number; readonly maxDelta: number }
  /**
   * F, the parts' face: the tallest part anywhere, and the tallest held to the limit (undefined where none is held). On the
   * rearmost board `exemption` states why nothing is held and by how much its tallest part exceeds the limit, so the
   * exemption is reported, never a silent skip; undefined on every other board.
   */
  readonly parts: { readonly tallest: Tallest; readonly held: (Tallest & { readonly limit: number }) | undefined; readonly exemption: string | undefined }
  /** B: the longest trimmed lead against the trim, and the stack-through tails, which leave B by design. */
  readonly leads: { readonly tallest: Tallest; readonly limit: number; readonly tails: number }
}

export interface StackDepth {
  /** From the frontmost module board's B face to the top of the rearmost board's tallest part. */
  readonly modules: number
  /**
   * `modules` plus the longest reach past B on ANY board: the largest of every board's ESQ tails and trimmed leads, since any
   * of the five boards in front of the Seed board may be the frontmost.
   */
  readonly withFrontReach: number
  readonly caseDepth: number
  readonly caseSource: string
  readonly working: string
  readonly excludes: string
}

export interface StackReport {
  readonly findings: readonly StackFinding[]
  readonly boards: readonly BoardFigures[]
  readonly notRun: readonly { readonly check: string; readonly reason: string }[]
  readonly depth: StackDepth
}

const TOLERANCE = 0.01
const round = (v: number): number => Math.round(v * 1e6) / 1e6
const f3 = (v: number): string => String(Math.round(v * 1000) / 1000)
const CASE_SOURCE =
  "circuits/h7-seed-bench/layout/outline-size.ts EURORACK_MAX_DEPTH_MM, the owner's G336 (\"you have at least 16\\\" of depth to work with\"), the same case as the stack spec's owner decision 2 (docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md: \"there's at least 16 inches of depth behind the front panel\")"

/** The controls board's state: set aside (G356) while it has no layout approval; refused loudly once it has one. */
export function controlsBoardStatus(repoRoot: string): ControlsStatus {
  const approval = path.join(repoRoot, "drafted", "h7-seed-stack", "h7-seed-stack-controls", "LAYOUT-APPROVAL.md")
  if (fs.existsSync(approval)) {
    throw new Error(
      `${approval} exists, so the controls board is laid out, and tools/stack/stack-check.ts has no panel-pose check for it yet: write the check of Review Focus 3 (each panel part at axisToFootprintPose of the released arrangement, recomputed from circuits/h7-seed-stack/panel/arrangement.ts) before relying on this report`,
    )
  }
  return {
    laidOut: false,
    reason:
      "the controls board is not laid out (G356, docs/known-gaps.md: the owner set it aside): it has no LAYOUT-APPROVAL.md and no routed board, so the pose check did not run - its panel parts were not compared with axisToFootprintPose of the released arrangement, and Review Focus 3's negative control (a pot turned a quarter turn about its pad 1) was not made",
  }
}

const only = (b: RoutedBoard, ref: string): RoutedFootprint | string => {
  const found = b.footprints.filter((f) => f.ref === ref)
  const [one] = found
  return found.length === 1 && one !== undefined ? one : `${ref}: ${found.length} footprints carry this reference, not one`
}

/** The net a pad carries as BUS_PINS writes it: no net and KiCad's unconnected-... are a spare (null). */
const busNet = (net: string | undefined): string | null => (net === undefined || net === "" || net.startsWith("unconnected-") ? null : net.replace(/^\//, ""))

function frameOf(b: RoutedBoard): ReturnType<typeof boardOutline> {
  return boardOutline(b.outline.xMax)
}

function headerChecks(b: RoutedBoard, out: StackFinding[]): BoardFigures["header"] {
  const refs = busHeaderPose().map((p) => p.ref)
  const frame = frameOf(b)
  let pads = 0
  let netsChecked = 0
  let maxDelta = 0
  const parts = refs.map((ref, i) => {
    const spec = BUS_HEADER_PARTS[i]
    const fp = only(b, ref)
    if (typeof fp === "string" || spec === undefined) {
      out.push({ board: b.board, check: "header-pose", detail: typeof fp === "string" ? fp : `${ref}: no header part ${i + 1} in BUS_HEADER_PARTS` })
      return undefined
    }
    if (fp.fpid !== spec.footprint) out.push({ board: b.board, check: "header-pose", detail: `${ref} is ${fp.fpid}, not the bus's ${spec.footprint}` })
    if (fp.layer !== "F.Cu") out.push({ board: b.board, check: "header-pose", detail: `${ref} is on ${fp.layer}; its socket body stands on F, away from the panel (anchors.ts MODULE_FACING)` })
    if (!fp.locked) out.push({ board: b.board, check: "header-pose", detail: `${ref} is not locked` })
    const numbers = fp.pads.map((p) => p.number).sort()
    const want = Array.from({ length: 2 * spec.columns }, (_, k) => String(k + 1)).sort()
    if (numbers.join(",") !== want.join(",")) out.push({ board: b.board, check: "header-pose", detail: `${ref} has pads ${numbers.length} (${numbers.join(",")}), not 1 to ${2 * spec.columns} once each` })
    const off: { readonly pad: string; readonly d: number }[] = []
    for (const p of fp.pads) {
      pads++
      const at = toStackFrame({ x: p.x, y: p.y }, frame, MODULE_FACING)
      const target = partPinStackPoint(i + 1, Number(p.number))
      const d = round(Math.hypot(at.x - target.x, at.y - target.y))
      maxDelta = Math.max(maxDelta, d)
      if (d >= TOLERANCE) off.push({ pad: p.number, d })
    }
    if (off.length > 0) {
      const worst = off.reduce((a, c) => (c.d > a.d ? c : a))
      out.push({ board: b.board, check: "header-pose", detail: `${ref}: ${off.length} of ${fp.pads.length} pads off the frame's points by ${TOLERANCE} or more, the worst ${ref}.${worst.pad} by ${f3(worst.d)} (the part at (${f3(fp.x)}, ${f3(fp.y)}) rotation ${fp.rotation})` })
    }
    return { ref, fp }
  })
  for (const bp of BUS_PINS) {
    const at = busPinPlacement(bp.pin)
    const part = parts[at.part - 1]
    if (part === undefined) continue
    const pad = part.fp.pads.find((p) => p.number === String(at.pin))
    netsChecked++
    const have = pad === undefined ? "no pad" : busNet(pad.net)
    if (have !== bp.net) {
      out.push({ board: b.board, check: "header-nets", detail: `${part.ref}.${at.pin} (bus pin ${bp.pin}) carries ${have === null ? "no net" : have}, BUS_PINS gives ${bp.net === null ? "a spare (no net)" : bp.net}` })
    }
  }
  return { pads, netsChecked, maxDelta }
}

function holeChecks(b: RoutedBoard, out: StackFinding[]): BoardFigures["holes"] {
  const frame = frameOf(b)
  const reference = boardOutline(MIN_WIDTH)
  let count = 0
  let maxDelta = 0
  for (const h of standoffHoles()) {
    const fp = only(b, h.ref)
    if (typeof fp === "string") {
      out.push({ board: b.board, check: "standoff-pose", detail: fp })
      continue
    }
    count++
    if (fp.fpid !== MOUNTING_HOLE_FOOTPRINT) out.push({ board: b.board, check: "standoff-pose", detail: `${h.ref} is ${fp.fpid}, not ${MOUNTING_HOLE_FOOTPRINT}` })
    const at = toStackFrame({ x: fp.x, y: fp.y }, frame, MODULE_FACING)
    const want = toStackFrame(h.at, reference, MODULE_FACING)
    const d = round(Math.hypot(at.x - want.x, at.y - want.y))
    maxDelta = Math.max(maxDelta, d)
    if (d >= TOLERANCE) {
      out.push({ board: b.board, check: "standoff-pose", detail: `${h.ref} (the ${h.corner} hole) at (${f3(at.x)}, ${f3(at.y)}) in the stack frame, the frame's (${f3(want.x)}, ${f3(want.y)}): off by ${f3(d)}` })
    }
  }
  return { count, maxDelta }
}

function outlineChecks(b: RoutedBoard, out: StackFinding[]): void {
  const size = MODULE_SIZES[b.board]
  const o = b.outline
  const got = [o.xMin, o.yMin, o.xMax, o.yMax]
  const want = [0, 0, size.width, size.depth]
  if (got.some((v, i) => Math.abs(v - (want[i] ?? NaN)) >= TOLERANCE)) {
    out.push({ board: b.board, check: "outline", detail: `Edge.Cuts spans x ${o.xMin} to ${o.xMax}, y ${o.yMin} to ${o.yMax}; the frame gives x 0 to ${size.width}, y 0 to ${size.depth} (MODULE_SIZES, the shared west and top edges)` })
  }
}

function heightChecks(b: RoutedBoard, all: readonly RoutedBoard[], heights: HeightSource, out: StackFinding[]): Pick<BoardFigures, "parts" | "leads"> {
  const census = heights(b.board)
  const back = new Map(census.filter((l) => l.face === "back").map((l) => [l.ref, l]))
  const front = new Map(census.filter((l) => l.face === "front").map((l) => [l.ref, l]))
  const limit = heightLimit()
  const others = all.filter((o) => o.board !== b.board)
  let tallest: Tallest = { ref: "none", height: 0 }
  let held: (Tallest & { readonly limit: number }) | undefined
  let lead: Tallest = { ref: "none", height: 0 }
  let tails = 0
  const placed = new Set<string>()
  for (const fp of b.footprints) {
    if (fp.boardOnly) continue
    placed.add(fp.ref)
    const line = back.get(fp.ref)
    if (line === undefined) {
      out.push({ board: b.board, check: "heights", detail: `${fp.ref} (${fp.fpid}) is on the board and has no height in the census (circuits/h7-seed-stack/layout/heights.ts), so its height cannot be judged` })
      continue
    }
    if (line.footprint !== fp.fpid) out.push({ board: b.board, check: "heights", detail: `${fp.ref} is ${fp.fpid} on the board and ${line.footprint} in the census, so the census's ${line.height} is not this part's` })
    if (fp.layer !== "F.Cu") out.push({ board: b.board, check: "heights", detail: `${fp.ref}'s body is on ${fp.layer}, which faces the parts of the board in front; the frame gives a body no room there` })
    if (line.height > tallest.height) tallest = { ref: fp.ref, height: line.height }
    if (b.board !== REARMOST) {
      const c = fp.courtyard
      if (c === undefined) {
        out.push({ board: b.board, check: "heights", detail: `${fp.ref} draws no courtyard, so whether another board stands over it cannot be judged` })
      } else {
        const over = others.filter((o) => c.x0 < o.outline.xMax && c.y0 < o.outline.yMax).map((o) => o.board)
        if (over.length > 0) {
          if (held === undefined || line.height > held.height) held = { ref: fp.ref, height: line.height, limit }
          if (line.height > limit) {
            out.push({ board: b.board, check: "heights", detail: `${fp.ref} (${fp.fpid}) stands ${f3(line.height)} above F, ${f3(line.height - limit)} over the ${f3(limit)} limit, where the ${over.join(", ")} board(s) can stand over it (courtyard least x ${f3(c.x0)}, least y ${f3(c.y0)})` })
          }
        }
      }
    }
    const reach = front.get(fp.ref)
    if (reach === undefined) continue
    if (STACK_THROUGH_FOOTPRINTS.includes(reach.footprint)) {
      tails = Math.max(tails, reach.height)
      continue
    }
    if (reach.height > lead.height) lead = { ref: fp.ref, height: reach.height }
    if (reach.height > LEAD_PROTRUSION.value) out.push({ board: b.board, check: "heights", detail: `${fp.ref}'s leads reach ${f3(reach.height)} past B, over the ${LEAD_PROTRUSION.value} trim` })
  }
  for (const l of census) {
    if (l.face !== "back") continue
    if (l.footprint === "" && b.board === REARMOST) {
      if (l.height > tallest.height) tallest = { ref: l.ref, height: l.height }
      continue
    }
    if (!placed.has(l.ref)) out.push({ board: b.board, check: "heights", detail: `${l.ref} (${l.footprint}) is in the census and not on the board` })
  }
  const exemption = b.board !== REARMOST ? undefined : `not held to the ${f3(limit)} limit: the ${b.board} board is the rearmost (circuits/h7-seed-stack/layout/heights.ts REARMOST; the spec's owner decision 3, the Seed at the back of the stack), so no board stands behind its F face; its tallest part, ${tallest.ref} at ${f3(tallest.height)}, is ${f3(tallest.height - limit)} ${tallest.height > limit ? "over" : "under"} ${f3(limit)}`
  return { parts: { tallest, held, exemption }, leads: { tallest: lead, limit: LEAD_PROTRUSION.value, tails } }
}

function depthOf(figures: readonly BoardFigures[], out: StackFinding[]): StackDepth {
  const rear = figures.find((f) => f.board === REARMOST)
  if (rear === undefined) throw new Error(`stack-check: the rearmost board (${REARMOST}, heights.ts REARMOST) was not checked, so the stack's depth has no back`)
  const p = pitch()
  const gaps = figures.length - 1
  const modules = round(gaps * p + BOARD_THICKNESS.value + rear.parts.tallest.height)
  const reach = Math.max(...figures.map((f) => Math.max(f.leads.tails, f.leads.tallest.height)))
  const withFrontReach = round(modules + reach)
  if (withFrontReach > EURORACK_MAX_DEPTH_MM) {
    out.push({ board: "stack", check: "depth", detail: `the six module boards reach ${f3(withFrontReach)} behind their frontmost B face, past the case's ${EURORACK_MAX_DEPTH_MM}` })
  }
  return {
    modules,
    withFrontReach,
    caseDepth: EURORACK_MAX_DEPTH_MM,
    caseSource: CASE_SOURCE,
    working: `${gaps} x the ${p} pitch (frame.ts pitch(): the ${f3(p - BOARD_THICKNESS.value)} standoff plus the ${BOARD_THICKNESS.value} board) + the rearmost (${REARMOST}) board's ${BOARD_THICKNESS.value} + its tallest part on F, ${rear.parts.tallest.ref} at ${f3(rear.parts.tallest.height)} = ${f3(modules)}; with the longest reach past B on any board, ${f3(reach)} (the largest of every board's ESQ tails and trimmed leads, since any board may be frontmost), ${f3(withFrontReach)}`,
    excludes:
      "the controls board, which is set aside (G356): its distance behind the panel is undecided (controls-depth.ts finds no one distance that seats every panel part), so the six module boards' depth is stated from the frontmost module board's B face, and the controls board's distance behind the panel and its own 1.6 are to be added to it",
  }
}

/** Every cross-board check on the six routed boards; see the module comment for each. */
export function checkStack(boards: readonly RoutedBoard[], options: { readonly heights: HeightSource; readonly controls: ControlsStatus }): StackReport {
  const order = boards.map((b) => b.board)
  if (order.join(",") !== LAID_OUT_BOARDS.join(",")) {
    throw new Error(`stack-check: given the boards ${order.join(", ")}; the stack's checks hold all six module boards, ${LAID_OUT_BOARDS.join(", ")}, once each, since every check is between boards`)
  }
  const findings: StackFinding[] = []
  const figures = boards.map((b): BoardFigures => {
    outlineChecks(b, findings)
    return { board: b.board, header: headerChecks(b, findings), holes: holeChecks(b, findings), ...heightChecks(b, boards, options.heights, findings) }
  })
  const depth = depthOf(figures, findings)
  return { findings, boards: figures, notRun: [{ check: "panel-poses", reason: options.controls.reason }], depth }
}

if (import.meta.main) {
  const repo = path.resolve(import.meta.dir, "..", "..")
  const { heightCensus } = await import("../../circuits/h7-seed-stack/layout/heights.ts")
  const report = checkStack(approvedRoutedBoards(repo), { heights: heightCensus, controls: controlsBoardStatus(repo) })
  for (const b of report.boards) {
    const held = b.parts.held === undefined ? "none held (rearmost)" : `held ${b.parts.held.ref} ${f3(b.parts.held.height)} / ${f3(b.parts.held.limit)}`
    console.log(`${b.board}: header ${b.header.pads} pads, ${b.header.netsChecked} nets, max delta ${f3(b.header.maxDelta)}; holes ${b.holes.count}, max delta ${f3(b.holes.maxDelta)}; F tallest ${b.parts.tallest.ref} ${f3(b.parts.tallest.height)}, ${held}; B lead ${b.leads.tallest.ref} ${f3(b.leads.tallest.height)} / ${b.leads.limit}, tails ${f3(b.leads.tails)}`)
  }
  for (const b of report.boards) if (b.parts.exemption !== undefined) console.log(`EXEMPT ${b.board} heights: ${b.parts.exemption}`)
  for (const n of report.notRun) console.log(`NOT RUN ${n.check}: ${n.reason}`)
  console.log(`depth: ${report.depth.working}; case ${report.depth.caseDepth} (${report.depth.caseSource}); excludes ${report.depth.excludes}`)
  for (const f of report.findings) console.log(`FINDING ${f.board} ${f.check}: ${f.detail}`)
  console.log(report.findings.length === 0 ? "stack-check: no findings" : `stack-check: ${report.findings.length} finding(s)`)
  process.exit(report.findings.length === 0 ? 0 : 1)
}
