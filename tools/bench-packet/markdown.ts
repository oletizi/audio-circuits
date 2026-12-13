/**
 * Markdown to HTML for the two committed bench procedures.
 *
 * The supported set is closed and was measured from the two files: h1, h2,
 * paragraphs, pipe tables, ordered lists with lazy continuation lines, bullets,
 * bold and inline code. Anything else throws, naming the file, the line number
 * and the construct. It is not defaulted to plain text because a silently
 * dropped or reshaped line reaches paper someone solders from.
 *
 * A blank table cell is a recording cell, so it is emitted with
 * class="writable" for the stylesheet to give it print height.
 */

interface Block {
  /** The `## ` heading this block sits under, or null for the preamble. */
  readonly section: string | null
  readonly html: string
}

function refuse(path: string, line: number, construct: string, detail: string): never {
  throw new Error(
    `${path}:${line}: unsupported markdown construct (${construct}). ${detail} ` +
      `The bench packet renders a closed set (h1, h2, paragraphs, pipe tables, ordered lists, ` +
      `bullets, bold, inline code) and does not guess at anything else; rewrite the line in that ` +
      `set, or extend tools/bench-packet/markdown.ts with a test beside the new construct.`,
  )
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

/** Inline text: bold and code spans. Throws on every other inline construct. */
function renderInline(text: string, path: string, line: number): string {
  const parts = text.split("`")
  if (parts.length % 2 === 0) {
    refuse(path, line, "unmatched backtick", `The line has an unclosed inline code span: ${text}`)
  }
  const out = parts.map((part, index) => (index % 2 === 1 ? `<code>${escapeHtml(part)}</code>` : renderProse(part, path, line)))
  return out.join("")
}

function renderProse(text: string, path: string, line: number): string {
  if (/!\[[^\]]*\]\([^)]*\)/.test(text)) refuse(path, line, "image", `Found an image in: ${text}`)
  if (/\[[^\]]*\]\([^)]*\)/.test(text)) refuse(path, line, "link", `Found a link in: ${text}`)
  if (/<[A-Za-z/!]/.test(text)) refuse(path, line, "raw HTML", `Found a tag in: ${text}`)
  const segments = text.split("**")
  if (segments.length % 2 === 0) {
    refuse(path, line, "unmatched bold marker", `The line has an unclosed ** in: ${text}`)
  }
  return segments
    .map((segment, index) => {
      if (segment.includes("*")) refuse(path, line, "italic", `Found an emphasis marker in: ${text}`)
      const escaped = escapeHtml(segment)
      return index % 2 === 1 ? `<strong>${escaped}</strong>` : escaped
    })
    .join("")
}

function isBlank(line: string): boolean {
  return line.trim() === ""
}
const isOrdered = (line: string): boolean => /^\d+\. /.test(line)
const isBullet = (line: string): boolean => /^- /.test(line)
const isTableRow = (line: string): boolean => line.startsWith("|")
const isHeading = (line: string): boolean => /^#+( |$)/.test(line)

/** A line that opens a block of its own, so a paragraph or list item ends before it. */
function opensBlock(line: string): boolean {
  return isHeading(line) || isTableRow(line) || isBullet(line) || isOrdered(line)
}

