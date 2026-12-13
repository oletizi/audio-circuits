/**
 * THE SNAP-OFF PANEL (plan 2, amendment 2, Task 6d): the main board and the two hung footswitch boards as ONE KiCad
 * board, joined by mouse-bite tabs, so the schematic's one board file holds all 299 parts. Controller ruling
 * CR-SEED-PANEL in docs/h7-seed-prototype/decisions.md (the owner may override).
 *
 * THE FRAMES. The panel's KiCad frame is the main board's box frame (`./box.ts`), unchanged: the main board sits in
 * the panel exactly where it sits in the box, so every main-board anchor is written as its box pose. Each hung board
 * is laid out in front of the main board (toward +y), at its own box x, so that it can be cut free. Its PANEL pose is
 * its BOX pose moved by a stated rigid transform, `HUNG_BOARD_TRANSFORM`: a translation of `dy` along y and no
 * rotation. The layout data keeps every hung-board figure in the box frame (`./footswitch.ts`, `./outline.ts`,
 * `./clearances.ts`), and only `toPanel` moves it, so a later height or volume check reads the box frame and maps a
 * panel position back with `toBox`.
 *
 * WHERE THE HUNG BOARDS GO, and why there. Each hung board's rear edge is `PANEL_GAP` in front of the main board's
 * front edge, at the x it has in the box. In the box both hung boards lie under the main board (x 13.5..37.5 and
 * 75.16..99.16, y 70.5..85.5), so each one's x span is inside the main board's front edge (x 9.58..103.08, at
 * y 85.66): every tab is the shortest a tab can be (the gap itself), the panel is no wider than the main board, and
 * it grows only by the gap and the hung board's depth.
 *
 * THE TABS, to PCBWay's published panel rules (https://www.pcbway.com/pcb_prototype/Panel_Requirements_for_Assembly.html,
 * fetched 2026-12-02, recorded in the plan's kicad-link report): "1.6mm space is needed between boards"; breaking
 * holes "regular diameter is 0.55mm-0.6mm"; "Holes space has to be >=0.35mm, usually we will add 5-6 holes to each
 * tab"; "Tab width has to be at least 2mm". Two tabs per hung board, each `TAB_WIDTH` wide, their centres
 * `TAB_INSET` in from the hung board's left and right edges. Each tab carries one `MOUSE_BITE_FOOTPRINT`: a row of
 * five Ø0.6 non-plated holes at 1.15 pitch (0.55 between holes, which clears the repository fab standard's 0.5
 * hole-to-hole, docs/standards/pcbway-fab-rules.md, as well as PCBWay's 0.35) on each of its two break lines, so both boards break
 * clean and the tab falls away.
 *
 * WHAT THE OUTLINE IS. One closed outer ring: the main outline with each hung board joined to its front edge through
 * its two tabs. Between a hung board's two tabs the gap is enclosed on all four sides, so it is cut as an internal
 * slot (`PANEL_SLOTS`), the same kind of Edge.Cuts contour as the footswitch-axis holes.
 */
import type { Point, Pose } from "./pose.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE } from "./outline.ts"

export type HungBoard = "fsw1" | "fsw2"
export const HUNG_BOARDS: readonly HungBoard[] = ["fsw1", "fsw2"]

export const PANEL_GAP = {
  value: 1.6,
  source: 'PCBWay panel requirements, tab route: "1.6mm space is needed between boards"',
} as const
export const TAB_WIDTH = {
  value: 6.0,
  source: 'PCBWay: "Tab width has to be at least 2mm"; 6.0 holds a row of five Ø0.6 holes at 1.15 pitch (5.2 across) with 0.4 of solid board either side',
} as const
export const TAB_INSET = {
  value: 4.0,
  source: "CR-SEED-PANEL: each tab's centre 4.0 in from its hung board's left or right edge, so the two tabs straddle the board's width and clear its standoff holes (x 8.5 from the axis) along the break line",
} as const

/** The footprint each tab carries, in the h7 Seed prototype's own library (`../footprints.pretty`). */
export const MOUSE_BITE_FOOTPRINT = "MouseBite_Tab_2x5_NPTH_D0.6mm_P1.15mm_Gap1.6mm"

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4

