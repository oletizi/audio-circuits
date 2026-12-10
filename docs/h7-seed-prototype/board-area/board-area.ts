/**
 * Draws one page for the owner: the room left on the h7 Seed prototype's main board against the room the parts still
 * to place need, at the owner's 2 mm finger spacing (G315). Two plan views of the main board, top face and underside,
 * both seen from above, to scale, with the free ground shaded; below them the same areas laid out as bars at the same
 * scale, so the comparison is one of length.
 *
 *     bun docs/h7-seed-prototype/board-area/board-area.ts
 *
 * writes board-area.svg and board-area.png beside this file. Every figure comes from ./area-data.ts, which measures the
 * committed board with pcbnew (./area.py) and throws if it disagrees with the Task 7 reviewer's independent measurement.
 * The Seed's volumes come from layout/owner-placement.ts. A missing figure throws, naming it.
 */
import path from "node:path"
import { OWNER_SEED_VOLUMES } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { INK, Page, writeAndRender, type Pt, type Style } from "../pot-legs-at-seed/svg.ts"
import { FIG, FIXED, GROUPS, KEEPOUTS, MAIN_BOARD, OPEN_TOP, REGIONS, SPACING, type Group } from "./area-data.ts"

const fmt = (v: number): string => Math.round(v).toLocaleString("en-US")
const MM2 = " mm²"

/** What each intent block holds, in words, for the legend; the blocks and their areas are read, these are names. */
const BLOCK_WORDS: Readonly<Record<string, string>> = {
  io: "io page: expression, HW_REV, MIDI, USB and the spares",
  panel: "panel page: the six control positions' and footswitches' resistors, caps and LED drivers",
  audio_in: "audio_in page: the input stages and selectors",
  audio_out: "audio_out page: the output stages and selectors",
  codec_path: "the six codec pages: the board codec's path, all surface-mount, underside",
  power: "power page: power entry and supplies",
  underside_tall: "the ten parts too tall for the top face, underside",
  bypass: "bypass page: the relay driver and coil diodes",
}
const words = (g: Group): string => {
  const w = BLOCK_WORDS[g.name]
  if (w === undefined) throw new Error(`board-area.ts: no words for intent block ${g.name}; add it to BLOCK_WORDS`)
  return w
}

// ---------------------------------------------------------------- page geometry
const S = 4 // px per mm, plan views and bars alike
const M = 40
const VIEW_W = 113 * S
const VIEW_H = 87 * S
const GAP = 60
const TOP = 150
const PAGE_W = 1640
const BAR_MM = 40 // every bar is 40 mm tall at the plan views' scale, so its length is its area / 40
const BAR_H = BAR_MM * S
const barLen = (a: number): number => (a / BAR_MM) * S
const BARS_TOP = TOP + VIEW_H + 110
const pg = new Page(PAGE_W, BARS_TOP + 1390)
/** The main board ends at y 85.66; a fixed part wholly beyond it (a hung board's part, a mouse bite) is not drawn. */
const MAIN_Y = Math.max(...MAIN_BOARD.flat().map((p) => p[1]))
const onMain = (f: { readonly ref: string; readonly pads: Pt[][]; readonly courtyards: { readonly F?: Pt[][]; readonly B?: Pt[][] } }): boolean => {
  const ys = [...f.pads.flat(), ...(f.courtyards.F ?? []).flat(), ...(f.courtyards.B ?? []).flat()].map((p) => p[1])
  return !f.ref.startsWith("MB") && ys.length > 0 && Math.min(...ys) < MAIN_Y
}

const FREE = "#2f9e44"
const FREE_STYLE: Style = { stroke: "#1e7a33", width: 1, fill: FREE, opacity: 0.5 }
const OPENED_STYLE: Style = { stroke: "#1e7a33", width: 0.8, dash: "3 2", fill: "url(#greenhatch)" }
const ANCHOR: Style = { stroke: "#4d4d4d", width: 1, fill: "#8c8c8c", opacity: 0.18 }
const OWNER: Style = { stroke: "#0b6e75", width: 1.5, fill: "#0b6e75", opacity: 0.22 }
const PAD: Style = { stroke: "#333333", width: 0.4, fill: "#333333", opacity: 0.85 }
const KEEP: Style = { stroke: "#a31515", width: 1.3, fill: "url(#hatch)" }
const SEED: Style = { stroke: "#0b6e75", width: 1.6, dash: "6 3" }
pg.add('<defs><pattern id="greenhatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="7" height="7" fill="#ffffff"/><line x1="0" y1="0" x2="0" y2="7" stroke="#2f9e44" stroke-width="2.4"/></pattern></defs>')

