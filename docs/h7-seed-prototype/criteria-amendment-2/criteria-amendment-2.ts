/**
 * Draws one page for the owner's question on ./proposal.md (revision 2 of the proposed amendment to the approved
 * placement criteria after the pot swap, G329-G331): what each proposed change does on the h7 Seed prototype's main
 * board, old faint and new solid. (1) the main board from above; (2) the parts too tall for the new 7.4 top room;
 * (3) the proposal's two options for where they go, side by side; (4) a side section; (5) a legend by item number.
 *
 * Nothing here edits the board, the criteria files, APPROVAL.md or the layout data. Labels are checked for overlap and
 * for running off the page; the result is printed.  Run:  bun docs/h7-seed-prototype/criteria-amendment-2/criteria-amendment-2.ts
 */
import path from "node:path"
import { writeAndRender } from "../pot-legs-at-seed/svg.ts"
import { headers } from "./headers.ts"
import { options } from "./options.ts"
import { label, labelCount, offPage, overlaps, pg } from "./page.ts"
import { plan } from "./plan.ts"
import { section } from "./section.ts"

const LEFT = 40
const W = pg.width - 2 * LEFT
const heading = (y: number, s: string): void => label(LEFT, y, s, { size: 18, weight: 700, halo: false })

label(LEFT, 44, "The proposed amendment to the placement criteria after the pot swap (G329-G331): what each change does on the main board", { size: 25, weight: 700, halo: false })
const intro = [
  "The proposal is ./proposal.md (revision 2), beside this drawing. Nothing in it is applied: floorplan-intent.json, placement-rules.json and APPROVAL.md are unedited. Item numbers (R-2, I-4 ...) are the proposal's.",
  "Old is faint grey and dashed; new is solid. To scale; mm. Box frame: x from the left wall's inner face, y from the rear wall's inner face toward the player.",
  "Open under all of it (proposal.md:53-54): the pot's axis boss. If the Ø2 boss is real and has no hole, the pot body stands 3.5 off the board, and the 8.4 depth moves with it.",
  "Nothing in this drawing has been reviewed.",
]
intro.forEach((t, i) => label(LEFT, 74 + i * 20, t, { size: 14, halo: false }))

// 1. plan
const y1 = 74 + intro.length * 20 + 30
heading(y1, "1. The main board from above: the new pots and buttons (G331), the Seed's new place, and three underside zones at old and new bounds (I-4, I-5)")
label(LEFT, y1 + 22, "The Seed and the two underside zones are under the board, drawn through it. Zone figures: the proposal's fractions of the main outline's bounding box, x 1.5..111.16, y 0.6..85.66 (floorplan-intent.json:116-118).", { size: 12.5, halo: false })
const S1 = 11.5
const b1 = plan(LEFT + 600, y1 + 70, S1)

// 2. too-tall parts
const y2 = b1 + 60
heading(y2, "2. The parts that must leave the top face: the board is now 8.4 below the lid instead of 10.7, so the top-face limit drops from 9.7 to 7.4 (R-2)")
const b2 = headers(LEFT, y2 + 10, W, 22)

// 3. options
const y3 = b2 + 50
heading(y3, "3. For the owner to choose: where on the underside those seventeen parts go (proposal.md:308-365). The two options are drawn alike; neither is marked.")
label(LEFT, y3 + 22, "Both plans: the board from above, through it; the underside zones at their new bounds; the audio_in and audio_out zones (top face, unchanged) grey dotted.", { size: 12.5, halo: false })
const b3 = options(LEFT, y3 + 56, 10, 90)

// 4. section
const y4 = b3 + 60
heading(y4, "4. Side section: the board's depth under the lid, the top-face limit, and the room under the board, old and new (R-2, R-5), with J8 to scale")
const b4 = section(LEFT + 330, y4 + 30, 20)

// 5. legend
const y5 = b4 + 50
heading(y5, "5. Which proposal item each drawn change is")
const drawn = [
  "R-2: the top-face height limit, 9.7 -> 7.4 (panels 2 and 4).",
  "R-5: the room under the board, 18.7 / 15.7 -> 21.0 / 18.0, judged as 20.0 / 17.0 net of the 1 mm tolerance (panel 4).",
  "I-2, M2, M3, M7 and \"For the owner to choose\": the six headers and eleven 5 x 11 electrolytics leave the top face; where they go is option 1 or option 2 (panels 2 and 3).",
  "I-4: the seed zone moves with the Seed, y 54.93..73.80 -> 51.09..69.98 (panel 1).",
  "I-5: the underside_tall and codec_path zones' front edge, y 54.19 -> 50.36, clear of the moved seed zone (panels 1 and 3).",
  "Already decided by the owner, not a proposal item: the pots, the buttons and the Seed where G329-G331 put them (panel 1).",
]
const textOnly = [
  "R-1: the list of owner-placed part pairs allowed to overlap names G331 instead of G324, drops \"J2 under the front pots\", and names the four pot-tab-over-jack-tab pairs.",
  "R-3: no part may sit under a pot body any more, because the new pot's body rests on the board (open: the axis boss).",
  "R-6: the source line for the fixed enclosure parts cites the owner's G330 and G331 pot and button positions.",
  "I-1: the Seed block's note says the Seed moved 3.834 toward the rear wall.",
  "I-3: the fixed-parts block's note cites G330 and G331.",
  "I-7: the same overlap list change as R-1.",
]
const notDrawn = [
  "R-4: a part under a footswitch collar, 2.61 -> 0.31 tall (contingent on the open hung-board question).",
  "R-7, I-8, M4: the area and fill figures are re-measured after the board is regenerated; the new figures are not on record yet.",
  "M1: the sentence on anchor pairs the overlap check reports. I-6: the sentence on parts with no zone, 9.7 -> 7.4 and 15.7 -> 17.0 net.",
]
let y = y5 + 26
const groups: readonly (readonly [string, readonly string[]])[] = [["Drawn:", drawn], ["Text-only changes, nothing to draw:", textOnly], ["Other items, not drawn here:", notDrawn]]
for (const [title, list] of groups) {
  label(LEFT, y, title, { size: 14, weight: 700, halo: false })
  y += 20
  for (const t of list) { label(LEFT + 20, y, t, { size: 13, halo: false }); y += 19 }
  y += 8
}
if (y > pg.height) throw new Error(`criteria-amendment-2.ts: the page is ${pg.height} tall but the content reaches ${y}`)

const ov = overlaps()
const off = offPage()
for (const o of ov) console.log(`LABEL OVERLAP: ${o}`)
for (const o of off) console.log(`LABEL OFF PAGE: ${o}`)
console.log(`label check: ${labelCount()} labels, ${ov.length} overlapping pairs, ${off.length} off the page; content height ${Math.round(y)} of ${pg.height}`)
writeAndRender(pg, path.join(import.meta.dir, "criteria-amendment-2"))