function bounds(ring: readonly Point[]): { xMin: number; xMax: number; yMin: number; yMax: number } {
  const xs = ring.map((p) => p.x)
  const ys = ring.map((p) => p.y)
  return { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }
}

/** The main board's front edge: the y of the outline's largest-y side, and its x span there. */
function mainFrontEdge(): { y: number; xMin: number; xMax: number } {
  const y = bounds(MAIN_OUTLINE).yMax
  const xs = MAIN_OUTLINE.filter((p) => p.y === y).map((p) => p.x)
  if (xs.length !== 2) throw new Error(`panel.ts: MAIN_OUTLINE's front edge at y ${y} has ${xs.length} vertices, not one straight edge's 2`)
  return { y, xMin: Math.min(...xs), xMax: Math.max(...xs) }
}

const HUNG_BOX_OUTLINE: Readonly<Record<HungBoard, readonly Point[]>> = { fsw1: FSW1_OUTLINE, fsw2: FSW2_OUTLINE }

/** A rigid transform from the box frame to the panel frame: no rotation, then a translation. */
export interface PanelTransform {
  readonly rotation: 0
  readonly dx: number
  readonly dy: number
  readonly source: string
}

const FRONT = mainFrontEdge()

/**
 * Each hung board's box-to-panel transform: its rear edge (box y 70.5) moved to `PANEL_GAP` in front of the main
 * board's front edge, x unchanged.
 */
export const HUNG_BOARD_TRANSFORM: Readonly<Record<HungBoard, PanelTransform>> = Object.fromEntries(
  HUNG_BOARDS.map((b) => {
    const box = bounds(HUNG_BOX_OUTLINE[b])
    if (box.xMin <= FRONT.xMin || box.xMax >= FRONT.xMax) {
      throw new Error(`panel.ts: ${b} spans x ${box.xMin}..${box.xMax}, not inside the main board's front edge ${FRONT.xMin}..${FRONT.xMax}; its tabs would not reach`)
    }
    const dy = r4(FRONT.y + PANEL_GAP.value - box.yMin)
    return [b, { rotation: 0, dx: 0, dy, source: `CR-SEED-PANEL: rear edge y ${box.yMin} to the main front edge ${FRONT.y} + gap ${PANEL_GAP.value}` }]
  }),
) as Readonly<Record<HungBoard, PanelTransform>>

/** A box-frame point of a hung board, where it lies in the panel. */
export function toPanel(board: HungBoard, p: Point): Point {
  const t = HUNG_BOARD_TRANSFORM[board]
  return { x: r4(p.x + t.dx), y: r4(p.y + t.dy) }
}

/** A panel point of a hung board, where it hangs in the box: the inverse of `toPanel`. */
export function toBox(board: HungBoard, p: Point): Point {
  const t = HUNG_BOARD_TRANSFORM[board]
  return { x: r4(p.x - t.dx), y: r4(p.y - t.dy) }
}

/** A box-frame pose on a hung board, in the panel: moved, not turned and not flipped, because the transform is a translation. */
export function poseToPanel<T extends Pose>(board: HungBoard, pose: T): T {
  const p = toPanel(board, pose)
  return { ...pose, x: p.x, y: p.y }
}

/** Each hung board's outline in the panel frame. */
export const HUNG_PANEL_OUTLINE: Readonly<Record<HungBoard, readonly Point[]>> = {
  fsw1: FSW1_OUTLINE.map((p) => toPanel("fsw1", p)),
  fsw2: FSW2_OUTLINE.map((p) => toPanel("fsw2", p)),
}

export interface PanelTab {
  readonly board: HungBoard
  /** The mouse-bite footprint's reference. */
  readonly ref: string
  readonly xMin: number
  readonly xMax: number
  /** The main board's break line. */
  readonly yMain: number
  /** The hung board's break line. */
  readonly yHung: number
}

/** Two tabs per hung board, left then right, numbered MB1.. across the panel from left to right. */
export const PANEL_TABS: readonly PanelTab[] = HUNG_BOARDS.flatMap((b, i) => {
  const box = bounds(HUNG_PANEL_OUTLINE[b])
  const half = TAB_WIDTH.value / 2
  return [box.xMin + TAB_INSET.value, box.xMax - TAB_INSET.value].map((centre, j) => ({
    board: b, ref: `MB${2 * i + j + 1}`, xMin: r4(centre - half), xMax: r4(centre + half), yMain: FRONT.y, yHung: box.yMin,
  }))
})