/** Rings drawn as one path with the even-odd rule, so a hole in a region stays a hole. */
const region = (rings: readonly Pt[][], map: (p: Pt) => Pt, s: Style): void => {
  const d = rings.map((r) => `M${r.map((p) => map(p).map((v) => v.toFixed(2)).join(",")).join(" L")} Z`).join(" ")
  pg.add(`<path d="${d}" fill-rule="evenodd" stroke="${s.stroke ?? "none"}" stroke-width="${s.width ?? 1}" fill="${s.fill ?? "none"}"${s.opacity === undefined ? "" : ` fill-opacity="${s.opacity}"`}${s.dash === undefined ? "" : ` stroke-dasharray="${s.dash}"`}/>`)
}

pg.text(M, 46, `h7 Seed prototype, main board: the room left, and the room the ${FIG.parts} parts still to place need`, { size: 24, weight: 700 })
pg.text(M, 76, `At the owner's ${SPACING} mm finger spacing (G315): every part's courtyard grown 1 mm a side, so neighbours sit ${SPACING} mm apart. Areas measured on the committed board with KiCad's own polygons.`, { size: 14 })
pg.text(M, 98, "Plan views and bars are drawn to one scale: 1 mm on the board is the same length everywhere on this page.", { size: 14 })

// ---------------------------------------------------------------- the two plan views
const potsOpened = FIG.opened.F - FIG.free.F
const seedOpened = FIG.opened.B - FIG.free.B
const views = [
  { face: "F", ox: M, title: "TOP FACE, seen from above", free: FIG.free.F, extra: `+ ${fmt(potsOpened)}${MM2} more under the pots and buttons (hatched), if parts may go there`, freeRings: REGIONS.F, openedRings: REGIONS.F_opened },
  { face: "B", ox: M + VIEW_W + GAP, title: "UNDERSIDE, seen from above (through the board)", free: FIG.free.B, extra: `+ ${fmt(seedOpened)}${MM2} more under the Seed (hatched), if parts may go there`, freeRings: REGIONS.B, openedRings: REGIONS.B_opened },
] as const
for (const v of views) {
  const map = (p: Pt): Pt => [v.ox + p[0] * S, TOP + p[1] * S]
  pg.text(v.ox, TOP - 24, v.title, { size: 16, weight: 700 })
  region(v.openedRings, map, OPENED_STYLE)
  region(v.freeRings, map, FREE_STYLE)
  region(MAIN_BOARD, map, { stroke: INK, width: 2 })
  const shown = FIXED.filter(onMain)
  for (const f of shown) {
    const rings = v.face === "F" ? f.courtyards.F : f.courtyards.B
    if (rings !== undefined) region(rings, map, f.ref === "J1" || f.ref === "J2" ? OWNER : ANCHOR)
    region(f.pads, map, PAD)
  }
  for (const k of KEEPOUTS.filter((q) => q.faces.includes(v.face))) region(k.rings, map, KEEP)
  if (v.face === "B") for (const vol of OWNER_SEED_VOLUMES) pg.poly(vol.polygon.map((p) => map([p.x, p.y])), SEED)
  // one label per courtyard centre; a pot and the button on its axis share a centre, so they share a label
  const labels: { x: number; y: number; text: string; owner: boolean }[] = []
  for (const f of shown) {
    const rings = v.face === "F" ? f.courtyards.F : f.courtyards.B
    if (rings === undefined) continue
    const ps = rings.flat()
    const [cx, cy] = map([(Math.min(...ps.map((p) => p[0])) + Math.max(...ps.map((p) => p[0]))) / 2, (Math.min(...ps.map((p) => p[1])) + Math.max(...ps.map((p) => p[1]))) / 2])
    const near = labels.find((l) => Math.hypot(l.x - cx, l.y - cy) < 30)
    if (near === undefined) labels.push({ x: cx, y: cy, text: f.ref, owner: f.ref === "J1" || f.ref === "J2" })
    else near.text = `${near.text}/${f.ref}`
  }
  for (const l of labels) pg.text(l.x, l.y + 4, l.text, { size: 10, anchor: "middle", fill: l.owner ? "#0b6e75" : "#333333" })
  pg.text(v.ox, TOP + VIEW_H + 26, `free at ${SPACING} mm spacing: ${fmt(v.free)}${MM2} (shaded green)`, { size: 16, weight: 700, fill: "#1e7a33" })
  pg.text(v.ox, TOP + VIEW_H + 48, v.extra, { size: 13, fill: "#1e7a33" })
}

