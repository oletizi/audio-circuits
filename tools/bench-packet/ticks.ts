/**
 * Tick boxes for the packet, added to HTML the renderers have already produced.
 *
 * WHICH CELLS ARE TICKS AND WHICH ARE WRITE-INS. A tick answers "has this been
 * done": a part fitted, a net's pins joined, a pin left open, a hookup wire made,
 * a procedure step carried out. A write-in answers "what did you read": every
 * blank cell in the `BENCH.md` recording tables, which `markdown.ts` marks
 * `class="writable"` and `style.ts` gives print height. The two never share a
 * cell; a blank cell that is a tick is converted here and so no longer carries
 * `writable`.
 *
 * These functions edit the closed HTML shapes `markdown.ts` emits, and each
 * throws when it finds nothing to edit: a renderer whose output changed shape
 * must fail here rather than print a packet with no boxes.
 */
import { CHECKBOX } from "../guide/guide-page.ts"
import { INLINE_BOX } from "./style.ts"

const NET_HEAD = "<thead><tr><th>Net</th><th>Pins</th></tr></thead>"
const OPEN_HEAD = "<thead><tr><th>Pin</th></tr></thead>"
const DONE_HEAD_END = "<th>Done</th></tr></thead>"
const WRITABLE_CELL = '<td class="writable"></td>'

function refuse(what: string): never {
  throw new Error(
    `tools/bench-packet/ticks.ts: ${what}. The tick boxes are added to the HTML markdown.ts emits, ` +
      "and a change in that shape is made in both places; no box is guessed at.",
  )
}

/**
 * Stage output: a box before each fitted designator, and a Done column on the
 * net table and on the open-pin table. `expectedStages` is the number of stages, checked.
 */
export function tickStages(html: string, expectedStages: number): string {
  let fits = 0
  const withFits = html.replace(/<p>Fit: ([^<]*)<\/p>/g, (_whole, refs: string) => {
    fits++
    const parts = refs.split(", ").map((ref) => `<span class="part">${INLINE_BOX}${ref}</span>`)
    return `<p class="fit">Fit: ${parts.join(" ")}</p>`
  })
  if (fits !== expectedStages) refuse(`found ${fits} "Fit:" paragraphs, expected one per stage (${expectedStages})`)

  // A stage's heading and its Fit line stay with what follows them rather than ending a page.
  const headed = withFits.replace(/<p><strong>Stage (\d+):/g, '<p class="stage"><strong>Stage $1:')
  const lines = headed.split("\n")
  let inTable = false
  let tables = 0
  const out = lines.map((line) => {
    if (line === NET_HEAD || line === OPEN_HEAD) {
      inTable = true
      tables++
      return line.replace("</tr></thead>", "<th>Done</th></tr></thead>")
    }
    if (line === "</table>") inTable = false
    if (inTable && line.startsWith("<tr>") && line.endsWith("</tr>")) {
      return `${line.slice(0, -"</tr>".length)}${CHECKBOX}</tr>`
    }
    return line
  })
  if (tables === 0) refuse("found no net or open-pin table to add a Done column to")
  return out.join("\n")
}

/** Ordered procedure steps: a box before the text of each `<li>` inside an `<ol>`. */
export function tickSteps(html: string): string {
  let inOrdered = false
  let steps = 0
  const out = html.split("\n").map((line) => {
    if (line.startsWith("<ol")) inOrdered = true
    if (line === "</ol>") inOrdered = false
    if (inOrdered && line.startsWith("<li>")) {
      steps++
      return `<li>${INLINE_BOX}${line.slice("<li>".length)}`
    }
    return line
  })
  if (steps === 0) refuse("found no ordered procedure step to put a box on")
  return out.join("\n")
}

/** The hookup table's Done column: its blank cells become tick cells. */
export function tickDone(html: string): string {
  if (!html.includes(DONE_HEAD_END)) refuse("found no table whose last column is Done")
  let ticks = 0
  const out = html.split("\n").map((line) => {
    if (line.startsWith("<tr>") && line.endsWith(`${WRITABLE_CELL}</tr>`)) {
      ticks++
      return `${line.slice(0, -`${WRITABLE_CELL}</tr>`.length)}${CHECKBOX}</tr>`
    }
    return line
  })
  if (ticks === 0) refuse("found no blank Done cell to turn into a tick")
  return out.join("\n")
}
