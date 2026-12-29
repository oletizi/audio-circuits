/**
 * THE GUIDE AS A DOCUMENT SOMEBODY WORKS THROUGH, which is what
 * `./build-guide.test.ts` does not check.
 *
 * That file checks the READING: that the "+" is found whatever angle the part
 * sits at, that two disagreeing marks refuse the board, that the committed
 * markdown is what the board says. All necessary, and all of it passed while
 * the output was still something you read rather than something you work
 * through - bare designators with the values three sections away, and no box
 * to tick.
 *
 * So the checks here are about SHAPE. Every row of the fitting checklist
 * carries the value beside the designator and a box; every part that can be
 * fitted backwards says which way round in its own row; the two renderings
 * carry the same sections in the same order. A reference table carries no box,
 * because a box beside a fact invites a tick for something nobody did.
 */
import { expect, test } from "bun:test"
import type { GuideBlock, GuideDocument } from "../../tools/pcb/build-guide-doc.ts"
import { currentDocument } from "../../tools/pcb/build-guide-cli.ts"
import { renderMarkdown } from "../../tools/pcb/build-guide-markdown.ts"
import { renderHtml } from "../../tools/pcb/build-guide-html.ts"

const doc = currentDocument()

function blocksOf(document: GuideDocument): readonly GuideBlock[] {
  return document.sections.flatMap((s) => s.blocks)
}

/** The section whose steps are the fitting order. Found by its blocks, not by its index. */
function fittingSection() {
  const found = doc.sections.filter((s) => s.blocks.some((b) => b.kind === "step"))
  expect(found).toHaveLength(1)
  return found[0]
}

test("every part that gets soldered has a row in the fitting checklist", () => {
  const fitted = new Set<string>()
  for (const b of fittingSection().blocks) {
    if (b.kind !== "table") continue
    for (const row of b.rows) fitted.add(row[0])
  }
  // Read off the board rather than listed here: a count written down is a
  // transcription with a date on it, and this board has been re-laid once.
  const parts = blocksOf(doc)
    .filter((b) => b.kind === "table" && b.columns[0] === "Value")
    .flatMap((b) => (b.kind === "table" ? b.rows : []))
    .flatMap((row) => row[2].split(", "))
  expect(parts.length).toBeGreaterThan(0)
  for (const ref of parts) expect(fitted).toContain(ref)
})

test("every checklist row carries its value, so nothing has to be looked up elsewhere", () => {
  for (const b of fittingSection().blocks) {
    if (b.kind !== "table") continue
    expect(b.columns[0]).toBe("Ref")
    expect(b.columns[1]).toBe("Value")
    for (const row of b.rows) {
      expect(row[0]).toMatch(/^[A-Z]+\d+$/)
      expect(row[1].trim()).not.toBe("")
    }
  }
})

test("a part that can be fitted backwards says which way in its own row", () => {
  // The board's four electrolytics, its header and its IC. Which parts those
  // are comes from the board; that each one's row is filled in is the check.
  const polarised = fittingSection()
    .blocks.filter((b) => b.kind === "table")
    .flatMap((b) => (b.kind === "table" ? b.rows : []))
    .filter((row) => /^(C2|C3|C7|C10|J1|U1)$/.test(row[0]))
  expect(polarised.length).toBeGreaterThanOrEqual(6)
  for (const row of polarised) {
    expect(row[3]).toMatch(/to the (top|bottom|left|right)/)
  }
})

test("a reference table carries no box to tick", () => {
  const pinouts = doc.sections.filter((s) => s.title === "Pinouts")
  expect(pinouts).toHaveLength(1)
  for (const b of pinouts[0].blocks) {
    if (b.kind === "table") expect(b.tick).toBe(false)
  }
})

test("the printed sheet and the committed markdown carry the same sections in the same order", () => {
  const markdown = renderMarkdown(doc)
  const html = renderHtml(doc, "<svg></svg>")
  doc.sections.forEach((section, index) => {
    expect(markdown).toContain(`## ${index + 1}. ${section.title}`)
    expect(html).toContain(`<h2>${index + 1}. ${section.title}</h2>`)
  })
})

test("the markdown prints an unticked box on every checklist row and none on a reference row", () => {
  const markdown = renderMarkdown(doc)
  const ticks = blocksOf(doc).filter((b) => b.kind === "table" && b.tick).length
  expect(ticks).toBeGreaterThan(0)
  expect(markdown.split("| [ ] |").length - 1).toBe(
    blocksOf(doc)
      .filter((b) => b.kind === "table" && b.tick)
      .reduce((n, b) => n + (b.kind === "table" ? b.rows.length : 0), 0),
  )
})

test("the printed sheet inlines the drawing rather than naming a file, and the markdown does the reverse", () => {
  const html = renderHtml(doc, '<svg id="the-board"></svg>')
  expect(html).toContain('<svg id="the-board">')
  const markdown = renderMarkdown(doc)
  expect(markdown).toContain("assembly-top.pdf")
  expect(markdown).not.toContain("<svg")
})

test("a net name with an angle bracket in it reaches the page as text, not as a tag", () => {
  const hostile: GuideDocument = {
    title: "x",
    meta: [],
    sections: [{ title: "s", blocks: [{ kind: "para", text: "net <script>alert(1)</script> is odd" }] }],
  }
  const html = renderHtml(hostile, "")
  expect(html).not.toContain("<script>")
  expect(html).toContain("&lt;script&gt;")
})
