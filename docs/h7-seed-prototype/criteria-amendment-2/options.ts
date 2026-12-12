/**
 * Panel 3 of ./criteria-amendment-2.ts: the proposal's two options for where the parts too tall for the top face go
 * (./proposal.md, "For the owner to choose", lines 308-365), as two underside plans of equal size and identical
 * styling, side by side, neither marked. Each title and plain-words line is read from ./proposal.md by line number and
 * refused if the line no longer says it; every figure is held to the proposal line it is quoted from.
 *
 * Both plans are seen from above through the board, as panel 1 is. Both draw the same base: the box, the main outline,
 * the three underside zones at their new bounds (I-4, I-5), and the audio_in and audio_out top-face zone rectangles
 * (unchanged). The one difference is which area is filled amber: underside_tall in option 1, the two rectangles the
 * proposal measured under in option 2.
 */
import fs from "node:fs"
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import type { Pt } from "../pot-legs-at-seed/svg.ts"
import { AUDIO_IN_ZONE, AUDIO_OUT_ZONE, ZONES } from "./figures.ts"
import { C, label, pg } from "./page.ts"

function fail(what: string): never {
  throw new Error(`criteria-amendment-2 options.ts: ${what}; the drawing does not default it`)
}
/** Revision 2, which this drawing shows; ./proposal.md is revision 3 since G332 (CR-SEED-G332-PLACEMENT). */
const PROPOSAL = fs.readFileSync(path.join(import.meta.dir, "proposal-revision-2.md"), "utf8").split("\n")
/** proposal.md lines a..b joined, refused unless they contain `must`. */
const quote = (a: number, b: number, must: string): string => {
  const s = PROPOSAL.slice(a - 1, b).map((l) => l.trim()).join(" ").replace(/^## /, "")
  if (!s.includes(must)) fail(`proposal.md:${a}-${b} no longer contains "${must}"`)
  return s
}
/** `text` after proposal.md:a..b is held to contain `must`: the drawing's own wording of a figure that line states. */
const checked = (a: number, b: number, must: string, text: string): string => {
  quote(a, b, must)
  return text
}
const PICK = "#e0a800"
/** Each plan's heading block: at most 2 title lines and 3 plain-words lines, so both plans start at the same y. */
const TITLE_MAX = 2
const PLAIN_MAX = 3
type Map2 = (x: number, y: number) => Pt

/** Word-wraps to about `chars` characters a line. */
const wrap = (s: string, chars: number): readonly string[] => {
  const out: string[] = []
  let cur = ""
  for (const w of s.split(" ")) {
    if (cur.length > 0 && cur.length + 1 + w.length > chars) { out.push(cur); cur = w } else cur = cur.length === 0 ? w : `${cur} ${w}`
  }
  if (cur.length > 0) out.push(cur)
  return out
}

interface Option {
  readonly title: string
  readonly plain: string
  readonly picked: readonly Rect[]
  readonly caption: string
  readonly inZone: readonly { readonly at: readonly [number, number]; readonly lines: readonly string[] }[]
  readonly figures: readonly string[]
}

const [seedZ, tallZ, codecZ] = ZONES
if (seedZ === undefined || tallZ === undefined || codecZ === undefined) fail("ZONES is not seed, underside_tall, codec_path")

const OPTIONS: readonly Option[] = [
  {
    title: quote(316, 316, "Option 1: all into the central underside_tall zone"),
    plain: quote(318, 319, "In plain words: every part that no longer fits on top goes into the one underside rectangle"),
    picked: [tallZ.now],
    caption: "Filled amber: where the parts go in this option, the underside_tall zone.",
    inZone: [{ at: [25.2, 30], lines: ["all 17 parts here,", "beside the 10 parts", "already in it"] }],
    figures: [
      quote(325, 325, "754 + 165.2 + 332.75 = 1,251.95 of 1,479 mm2, 85 %").replace(/^- /, "").replace(/ Task 7's.*$/, ""),
      checked(322, 324, "That breaks the approved inputs-right / outputs-left rule outright", "J8 J9 C20 C22 leave the input side (audio_in runs from x 74.97) and share one zone with the output parts: that breaks the approved inputs-right / outputs-left rule (proposal.md:322-324)."),
      quote(328, 328, "Whether a finger reaches a shunt 8.64 tall").replace(/^- /, ""),
    ],
  },
  {
    title: quote(344, 344, "Option 2: on the underside, near their own circuits, unzoned"),
    plain: quote(346, 347, "In plain words: each part flips to the underside and is meant to stay near its own circuit"),
    picked: [AUDIO_IN_ZONE, AUDIO_OUT_ZONE],
    caption: "Filled amber: the areas the proposal measured, under the audio_in and audio_out zones; no zone holds the parts there.",
    inZone: [
      { at: [AUDIO_IN_ZONE.xMin + 14.5, 30], lines: ["under audio_in:", "889 mm2 room,", "220 outside", "every zone;", "need 121.5"] },
      { at: [2.6, 30], lines: ["under audio_out:", "756 mm2 room,", "145 outside", "every zone;", "need 212.25"] },
    ],
    figures: [
      checked(356, 358, "889 mm2, of which 220 lies outside every underside zone", "Under audio_in: 889 mm2, 220 outside every underside zone; need 121.5 (J8 J9 C20 C22) (proposal.md:356-358)."),
      checked(359, 361, "756 mm2, of which 145 lies outside every underside zone", "Under audio_out: 756 mm2, 145 outside every underside zone; need 212.25 (J10 J11 C26 C30 C32 C34 C35), more than the 145 (proposal.md:359-361)."),
      checked(350, 352, "is NOT ENFORCED", "Nothing confines them: the inputs-right / outputs-left separation is expected from the placer, not enforced (proposal.md:350-352)."),
      checked(362, 362, "The power caps (121.0) and J12 J14 (43.2)", "Power caps C1 C4 C6 C8 (121.0) and J12 J14 (43.2) near their nets: room not measured (proposal.md:362)."),
    ],
  },
]
quote(358, 358, "Need there: 121.5")
quote(360, 360, "Need there: 212.25")

function base(m: Map2): void {
  const X = BOX.insideX.value
  const Y = BOX.insideY.value
  const W = BOX.walls.value
  const r = (q: Rect, s: Parameters<typeof pg.rect>[4]): void => pg.rect(...m(q.xMin, q.yMin), ...m(q.xMax, q.yMax), s)
  pg.rect(...m(-W, -W), ...m(X + W, Y + W), { fill: "#b9b9b9" })
  pg.rect(...m(0, 0), ...m(X, Y), { fill: "#ffffff", stroke: "#777777", width: 1 })
  pg.poly(MAIN_OUTLINE.map((p) => m(p.x, p.y)), { stroke: "#555555", width: 1.2, dash: "3,3" })
  r(tallZ.now, { stroke: C.tall, width: 2, fill: C.tall, opacity: 0.05 })
  r(codecZ.now, { stroke: C.codec, width: 2, fill: C.codec, opacity: 0.05 })
  r(seedZ.now, { stroke: C.seed, width: 2, fill: C.seed, opacity: 0.08 })
  for (const z of [AUDIO_IN_ZONE, AUDIO_OUT_ZONE]) r(z, { stroke: "#666666", width: 1.2, dash: "2,3" })
  label(...m(X / 2, -0.6), "rear wall", { size: 11, weight: 700, anchor: "middle", halo: false })
  label(...m(X / 2, Y + 1.9), "front wall (player side)", { size: 11, weight: 700, anchor: "middle", halo: false })
  label(...m(tallZ.now.xMin + 1, tallZ.now.yMax - 1.2), "underside_tall", { size: 11, weight: 700, fill: C.tall })
  label(...m(codecZ.now.xMin + 1, codecZ.now.yMax - 1.2), "codec_path", { size: 11, weight: 700, fill: C.codec })
  label(...m(seedZ.now.xMin + 1, seedZ.now.yMax - 1.2), "seed zone", { size: 11, weight: 700, fill: C.seed })
  label(...m(AUDIO_IN_ZONE.xMax - 1, AUDIO_IN_ZONE.yMax + 2.6), "audio_in zone (top face)", { size: 11, fill: "#555555", anchor: "end" })
  label(...m(AUDIO_OUT_ZONE.xMin + 1, AUDIO_OUT_ZONE.yMax + 2.6), "audio_out zone (top face)", { size: 11, fill: "#555555" })
}

function one(o: Option, px: number, py: number, sc: number, chars: number): number {
  const titleLines = wrap(o.title, chars - 10)
  const plainLines = wrap(o.plain, chars)
  if (titleLines.length > TITLE_MAX || plainLines.length > PLAIN_MAX) fail(`"${o.title}" needs ${titleLines.length} title and ${plainLines.length} plain lines; the heading block holds ${TITLE_MAX} and ${PLAIN_MAX}`)
  titleLines.forEach((t, i) => label(px - 2.25 * sc, py + i * 20, t, { size: 15, weight: 700, halo: false }))
  const p0 = py + titleLines.length * 20
  plainLines.forEach((t, i) => label(px - 2.25 * sc, p0 + i * 18, t, { size: 12.5, halo: false }))
  const top = py + TITLE_MAX * 20 + PLAIN_MAX * 18 + 30
  const m: Map2 = (x, y) => [px + x * sc, top + y * sc]
  base(m)
  for (const q of o.picked) pg.rect(...m(q.xMin, q.yMin), ...m(q.xMax, q.yMax), { stroke: PICK, width: 3, fill: PICK, opacity: 0.35 })
  for (const z of o.inZone) z.lines.forEach((t, i) => label(...m(z.at[0], z.at[1] + i * 2.0), t, { size: 12.5, weight: 700 }))
  const below = m(0, BOX.insideY.value + BOX.walls.value)[1] + 34
  label(px - 2.25 * sc, below, o.caption, { size: 12.5, weight: 700, halo: false })
  const figs = o.figures.flatMap((f) => wrap(`- ${f}`, chars))
  figs.forEach((t, i) => label(px - 2.25 * sc, below + 20 + i * 18, t, { size: 12.5, halo: false }))
  return below + 20 + figs.length * 18
}

/** Draws the two plans side by side from (x0, y0), each `sc` px per mm, `gap` apart; returns the y below them. */
export function options(x0: number, y0: number, sc: number, gap: number): number {
  const w = (BOX.insideX.value + 2 * BOX.walls.value) * sc
  const chars = Math.floor(w / (12.5 * 0.55))
  const bottoms = OPTIONS.map((o, i) => one(o, x0 + 2.25 * sc + i * (w + gap), y0, sc, chars))
  return Math.max(...bottoms)
}
