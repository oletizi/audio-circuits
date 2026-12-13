/**
 * The bench packet's stylesheet: the guide's own, plus the rules the packet's
 * markup needs and the guide's stylesheet does not carry.
 *
 * `tools/guide/guide-page.ts` is not edited for this (it produces the owner's
 * real board guides), so the packet appends its own rules to the imported
 * `STYLE`.
 *
 * `td.writable` IS THE RULE THIS FILE EXISTS FOR. `markdown.ts` emits
 * `class="writable"` on every empty table cell "for the stylesheet to give it
 * print height", and until this file nothing in the repository defined the
 * class: an empty cell has no content, so without a height it prints as a
 * hairline with nowhere to write a reading. The height is the thing a pen needs;
 * `tests/bench-packet/packet.test.ts` asserts the rule is in the emitted
 * stylesheet, not only that the class is on the cell.
 */
import { CHECKBOX, STYLE } from "../guide/guide-page.ts"

/** Height of a blank recording cell, in inches: room for a handwritten reading. */
export const WRITABLE_HEIGHT_IN = 0.36

/** The tick box as a span, for placing it inside a list item or a paragraph. */
export const INLINE_BOX = '<span class="box" aria-label="to do"></span>'

// The inline box and the table-cell box are one mechanism. If the guide ever
// changes its box markup, this fails at load rather than printing two kinds.
if (!CHECKBOX.includes(INLINE_BOX)) {
  throw new Error(
    "tools/guide/guide-page.ts's CHECKBOX no longer contains the span INLINE_BOX in " +
      "tools/bench-packet/style.ts names. The packet draws one kind of tick box; update INLINE_BOX " +
      "to match the guide's markup rather than letting two shapes of box reach the paper.",
  )
}

// `table` margin: border-collapse only collapses within one table, so abutting tables share a doubled
// rule and, with different column counts, nothing separates one table's rows from the next's.
const PACKET_RULES = `
table { margin: 0 0 10pt; }
td.writable { height: ${WRITABLE_HEIGHT_IN}in; min-width: 0.55in; }
td.tick { height: 0.3in; }
code { font-family: Menlo, Consolas, monospace; font-size: 9pt; }
ol, ul { padding-left: 22pt; margin: 0 0 6pt; }
li { margin-bottom: 4pt; break-inside: avoid; page-break-inside: avoid; }
li > .box { margin-right: 6pt; position: relative; top: -1pt; }
p.stage, p.fit { break-after: avoid; page-break-after: avoid; }
body > h1 ~ h1 { margin-top: 22pt; }
p.fit .part { white-space: nowrap; margin-right: 14pt; }
p.fit .part .box { margin-right: 4pt; }
p.quote { font-size: 13pt; margin: 4pt 0 2pt 18pt; }
p.quote-date { margin: 0 0 8pt 18pt; font-size: 10pt; }
p.ident { margin: 0 0 5pt; font-size: 8.5pt; }
p.ident code { font-size: 8.5pt; word-break: break-all; }
`

export const PACKET_STYLE = `${STYLE}${PACKET_RULES}`
