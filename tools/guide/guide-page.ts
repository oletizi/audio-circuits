/**
 * THE PRINTED PAGE ITSELF: the stylesheet, the checkbox, and the three table
 * shapes every generated build guide in this repository is built from.
 *
 * **IT IS SHARED BECAUSE THERE IS MORE THAN ONE GUIDE NOW.** `./guide.ts`
 * renders the stripboard packet and `tools/pcb/build-guide-html.ts` renders the
 * PCB one. They describe different artifacts and share almost no content, but
 * they are the same DOCUMENT - the same paper, the same ruled tables, the same
 * printed box to tick - and a second stylesheet would be a second place for
 * one fact to drift. The fact a reader acts on is the paper size, by loading a
 * tray; `./paper.ts`'s `GUIDE_PAPER` is where it lives and this is the only
 * stylesheet that reads it.
 *
 * Nothing here knows what either guide is about. A helper that needed to would
 * belong in the guide that needs it, which is why `checklistSection` and the
 * stand-in-group block stayed in `./guide.ts`.
 */
import { GUIDE_PAPER } from "./paper.ts"
import { escapeXml } from "./svg.ts"

// THE PAPER IS NAMED ONCE, in `./paper.ts`'s `GUIDE_PAPER`, and reaches both
// this stylesheet and the printed notice from there. The notice says what
// paper this document is on; the stylesheet is what makes that true. Two
// literals would be two places for one fact to be wrong, and the fact is one
// a reader acts on by loading a tray.
export const STYLE = `
@page { size: ${GUIDE_PAPER.cssSize}; margin: 0.5in; }
* { box-sizing: border-box; }
body { font: 11pt/1.35 "Helvetica Neue", Arial, sans-serif; color: #000; background: #fff; margin: 0 auto; max-width: 7.5in; padding: 0.25in 0; }
h1 { font-size: 18pt; margin: 0 0 4pt; }
h2 { font-size: 14pt; margin: 18pt 0 6pt; border-bottom: 1.5pt solid #000; padding-bottom: 2pt; }
h3 { font-size: 12pt; margin: 14pt 0 4pt; }
h1, h2, h3 { page-break-after: avoid; break-after: avoid; }
thead { display: table-header-group; }
.meta { margin: 0; }
.meta dt { font-weight: bold; float: left; clear: left; width: 1.1in; }
.meta dd { margin: 0 0 2pt 1.1in; font-family: Menlo, Consolas, monospace; font-size: 9.5pt; }
figure.layout { margin: 12pt 0 0; page-break-inside: avoid; break-inside: avoid; }
figure.layout svg { display: block; width: 100%; height: auto; max-height: 9.2in; }
figure.layout.under-heading svg { max-height: 8.2in; }
figure.layout figcaption { font-weight: bold; margin-bottom: 4pt; }
.page { page-break-before: always; break-before: page; }
table { border-collapse: collapse; width: 100%; font-size: 10pt; }
th, td { border: 0.75pt solid #000; padding: 3pt 5pt; text-align: left; vertical-align: top; }
th { font-weight: bold; }
tr { page-break-inside: avoid; break-inside: avoid; }
td.tick { width: 0.3in; text-align: center; }
.box { display: inline-block; width: 11pt; height: 11pt; border: 1.25pt solid #000; vertical-align: middle; }
td.blank { width: 1.3in; }
.none { font-style: italic; }
p.note { margin: 0 0 5pt; }
.conditions { font-style: italic; }
.notice { border: 2pt solid #000; padding: 7pt 9pt; margin: 12pt 0 0; page-break-inside: avoid; break-inside: avoid; }
.notice h2 { margin: 0 0 5pt; border-bottom: 0.75pt solid #000; }
.notice p { margin: 0 0 5pt; }
.notice p:last-child { margin-bottom: 0; }
.notice code { font-family: Menlo, Consolas, monospace; font-size: 9.5pt; }
p.build-line { font-size: 12pt; font-weight: bold; margin: 10pt 0 2pt; }
p.build-line .write-in { font-weight: normal; }
.write-in { display: inline-block; min-width: 2in; border-bottom: 1pt solid #000; }
.write-in.wide { min-width: 4in; }
ul.states { margin: 0 0 6pt; padding-left: 22pt; }
ul.states li { margin-bottom: 3pt; }
p.mark-one { font-style: italic; margin: 0 0 4pt; }
p.parts { margin: 0 0 5pt; }
.group { page-break-inside: avoid; break-inside: avoid; margin-bottom: 10pt; }
pre.notes { font-family: Menlo, Consolas, monospace; font-size: 9.5pt; line-height: 1.4; white-space: pre-wrap; margin: 4pt 0 0; }
@media print { body { padding: 0; max-width: none; } }
`

export const CHECKBOX = '<td class="tick"><span class="box" aria-label="to do"></span></td>'

/**
 * A layout drawing with its caption.
 *
 * `underHeading` shortens it by the inch a document header takes, and that is
 * the whole of the difference. A figure at its full height cannot share a page
 * with a title block: `page-break-inside: avoid` then moves it to the next
 * sheet and leaves the first one almost empty - measured, on the PCB guide,
 * whose opening page carried five lines and nothing else.
 */
export function image(title: string, svg: string, pageBreak: boolean, underHeading = false): string {
  const cls = [
    "layout",
    ...(pageBreak ? ["page"] : []),
    ...(underHeading ? ["under-heading"] : []),
  ].join(" ")
  return `<figure class="${cls}"><figcaption>${escapeXml(title)}</figcaption>\n${svg.trim()}\n</figure>`
}

/** A table whose header row repeats on every printed page it spans. */
export function tableWithHead(columns: readonly string[], bodyRows: readonly string[]): string {
  const head = `<thead><tr><th></th>${columns.map((column) => `<th>${escapeXml(column)}</th>`).join("")}</tr></thead>`
  return ["<table>", head, "<tbody>", ...bodyRows, "</tbody>", "</table>"].join("\n")
}

export function table(columns: readonly string[], rows: readonly (readonly string[])[], cls: string): string {
  return tableWithHead(
    columns,
    rows.map((row) => `<tr class="${cls}">${CHECKBOX}${row.map((cell) => `<td>${escapeXml(cell)}</td>`).join("")}</tr>`),
  )
}

/** A table with no leading checkbox column: nothing in it is an item to tick. */
export function plainTable(columns: readonly string[], rows: readonly (readonly string[])[], cls: string): string {
  const head = `<thead><tr>${columns.map((column) => `<th>${escapeXml(column)}</th>`).join("")}</tr></thead>`
  const body = rows.map(
    (row) => `<tr class="${cls}">${row.map((cell) => `<td>${escapeXml(cell)}</td>`).join("")}</tr>`,
  )
  return ["<table>", head, "<tbody>", ...body, "</tbody>", "</table>"].join("\n")
}