// ---------------------------------------------------------------- plan legend
const LX = M + 2 * VIEW_W + GAP + 36
const legend: readonly { readonly s: Style; readonly text: readonly string[] }[] = [
  { s: FREE_STYLE, text: ["free ground: no fixed part, hole or keep-out", "within 1 mm"] },
  { s: OPENED_STYLE, text: ["ground under the pots and buttons (top) and", "under the Seed (underside), counted as free", "only in the second bar below"] },
  { s: ANCHOR, text: ["an anchored part's courtyard (locked)"] },
  { s: OWNER, text: ["J1, J2: the Seed's sockets, owner-placed"] },
  { s: PAD, text: ["a fixed part's lead or hole (both faces)"] },
  { s: KEEP, text: ["keep-out: footswitch axis hole, standoff hole"] },
  { s: SEED, text: ["underside: the Seed's own space"] },
]
let ly = TOP
for (const e of legend) {
  pg.rect(LX, ly - 12, LX + 30, ly + 4, e.s)
  e.text.forEach((t, i) => pg.text(LX + 40, ly + i * 17, t, { size: 13 }))
  ly += e.text.length * 17 + 12
}
pg.rect(LX, ly + 10, LX + Math.sqrt(1000) * S, ly + 10 + Math.sqrt(1000) * S, { stroke: INK, width: 1, fill: "#dddddd", opacity: 0.6 })
pg.text(LX + Math.sqrt(1000) * S + 10, ly + 30, `this square: 1,000${MM2}`, { size: 13 })
pg.text(LX + Math.sqrt(1000) * S + 10, ly + 48, `(${Math.sqrt(1000).toFixed(1)} mm a side, to scale)`, { size: 13 })

