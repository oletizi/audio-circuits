/**
 * Panel 2 of ./criteria-amendment-2.ts: the parts that must leave the top face at board depth 8.4 (proposal.md:63-82,
 * 308-320), each standing on the top face in side view, to scale in height, against the old top-face limit (9.7,
 * faint) and the new one (7.4, solid): the six headers, one column each, and the eleven 5 x 11 electrolytics as one
 * column, since their height is one open figure. Where each is today is read from the committed board.
 *
 * Drawn to scale: the insulator (2.54), the post top (8.38), the shunt top (8.64), the pin pitch (2.54), the
 * electrolytic's nominal 5 x 11 case. NOT on record and drawn as a convention, said so on the page: the post's section
 * (a line), the shunt's length (across two posts), and the electrolytic's seated height (its nominal length, dashed).
 */
import { CAPS, CAP_NOMINAL, CAP_OPEN_LINE, HEADERS, INSULATOR, NEW_TOP_LIMIT, OLD_TOP_LIMIT, PITCH, POST, placedInBox, type Cap, type Header, type OnBoard } from "./figures.ts"
import { C, INK, label, pg } from "./page.ts"

const f2 = (v: number): string => v.toFixed(2)
const today = (b: OnBoard): string => (placedInBox(b) ? `today on the board at (${f2(b.x)}, ${f2(b.y)}), ${b.side}` : "today: NOT PLACED on the board")

function overBar(x0: number, x1: number, top: number, base: number, sc: number, dashed: boolean): void {
  const Y = (z: number): number => base - z * sc
  pg.rect(x0 - 4, Y(top), x1 + 4, Y(NEW_TOP_LIMIT), { stroke: C.over, width: 2, fill: C.over, opacity: 0.25, ...(dashed ? { dash: "5,3" } : {}) })
}

function header(h: Header, cx: number, base: number, sc: number): void {
  const len = h.pins * PITCH
  const x0 = cx - (len / 2) * sc
  const Y = (z: number): number => base - z * sc
  pg.rect(x0, Y(0), x0 + len * sc, Y(INSULATOR), { stroke: INK, width: 1.2, fill: "#3a3a3a", opacity: 0.85 })
  for (let i = 0; i < h.pins; i++) {
    const x = x0 + (i + 0.5) * PITCH * sc
    pg.line(x, Y(INSULATOR), x, Y(INSULATOR + POST), { stroke: "#b08a2a", width: 3 })
  }
  if (h.shunt) pg.rect(x0 + 0.1 * sc, Y(INSULATOR), x0 + 2 * PITCH * sc - 0.1 * sc, Y(h.above), { stroke: INK, width: 1.2, fill: "#2b4d8c", opacity: 0.55 })
  overBar(x0, x0 + len * sc, h.above, base, sc, false)
  label(cx, Y(h.above) - 10, `${f2(h.above)} tall: ${f2(h.above - NEW_TOP_LIMIT)} over 7.4`, { size: 12.5, weight: 700, fill: C.over, anchor: "middle" })
  const lines = [
    `${h.shunt ? `1x0${h.pins} header with shunt` : `1x0${h.pins} lead header`} (heights.ts:${h.heightLine})`,
    `page ${h.from}`,
    today(h.board),
  ]
  label(cx, base + 26, `${h.ref}  ${h.what}`, { size: 15, weight: 700, anchor: "middle" })
  lines.forEach((t, i) => label(cx, base + 46 + i * 18, t, { size: 12, anchor: "middle", fill: i === 2 ? "#8a1c1c" : INK }))
}

