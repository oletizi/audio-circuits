/**
 * THE BUILD GUIDE AS THE PRINTED SHEET: one self-contained HTML file, printed
 * to PDF the way the stripboard packet is.
 *
 * It renders `./build-guide-doc.ts`'s blocks and decides nothing about them.
 * The stylesheet, the ruled tables and the printed box to tick come from
 * `tools/guide/guide-page.ts`, which `tools/guide/guide.ts` also uses - the
 * owner's build packets already look like this, and a second house style for a
 * second kind of board would be a difference with nothing behind it.
 *
 * **THE DRAWING IS INLINED, AND THAT IS WHY THIS EXISTS AT ALL.** A guide whose
 * drawing is a separate file is two things to hold; the owner, 2026-10-30, on
 * the stripboard packet: *"merge them. I want a single printable document"*.
 * The `plot` block takes the board's own SVG, cropped to the board, so the page
 * a person works from carries both the parts and where they go.
 */
import { CHECKBOX, image, plainTable, STYLE, tableWithHead } from "../guide/guide-page.ts"
import { escapeXml } from "../guide/svg.ts"
import type { GuideBlock, GuideDocument } from "./build-guide-doc.ts"

/**
 * Markdown emphasis the document's prose carries, as HTML.
 *
 * **THE PROSE IS SHARED WITH THE MARKDOWN RENDERER, so it is written in the one
 * notation both can read.** `**bold**` and `` `code` `` are the only two marks
 * used, and they are converted AFTER escaping so a stray `<` in a net name
 * cannot reach the page as a tag.
 */
function inline(text: string): string {
  return escapeXml(text)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
}

function block(b: GuideBlock, svg: string): string {
  if (b.kind === "para") return `<p>${inline(b.text)}</p>`
  if (b.kind === "notice") return `<div class="notice"><p>${inline(b.text)}</p></div>`
  if (b.kind === "step") return `<h3>${escapeXml(b.title)} - ${inline(b.detail)}</h3>`
  if (b.kind === "plot") return image(b.title, svg, true, true)
  const note = b.note === undefined ? "" : `<p class="note">${inline(b.note)}</p>`
  if (!b.tick) return note + plainTable(b.columns, b.rows, "fact")
  const rows = b.rows.map(
    (row) => `<tr class="item">${CHECKBOX}${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`,
  )
  return note + tableWithHead(b.columns, rows)
}

export function renderHtml(doc: GuideDocument, svg: string): string {
  const meta = doc.meta
    .map(([key, value]) => `<dt>${escapeXml(key)}</dt><dd>${escapeXml(value)}</dd>`)
    .join("\n")
  const sections = doc.sections.map((section, index) =>
    [
      `<h2>${index + 1}. ${escapeXml(section.title)}</h2>`,
      ...section.blocks.map((b) => block(b, svg)),
    ].join("\n"),
  )
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    `<title>${escapeXml(doc.title)}</title>`,
    `<style>${STYLE}</style>`,
    "</head>",
    "<body>",
    `<h1>${escapeXml(doc.title)}</h1>`,
    `<dl class="meta">${meta}</dl>`,
    ...sections,
    "</body>",
    "</html>",
    "",
  ].join("\n")
}