// ---------------------------------------------------------------- the bars
interface Seg { readonly area: number; readonly label: string; readonly s: Style }
const GROUP_COLOURS = ["#2a6fdb", "#d98200", "#8e44ad", "#c0392b", "#0b6e75", "#7f7f7f"]
const top5 = GROUPS.slice(0, 5)
const rest = GROUPS.slice(5)
const restArea = rest.reduce((a, g) => a + g.spaced, 0)
const needSegs: Seg[] = [
  ...top5.map((g, i) => ({ area: g.spaced, label: `${g.name} ${fmt(g.spaced)}`, s: { stroke: "#ffffff", width: 1.5, fill: GROUP_COLOURS[i] ?? INK, opacity: 0.55 } })),
  { area: restArea, label: `other ${rest.length} groups ${fmt(restArea)}`, s: { stroke: "#ffffff", width: 1.5, fill: GROUP_COLOURS[5] ?? INK, opacity: 0.45 } },
]
const bars: readonly { readonly head?: string; readonly title: string; readonly total: number; readonly segs: readonly Seg[] }[] = [
  {
    head: `AT ${SPACING} mm SPACING, THE OWNER'S`,
    title: `Free on the main board, both faces: ${fmt(FIG.free.total)}${MM2}`, total: FIG.free.total,
    segs: [{ area: FIG.free.F, label: `top ${fmt(FIG.free.F)}`, s: FREE_STYLE }, { area: FIG.free.B, label: `underside ${fmt(FIG.free.B)}`, s: { ...FREE_STYLE, opacity: 0.32 } }],
  },
  {
    title: `Free, with the ground under the pots and buttons and under the Seed opened as well: ${fmt(FIG.opened.total)}${MM2}`, total: FIG.opened.total,
    segs: [
      { area: FIG.free.F, label: `top ${fmt(FIG.free.F)}`, s: FREE_STYLE }, { area: potsOpened, label: `under pots ${fmt(potsOpened)}`, s: OPENED_STYLE },
      { area: FIG.free.B, label: `underside ${fmt(FIG.free.B)}`, s: { ...FREE_STYLE, opacity: 0.32 } }, { area: seedOpened, label: `Seed ${fmt(seedOpened)}`, s: OPENED_STYLE },
    ],
  },
  { title: `What the ${FIG.parts} parts still to place need at ${SPACING} mm spacing: ${fmt(FIG.demandSpaced)}${MM2}`, total: FIG.demandSpaced, segs: needSegs },
  {
    head: "AT NO SPACING AT ALL, FOR SCALE ONLY (each figure here measured with no spacing, so like is set against like)",
    title: `Free on the main board, both faces, fixed parts not grown: ${fmt(FIG.freeAtZero)}${MM2}`, total: FIG.freeAtZero,
    segs: [{ area: FIG.freeAtZero, label: "", s: { ...FREE_STYLE, opacity: 0.25 } }],
  },
  { title: `The same ${FIG.parts} parts' courtyards alone, touching: ${fmt(FIG.demandBare)}${MM2}`, total: FIG.demandBare, segs: [{ area: FIG.demandBare, label: "", s: { stroke: "#ffffff", width: 1, fill: "#7f7f7f", opacity: 0.4 } }] },
]
let by = BARS_TOP
const rowY: number[] = []
for (const b of bars) {
  if (b.head !== undefined) {
    by += 14
    pg.text(M, by, b.head, { size: 15, weight: 700 })
    by += 30
  }
  pg.text(M, by, b.title, { size: 15, weight: 700 })
  const y0 = by + 10
  rowY.push(y0)
  let x = M
  for (const s of b.segs) {
    const w = barLen(s.area)
    pg.rect(x, y0, x + w, y0 + BAR_H, s.s)
    // a label wider than its segment goes under the bar
    if (s.label !== "") pg.text(x + w / 2, s.label.length * 7.5 > w ? y0 + BAR_H + 18 : y0 + BAR_H / 2 + 5, s.label, { size: 13, anchor: "middle", weight: 700 })
    x += w
  }
  pg.rect(M, y0, M + barLen(b.total), y0 + BAR_H, { stroke: INK, width: 1.6 })
  by = y0 + BAR_H + 44
}
// the free lengths carried down across the need bar
const [r0, r1, r2] = [rowY[0], rowY[1], rowY[2]]
if (r0 === undefined || r1 === undefined || r2 === undefined) throw new Error("board-area.ts: the first three bars were not laid out")
for (const [area, from, label] of [[FIG.free.total, r0, `free ${fmt(FIG.free.total)}`], [FIG.opened.total, r1, `opened ${fmt(FIG.opened.total)}`]] as const) {
  const x = M + barLen(area)
  pg.line(x, from, x, r2 + BAR_H + 8, { stroke: "#1e7a33", width: 2, dash: "7 4" })
  pg.text(x, r2 + BAR_H + 24, label, { size: 12, anchor: "middle", fill: "#1e7a33", weight: 700 })
}
// from the rounded figures, so the printed subtraction checks by hand
const short = Math.round(FIG.demandSpaced) - Math.round(FIG.opened.total)
pg.dim(M + barLen(FIG.opened.total), r2 - 22, M + barLen(FIG.demandSpaced), r2 - 22, `${fmt(short)}${MM2} more than even the opened room`, M + barLen(FIG.demandSpaced), r2 - 30, { size: 13, anchor: "end" })

// ---------------------------------------------------------------- group legend and notes
let ny = by + 4
pg.text(M, ny, `The ${FIG.parts} parts by the placement intent's groups, largest first, each at ${SPACING} mm spacing (courtyards alone in brackets):`, { size: 14, weight: 700 })
ny += 24
const groupLines = [
  ...top5.map((g, i) => ({ colour: GROUP_COLOURS[i] ?? INK, text: `${g.name}: ${fmt(g.spaced)}${MM2} (${fmt(g.bare)}), ${g.count} parts - ${words(g)}` })),
  { colour: GROUP_COLOURS[5] ?? INK, text: `other ${rest.length} groups: ${fmt(restArea)}${MM2} - ${rest.map((g) => `${g.name} ${fmt(g.spaced)} (${g.count} parts)`).join(", ")}` },
]
for (const l of groupLines) {
  pg.rect(M, ny - 12, M + 26, ny + 3, { fill: l.colour, opacity: 0.55 })
  pg.text(M + 36, ny, l.text, { size: 13 })
  ny += 22
}
const notes = [
  `Pots and buttons opened: ${OPEN_TOP.join(", ")}; their leads stay taken. Seed opened: its plan on the underside; its sockets J1, J2 stay taken.`,
  `Need per part: the rectangle around its courtyard, grown 1 mm a side. Free: fixed parts' courtyards and leads grown 1 mm, so every pair is ${SPACING} mm apart. Figures rounded to whole mm².`,
]
for (const t of notes) {
  pg.text(M, ny + 8, t, { size: 12, fill: "#444444" })
  ny += 20
}

writeAndRender(pg, path.join(import.meta.dir, "board-area"))