const FOREIGN_OPENERS: readonly (readonly [RegExp, string])[] = [
  [/^```/, "fenced code block"],
  [/^>/, "blockquote"],
  [/^#+( |$)/, "heading"],
  [/^\|/, "table row"],
  [/^- /, "bullet"],
  [/^\d+\. /, "ordered list item"],
  [/^(\*{3,}|-{3,}|_{3,})\s*$/, "horizontal rule or setext underline"],
  [/^[+*] /, "list marker other than '- '"],
  [/^\d+\) /, "list marker other than 'N. '"],
]

/**
 * A continuation line (or an indented line) whose trimmed form would open a
 * block. Joining it into the parent as text would reshape a procedure step
 * silently, so it refuses.
 */
function refuseHiddenOpener(line: string, path: string, lineNo: number): void {
  const trimmed = line.trim()
  for (const [pattern, construct] of FOREIGN_OPENERS) {
    if (pattern.test(trimmed)) {
      refuse(path, lineNo, `${construct} inside a paragraph or list item, or indented`, `Found: ${line}`)
    }
  }
}

function splitRow(line: string, path: string, lineNo: number): string[] {
  const trimmed = line.trim()
  if (!trimmed.startsWith("|") || !trimmed.endsWith("|") || trimmed.length < 2) {
    refuse(path, lineNo, "table row without both outer pipes", `Row: ${line}`)
  }
  return trimmed.slice(1, -1).split("|").map((cell) => cell.trim())
}

function renderTable(lines: readonly string[], start: number, path: string): { html: string; next: number } {
  let end = start
  while (end < lines.length && isTableRow(lines[end])) end++
  const header = splitRow(lines[start], path, start + 1)
  if (end - start < 2) refuse(path, start + 1, "table without a separator row", `Header: ${lines[start]}`)
  const separator = splitRow(lines[start + 1], path, start + 2)
  if (separator.length !== header.length || !separator.every((cell) => /^-{3,}$/.test(cell))) {
    refuse(path, start + 2, "table separator other than plain dashes", `Separator: ${lines[start + 1]}`)
  }
  const head = `<thead><tr>${header.map((cell) => `<th>${renderInline(cell, path, start + 1)}</th>`).join("")}</tr></thead>`
  const body: string[] = []
  for (let index = start + 2; index < end; index++) {
    const cells = splitRow(lines[index], path, index + 1)
    if (cells.length !== header.length) {
      refuse(path, index + 1, "table row with a different cell count", `Header has ${header.length} cells, row has ${cells.length}: ${lines[index]}`)
    }
    const tds = cells.map((cell) =>
      cell === "" ? '<td class="writable"></td>' : `<td>${renderInline(cell, path, index + 1)}</td>`,
    )
    body.push(`<tr>${tds.join("")}</tr>`)
  }
  return { html: `<table>\n${head}\n<tbody>\n${body.join("\n")}\n</tbody>\n</table>`, next: end }
}

function renderList(
  lines: readonly string[],
  start: number,
  path: string,
  ordered: boolean,
): { html: string; next: number } {
  const isItem = ordered ? isOrdered : isBullet
  const marker = ordered ? /^\d+\. / : /^- /
  const items: string[] = []
  let index = start
  while (index < lines.length && isItem(lines[index])) {
    const startLine = index + 1
    const parts = [lines[index].replace(marker, "")]
    index++
    while (index < lines.length && !isBlank(lines[index]) && !opensBlock(lines[index])) {
      refuseHiddenOpener(lines[index], path, index + 1)
      parts.push(lines[index].trim())
      index++
    }
    items.push(`<li>${renderInline(parts.join(" "), path, startLine)}</li>`)
  }
  if (ordered) {
    const first = Number(lines[start].match(/^(\d+)\./)?.[1])
    return { html: `<ol start="${first}">\n${items.join("\n")}\n</ol>`, next: index }
  }
  return { html: `<ul>\n${items.join("\n")}\n</ul>`, next: index }
}

function parseBlocks(source: string, path: string): Block[] {
  const lines = source.split("\n")
  const blocks: Block[] = []
  let section: string | null = null
  let index = 0
  let sawTitle = false
  const push = (html: string): void => {
    blocks.push({ section, html })
  }
  while (index < lines.length) {
    const line = lines[index]
    const lineNo = index + 1
    if (isBlank(line)) {
      index++
    } else if (line.startsWith("```")) {
      refuse(path, lineNo, "fenced code block", `Found: ${line}`)
    } else if (line.startsWith(">")) {
      refuse(path, lineNo, "blockquote", `Found: ${line}`)
    } else if (isHeading(line)) {
      const level = line.match(/^#+/)?.[0].length ?? 0
      const text = line.slice(level).trim()
      if (level > 2) refuse(path, lineNo, `heading level ${level}`, `Found: ${line}`)
      if (text === "") refuse(path, lineNo, "empty heading", `Found: ${line}`)
      if (level === 1) {
        if (sawTitle) {
          refuse(path, lineNo, "second h1", `A bench procedure has exactly one title; a second "# " would be filed under the preceding section and a slice would carry or omit it silently. Found: ${line}`)
        }
        sawTitle = true
      }
      if (level === 2) {
        section = text
        if (blocks.some((block) => block.section === text)) {
          refuse(path, lineNo, "duplicate section heading", `"${text}" already appears, and a slice names a section by its heading.`)
        }
      }
      push(`<h${level}>${renderInline(text, path, lineNo)}</h${level}>`)
      index++
    } else if (isTableRow(line)) {
      const result = renderTable(lines, index, path)
      push(result.html)
      index = result.next
    } else if (isOrdered(line) || isBullet(line)) {
      const result = renderList(lines, index, path, isOrdered(line))
      push(result.html)
      index = result.next
    } else {
      const startLine = lineNo
      if (/^(\t| {4})/.test(line)) refuse(path, lineNo, "indented code block", `Found: ${line}`)
      refuseHiddenOpener(line, path, lineNo)
      const parts = [line.trim()]
      index++
      while (index < lines.length && !isBlank(lines[index]) && !opensBlock(lines[index])) {
        refuseHiddenOpener(lines[index], path, index + 1)
        parts.push(lines[index].trim())
        index++
      }
      push(`<p>${renderInline(parts.join(" "), path, startLine)}</p>`)
    }
  }
  return blocks
}

function requireSections(blocks: readonly Block[], path: string, headings: readonly string[]): void {
  const present = new Set(blocks.map((block) => block.section))
  for (const heading of headings) {
    if (!present.has(heading)) {
      throw new Error(
        `${path}: no "## ${heading}" section. A slice names a section by its exact heading text, so a ` +
          `retitled or removed heading must fail here rather than move a caution; fix the heading list ` +
          `in the packet or restore the heading in ${path}.`,
      )
    }
  }
}

export function renderMarkdown(source: string, path: string): string {
  return parseBlocks(source, path).map((block) => block.html).join("\n")
}

/** The named `## ` sections, in the order they appear in the file. */
export function renderSlice(source: string, path: string, headings: readonly string[]): string {
  const blocks = parseBlocks(source, path)
  requireSections(blocks, path, headings)
  return blocks
    .filter((block) => block.section !== null && headings.includes(block.section))
    .map((block) => block.html)
    .join("\n")
}

/** Every block outside the named sections, preamble included. */
export function renderExcept(source: string, path: string, headings: readonly string[]): string {
  const blocks = parseBlocks(source, path)
  requireSections(blocks, path, headings)
  return blocks
    .filter((block) => block.section === null || !headings.includes(block.section))
    .map((block) => block.html)
    .join("\n")
}