function caps(cs: readonly Cap[], cx: number, base: number, sc: number): void {
  const Y = (z: number): number => base - z * sc
  const w = CAP_NOMINAL.diameter * sc
  pg.rect(cx - w / 2, Y(0), cx + w / 2, Y(CAP_NOMINAL.length), { stroke: INK, width: 1.4, fill: "#4a5f7a", opacity: 0.45, dash: "6,3" })
  overBar(cx - w / 2, cx + w / 2, CAP_NOMINAL.length, base, sc, true)
  label(cx, Y(CAP_NOMINAL.length) - 10, `height NOT ON RECORD; nominal ${CAP_NOMINAL.length.toFixed(1)}: ${f2(CAP_NOMINAL.length - NEW_TOP_LIMIT)} over 7.4`, { size: 12.5, weight: 700, fill: C.over, anchor: "middle" })
  const pages = ["power", "audio_in", "audio_out"].map((p) => `${p}: ${cs.filter((c) => c.from === p).map((c) => c.ref).join(" ")}`)
  const allOut = cs.every((c) => !placedInBox(c.board))
  label(cx, base + 26, "eleven 5 x 11 electrolytics", { size: 15, weight: 700, anchor: "middle" })
  const lines = [
    ...pages,
    `case 5 x 11 nominal (parts/electrolytic-10uf-... and -22uf-...json:37);`,
    `seated height OPEN (heights.ts:${CAP_OPEN_LINE}); drawn dashed at 11.0`,
    allOut ? "today: NONE PLACED by the committed board" : "today: some placed; see the list below",
  ]
  lines.forEach((t, i) => label(cx, base + 46 + i * 18, t, { size: 12, anchor: "middle", fill: i === lines.length - 1 ? "#8a1c1c" : INK }))
}

/** Draws the panel from (x0, y0) across `width`; returns the y below it. */
export function headers(x0: number, y0: number, width: number, sc: number): number {
  const base = y0 + 40 + 12.6 * sc
  const Y = (z: number): number => base - z * sc
  pg.line(x0 + 110, base, x0 + width, base, { stroke: C.board, width: 4 })
  label(x0, base + 4, "board top face", { size: 12, fill: "#3d6b3d" })
  pg.line(x0, Y(OLD_TOP_LIMIT), x0 + width, Y(OLD_TOP_LIMIT), { stroke: C.ghost, width: 1.4, dash: "8,5" })
  label(x0, Y(OLD_TOP_LIMIT) - 6, `old top-face limit ${OLD_TOP_LIMIT} (placement-rules.json:32): faint dashed`, { size: 12.5, fill: "#777777", halo: false })
  pg.line(x0, Y(NEW_TOP_LIMIT), x0 + width, Y(NEW_TOP_LIMIT), { stroke: C.over, width: 2 })
  label(x0, Y(NEW_TOP_LIMIT) + 16, `new top-face limit ${NEW_TOP_LIMIT} (R-2): solid red`, { size: 12.5, weight: 700, fill: C.over, halo: false })
  const capW = width * 0.2
  const KEY = 330
  const step = (width - capW - KEY) / HEADERS.length
  HEADERS.forEach((h, i) => header(h, x0 + KEY + step * (i + 0.5), base, sc))
  caps(CAPS, x0 + width - capW / 2, base, sc)
  const parked = [...HEADERS.map((h) => ({ ref: h.ref, b: h.board })), ...CAPS.map((c) => ({ ref: c.ref, b: c.board }))]
  const out = parked.filter((p) => !placedInBox(p.b))
  const inBox = parked.filter((p) => placedInBox(p.b))
  const list = out.map((p) => `${p.ref} (${f2(p.b.x)}, ${f2(p.b.y)})`)
  const half = Math.ceil(list.length / 2)
  const notes = [
    `Where each is today: the committed board (${"drafted/.../h7-seed-prototype.kicad_pcb"}) does not place ${out.length} of these ${parked.length}; each is parked outside the box (inside x 0..112.66, y 0..87.16), at KiCad x, y:`,
    `   ${list.slice(0, half).join(", ")},`,
    `   ${list.slice(half).join(", ")}.${inBox.length === 0 ? "" : ` Placed in the box: ${inBox.map((p) => p.ref).join(" ")}.`}`,
    "All seventeen must leave the top face whichever option below is chosen (proposal.md:311-313); the choice is only where on the underside they go.",
    "J20 (8.64) and J21 (8.38) are over 7.4 too; they are already on the underside in the underside_jumpers block (R28), and stay there (proposal.md:71).",
    "Not on record and drawn as a convention: a post's section (a line), a shunt's length (across two posts), an electrolytic's seated height (its nominal 11.0, dashed).",
  ]
  const nb = base + 46 + 6 * 18 + 26
  notes.forEach((t, i) => label(x0, nb + i * 19, t, { size: 12.5, halo: false }))
  return nb + notes.length * 19
}