/** Where each tab's mouse-bite footprint goes: its origin at the tab's centre, halfway across the gap. */
export const MOUSE_BITES: readonly { readonly ref: string; readonly x: number; readonly y: number }[] = PANEL_TABS.map((t) => ({
  ref: t.ref, x: r4((t.xMin + t.xMax) / 2), y: r4((t.yMain + t.yHung) / 2),
}))

const tabsOf = (b: HungBoard): readonly [PanelTab, PanelTab] => {
  const [left, right] = PANEL_TABS.filter((t) => t.board === b).sort((p, q) => p.xMin - q.xMin)
  if (left === undefined || right === undefined) throw new Error(`panel.ts: ${b} does not have two tabs`)
  return [left, right]
}

/**
 * The detour the outer ring takes, right to left along the main front edge, around one hung board: down the right
 * tab's right side, round the hung board (right side, front edge, left side), and up the left tab's left side.
 */
function detour(b: HungBoard): readonly Point[] {
  const [left, right] = tabsOf(b)
  const box = bounds(HUNG_PANEL_OUTLINE[b])
  return [
    { x: right.xMax, y: FRONT.y }, { x: right.xMax, y: box.yMin },
    { x: box.xMax, y: box.yMin }, { x: box.xMax, y: box.yMax }, { x: box.xMin, y: box.yMax }, { x: box.xMin, y: box.yMin },
    { x: left.xMin, y: box.yMin }, { x: left.xMin, y: FRONT.y },
  ]
}

/**
 * The panel's one closed outer ring: `MAIN_OUTLINE`, with its front edge (walked right to left, as the outline is
 * clockwise seen from above) detouring round each hung board, rightmost first.
 */
export const PANEL_OUTLINE: readonly Point[] = (() => {
  const ring = MAIN_OUTLINE.slice(0, -1)
  const at = ring.findIndex((p, i) => p.y === FRONT.y && p.x === FRONT.xMax && ring[i + 1]?.y === FRONT.y && ring[i + 1]?.x === FRONT.xMin)
  if (at === -1) throw new Error("panel.ts: MAIN_OUTLINE does not walk its front edge right to left as one edge")
  const order = [...HUNG_BOARDS].sort((p, q) => bounds(HUNG_PANEL_OUTLINE[q]).xMin - bounds(HUNG_PANEL_OUTLINE[p]).xMin)
  const out = [...ring.slice(0, at + 1), ...order.flatMap(detour), ...ring.slice(at + 1)].map((p) => ({ x: r4(p.x), y: r4(p.y) }))
  const first = out[0]
  if (first === undefined) throw new Error("panel.ts: an empty outline")
  return [...out, first]
})()

/** The gap between each hung board's two tabs, enclosed on four sides: an internal Edge.Cuts slot. */
export const PANEL_SLOTS: readonly { readonly name: string; readonly polygon: readonly Point[] }[] = HUNG_BOARDS.map((b) => {
  const [left, right] = tabsOf(b)
  const yHung = bounds(HUNG_PANEL_OUTLINE[b]).yMin
  const ring = [{ x: left.xMax, y: FRONT.y }, { x: right.xMin, y: FRONT.y }, { x: right.xMin, y: yHung }, { x: left.xMax, y: yHung }]
  const first = ring[0]
  if (first === undefined) throw new Error("panel.ts: an empty slot")
  return { name: `${b.toUpperCase()} tab slot`, polygon: [...ring, first].map((p) => ({ x: r4(p.x), y: r4(p.y) })) }
})

/** The three boards' own outlines in the panel frame, for telling which board a point is on. */
export const PANEL_BOARDS: readonly { readonly name: "main" | HungBoard; readonly outline: readonly Point[] }[] = [
  { name: "main", outline: MAIN_OUTLINE },
  ...HUNG_BOARDS.map((b) => ({ name: b, outline: HUNG_PANEL_OUTLINE[b] })),
]
