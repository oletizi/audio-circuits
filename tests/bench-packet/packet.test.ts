import { test, expect, beforeAll, afterAll, setDefaultTimeout } from "bun:test"
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { join } from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { defaultHtmlToPdf } from "../../tools/guide/browser-install.ts"
import { defaultPdfMerge } from "../../tools/guide/pdf-merge-install.ts"
import { defaultPdfPageCount } from "../../tools/guide/merge-pdf.ts"
import { pageContentHashes, pageFontHashes } from "../../tools/bench-packet/concat-pdf.ts"
import { hookupRows } from "../../tools/bench-packet/hookup.ts"
import { PACKET_CIRCUITS as CIRCUITS, type PacketCircuit } from "../../tools/bench-packet/packet-circuits.ts"
import {
  assemble, buildPacket, circuitHtml, contentsLabel, frontHtml, kicadVersion, PACKET_NAME, printParts, type PacketTools,
} from "../../tools/bench-packet/packet.ts"

setDefaultTimeout(240_000)

const KICAD_CLI = process.env["KICAD_CLI"] ?? defaultKicadCli()
const HTML_TO_PDF = process.env["HTML_TO_PDF"] ?? defaultHtmlToPdf()
const PDF_MERGE = process.env["PDF_MERGE"] ?? defaultPdfMerge()
const PDF_MAGIC = "%PDF"
const CASES = [...CIRCUITS]

const TOOLS: PacketTools = {
  kicadCli: KICAD_CLI,
  htmlToPdf: HTML_TO_PDF,
  pdfMerge: PDF_MERGE,
  sheets: Object.fromEntries(CIRCUITS.map((c) => [c.name, c.sch])),
}

const WORK = freshTempScratch("bench-packet-test-")
let counter = 0
const freshDir = (): string => join(WORK, `run-${counter++}`)

/**
 * A fresh run directory that already EXISTS.
 *
 * `printParts` writes into the directory it is handed and does not create it -
 * only `assemble` calls `mkdirSync` - so a site that hands `printParts` a path
 * must make it first. `freshDir` deliberately does not, because two tests below
 * assert that nothing was published to a directory a failed run was given.
 */
const freshMadeDir = (): string => {
  const dir = freshDir()
  mkdirSync(dir, { recursive: true })
  return dir
}

afterAll(cleanUpTempScratch)

function script(name: string, body: string): string {
  const path = join(WORK, name)
  writeFileSync(path, `#!/bin/sh\n${body}\n`)
  chmodSync(path, 0o755)
  return path
}
const EXITS_ZERO_WRITES_NOTHING = script("converter-writes-nothing", "exit 0")

const FACTS = {
  kicadVersion: "9.9.9-sample",
  contents: [{ label: "Cover and hookup", firstPage: 1, pages: 2 }],
}

beforeAll(() => {
  for (const [what, path] of [["kicad-cli (set KICAD_CLI)", KICAD_CLI], ["a Chromium browser (set HTML_TO_PDF)", HTML_TO_PDF], ["qpdf (set PDF_MERGE)", PDF_MERGE]] as const) {
    if (!existsSync(path)) throw new Error(`${what} not found at ${path}. These tests need the real tool and do not skip without it.`)
  }
})

const swapped = (sheets: Readonly<Record<string, string>>): Record<string, string> => {
  const [a, b] = CIRCUITS
  if (a === undefined || b === undefined) throw new Error("test helper: two circuits expected")
  return { ...sheets, [a.name]: b.sch, [b.name]: a.sch }
}

// ---- the cover ----------------------------------------------------------------

test("the cover quotes both of his lines verbatim, each with its date", () => {
  const html = frontHtml(FACTS)
  expect(html).toContain("looks good")
  expect(html).toContain("2026-12-11")
  expect(html).toContain("looks good means approved")
  expect(html).toContain("2026-12-12")
})

test("the cover derives no status of its own", () => {
  const html = frontHtml(FACTS)
  for (const word of ["ready", "serviceable", "passed", "signed off", "verified", "validated"]) {
    expect(html.toLowerCase()).not.toContain(word)
  }
  // "approved" is HIS word and appears only inside his quotation.
  expect(html.toLowerCase().split("looks good means approved").join("")).not.toContain("approv")
})

test("the cover names the packet's two sources rather than claiming they agree", () => {
  expect(frontHtml(FACTS)).toMatch(/two sources/i)
  // The heading alone says "Two sources"; the statement is the sentence under it.
  expect(frontHtml(FACTS)).toMatch(/two sources, and nothing in this packet compares one with the other/)
})

test("the cover names the kicad-cli version that exported the pages in this run", () => {
  expect(frontHtml(FACTS)).toContain("kicad-cli 9.9.9-sample")
  expect(kicadVersion(KICAD_CLI)).toBe(spawnSync(KICAD_CLI, ["version"], { encoding: "utf8" }).stdout.trim())
})

test("the version on the printed cover is the one the exporting binary reports, not a constant", () => {
  const fake = script("fake-kicad-cli", `if [ "$1" = version ]; then echo 99.1.2-fake; exit 0; fi\nexec "${KICAD_CLI}" "$@"`)
  const printed = printParts({ ...TOOLS, kicadCli: fake }, freshMadeDir())
  expect(printed.frontHtml).toContain("kicad-cli 99.1.2-fake")
  expect(printed.frontHtml).not.toContain(`kicad-cli ${kicadVersion(KICAD_CLI)}`)
})

test("the cover names the rail both ways, from the two sources", () => {
  const html = frontHtml(FACTS)
  expect(html).toMatch(/<code>\+5V<\/code>/)
  expect(html).toMatch(/<code>VCC<\/code>/)
})

test("two runs produce byte-identical HTML", () => {
  expect(frontHtml(FACTS)).toBe(frontHtml(FACTS))
  for (const c of CIRCUITS) expect(circuitHtml(c)).toBe(circuitHtml(c))
  // The PDF cannot be byte-identical across runs - kicad-cli stamps /CreationDate - so HTML is
  // what determinism is asserted over.
})

// ---- the procedures -----------------------------------------------------------

const firstFitStepIndex = (html: string): number => html.indexOf("Stage 1:")

test.each(CASES)("$name: every physical caution precedes the first fit step", (c) => {
  const html = circuitHtml(c)
  expect(c.cautions.length).toBeGreaterThan(0)
  for (const caution of c.cautions) {
    expect(html.indexOf(caution)).toBeGreaterThan(-1)
    expect(html.indexOf(caution)).toBeLessThan(firstFitStepIndex(html))
  }
})

test.each(CASES)("$name: the parts table precedes the first fit step", (c) => {
  const html = circuitHtml(c)
  const parts = html.indexOf("<h2>Parts</h2>")
  expect(parts).toBeGreaterThan(-1)
  expect(html.indexOf("<th>Designator</th>")).toBeGreaterThan(parts)
  expect(html.indexOf("<th>Designator</th>")).toBeLessThan(firstFitStepIndex(html))
})

test("a caution that is absent, or that prints after the first fit step, refuses", () => {
  const lfo = CIRCUITS[0] as PacketCircuit
  expect(() => circuitHtml({ ...lfo, cautions: ["this text is nowhere in the procedure"] })).toThrow(/not in the printed procedure/)
  expect(() => circuitHtml({ ...lfo, cautions: ["C4 must be film."] })).toThrow(/after the first build stage/)
})

/** Blank cells counted from the markdown source itself, not from the renderer under test. */
function blankCells(source: string): number {
  let n = 0
  for (const line of source.split("\n")) {
    if (!line.startsWith("|") || /^\|[\s|-]+\|$/.test(line)) continue
    n += line.slice(1, -1).split("|").filter((cell) => cell.trim() === "").length
  }
  return n
}

test.each(CASES)("$name: every blank recording cell carries the writable class", (c) => {
  const html = circuitHtml(c)
  const blank = blankCells(readFileSync(c.benchPath, "utf8"))
  expect(blank).toBeGreaterThan(0)
  expect(html.split('class="writable"').length - 1).toBe(blank)
  expect(html).not.toContain("<td></td>")
})

/** The emitted `td.writable` rule, read out of the document's own <style>, in inches. */
function writableHeightIn(html: string): number {
  const style = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? ""
  const height = /\.writable\s*\{[^}]*\bheight:\s*([\d.]+)in/.exec(style)?.[1]
  if (height === undefined) throw new Error("no .writable rule with a height in inches in the emitted stylesheet")
  return Number(height)
}

// The class on the cell is necessary and insufficient: nothing else in the repository defined it.
test("the emitted stylesheet gives a writable cell a real print height", () => {
  for (const html of [frontHtml(FACTS), ...CIRCUITS.map(circuitHtml)]) {
    expect(writableHeightIn(html)).toBeGreaterThanOrEqual(0.3)
  }
})

const count = (html: string, needle: string): number => html.split(needle).length - 1

const BOX = '<span class="box" aria-label="to do"></span>'

/** The designators printed in each stage's Fit line, one array per line, each read from a box-led part span. */
function fitLines(html: string): string[][] {
  return [...html.matchAll(/<p class="fit">Fit: (.*?)<\/p>/g)].map((m) =>
    [...(m[1] ?? "").matchAll(/<span class="part">(.*?)<\/span>(?= <span class="part">|$)/g)].map((part) => {
      const body = part[1] ?? ""
      if (!body.startsWith(BOX)) throw new Error(`test helper: part span without its box first: ${body}`)
      return body.slice(BOX.length)
    }),
  )
}

const rowsStartingWith = (html: string, start: string): string[] => html.split("\n").filter((l) => l.startsWith(start))
const boxesIn = (s: string): number => count(s, 'class="box"')

// Each box is asserted at the place it belongs, so a box moved from one row to another changes a
// per-row assertion; a total could not tell.
test.each(CASES)("$name: each part, net row, open pin and procedure step carries its own box", (c) => {
  const html = circuitHtml(c)
  // One Fit line per stage, in stage order, listing exactly that stage's designators, one box each.
  expect(fitLines(html)).toEqual(c.stages.map((s) => [...s.refs]))
  for (const net of c.intent.nets) {
    const rows = rowsStartingWith(html, `<tr><td>${net.name}</td>`)
    expect(rows.length).toBe(1)
    expect(boxesIn(rows[0] ?? "")).toBe(1)
    expect(rows[0]).toEndWith(`<td class="tick">${BOX}</td></tr>`)
  }
  for (const pin of c.intent.noConnect) {
    const rows = rowsStartingWith(html, `<tr><td><code>${pin}</code></td>`)
    expect(rows.length).toBe(1)
    expect(boxesIn(rows[0] ?? "")).toBe(1)
    expect(rows[0]).toEndWith(`<td class="tick">${BOX}</td></tr>`)
  }
  const items = [...html.matchAll(/<ol[^>]*>([\s\S]*?)<\/ol>/g)].flatMap((m) => (m[1] ?? "").split("<li>").slice(1))
  const steps = readFileSync(c.benchPath, "utf8").split("\n").filter((l) => /^\d+\. /.test(l)).length
  expect(steps).toBeGreaterThan(0)
  expect(items.length).toBe(steps)
  for (const item of items) {
    expect(item.startsWith(BOX)).toBe(true)
    expect(boxesIn(item)).toBe(1)
  }
  // And no box anywhere else on the page.
  const placed = c.stages.flatMap((s) => s.refs).length + c.intent.nets.length + c.intent.noConnect.length + steps
  expect(boxesIn(html)).toBe(placed)
})

test.each(CASES)("$name: every declared stage note is in the printed procedure", (c) => {
  const notes = c.stages.flatMap((s) => (s.note === undefined ? [] : [s.note]))
  expect(notes.length).toBeGreaterThan(0)
  const html = circuitHtml(c)
  for (const note of notes) expect(html).toContain(note)
})

test("a stage note the render does not carry verbatim is refused, naming the stage", () => {
  const [c] = CASES as [PacketCircuit]
  const first = c.stages[0]
  if (first === undefined) throw new Error("test helper: no stage")
  const rewritten = { ...c, stages: [{ ...first, note: "A **marked-up** note." }, ...c.stages.slice(1)] }
  expect(() => circuitHtml(rewritten)).toThrow(`the note of the stage "${first.title}" is not in the printed procedure`)
})

test("the hookup has one tick box for each wire to make now, and none for the deferred one", () => {
  const rows = hookupRows()
  expect(rows.some((r) => r.deferred)).toBe(true)
  expect(count(frontHtml(FACTS), 'class="box"')).toBe(rows.filter((r) => !r.deferred).length)
  expect(frontHtml(FACTS)).not.toContain('class="writable"')
})

test("a contents label comes from the circuit's declaration, and an undeclared circuit refuses", () => {
  const lfo = CIRCUITS[0] as PacketCircuit
  expect(contentsLabel({ kind: "schematic", circuit: lfo.name, path: "x.pdf", pages: 1 })).toBe(`${lfo.title}: schematic page`)
  expect(() => contentsLabel({ kind: "procedure", circuit: "not-a-circuit", path: "x.pdf", pages: 1 }))
    .toThrow(/not-a-circuit, which is not declared in tools\/bench-packet\/packet-circuits\.ts/)
})

test("the emitted stylesheet separates abutting tables", () => {
  for (const html of [frontHtml(FACTS), ...CASES.map(circuitHtml)]) {
    const style = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? ""
    expect(style).toMatch(/\ntable \{ margin: 0 0 10pt; \}/)
  }
})

// ---- the printed parts and the binding -----------------------------------------

let PRINTED: ReturnType<typeof printParts>
let BUILT: ReturnType<typeof assemble>
beforeAll(() => {
  PRINTED = printParts(TOOLS, freshMadeDir())
  BUILT = assemble(TOOLS, freshDir())
})

test("each printed part is a real PDF with at least one page", () => {
  // Chrome exits 0 when it prints nothing.
  expect(PRINTED.parts.length).toBe(1 + 2 * CIRCUITS.length)
  for (const part of PRINTED.parts) {
    expect(readFileSync(part.path).subarray(0, 4).toString()).toBe(PDF_MAGIC)
    expect(defaultPdfPageCount(PDF_MERGE, part.path)).toBeGreaterThanOrEqual(1)
  }
})

// concatPdfs is handed Chrome's pages as well as kicad-cli's; Chrome embeds font programs rather
// than Type3 glyph procedures, and a refusal there would make the packet unbuildable.
test("a browser-printed page's embedded font programs are hashed, one hash per font", () => {
  const front = PRINTED.parts[0]
  if (front === undefined) throw new Error("test helper: no front part")
  const fonts = pageFontHashes(PDF_MERGE, front.path)
  expect(fonts.length).toBe(front.pages)
  const names = Object.keys(fonts[0] ?? {})
  expect(names.length).toBeGreaterThan(0)
  for (const name of names) expect(fonts[0]?.[name]).toMatch(/^[0-9a-f]{64}$/)
  // The two circuits' procedures set the same fonts but not the same glyph subsets.
  const lfo = PRINTED.parts.find((p) => p.kind === "procedure")
  if (lfo === undefined) throw new Error("test helper: no procedure part")
  expect(pageFontHashes(PDF_MERGE, lfo.path)[0]).not.toEqual(fonts[0])
})

test("the packet's page count is the sum of its parts' page counts", () => {
  const sum = PRINTED.parts.reduce((n, p) => n + defaultPdfPageCount(PDF_MERGE, p.path), 0)
  expect(defaultPdfPageCount(PDF_MERGE, BUILT.path)).toBe(sum)
})

// The cover prints page numbers that were computed from the parts; this binds them to the document.
test("the cover's last contents entry ends on the merged packet's last page", () => {
  const rows = [...BUILT.frontHtml.matchAll(/<tr><td>[^<]*<\/td><td>(\d+)(?: to (\d+))?<\/td><\/tr>/g)]
  expect(rows.length).toBe(PRINTED.parts.length)
  const lastRow = rows[rows.length - 1]
  const last = Number(lastRow?.[2] ?? lastRow?.[1])
  expect(last).toBe(defaultPdfPageCount(PDF_MERGE, BUILT.path))
})

/** The index of a circuit's schematic page, from page counts read off the parts by this test. */
function slotIndex(name: string): number {
  let at = 0
  for (const part of PRINTED.parts) {
    if (part.kind === "schematic" && part.circuit === name) return at
    at += defaultPdfPageCount(PDF_MERGE, part.path)
  }
  throw new Error(`test helper: no schematic part for ${name}`)
}
const expectedPageHash = (sch: string): string => {
  const hashes = pageContentHashes(PDF_MERGE, sch.replace(/\.kicad_sch$/, ".pdf"))
  expect(hashes.length).toBe(1)
  return hashes[0] as string
}

// Task 6 establishes that the merge preserved what it was handed; this establishes that it was
// handed the right thing. Each slot is bound to the page committed beside THAT circuit's sheet.
test("each schematic slot carries the page exported from that circuit's sheet", () => {
  const hashes = pageContentHashes(PDF_MERGE, BUILT.path)
  for (const c of CIRCUITS) {
    expect(hashes[slotIndex(c.name)]).toBe(expectedPageHash(c.sch))
  }
  const [a, b] = CIRCUITS as [PacketCircuit, PacketCircuit]
  expect(expectedPageHash(a.sch)).not.toBe(expectedPageHash(b.sch))
})

test("the published packet's cover is the one printed with this run's version", () => {
  expect(BUILT.frontHtml).toContain(`kicad-cli ${kicadVersion(KICAD_CLI)}`)
})

test("swapping the two schematic paths at the assembly boundary refuses", () => {
  expect(() => buildPacket({ ...TOOLS, sheets: swapped(TOOLS.sheets) }, freshDir())).toThrow(/declares its sheet as/)
})

test("a circuit with no sheet supplied refuses, naming it", () => {
  const [a] = CIRCUITS as [PacketCircuit]
  const { [a.name]: _dropped, ...rest } = TOOLS.sheets
  expect(() => buildPacket({ ...TOOLS, sheets: rest }, freshDir())).toThrow(`PacketTools.sheets has no entry for ${a.name}`)
})

test("a sheet supplied for a circuit the packet does not carry refuses, naming it", () => {
  expect(() => buildPacket({ ...TOOLS, sheets: { ...TOOLS.sheets, "not-a-circuit": "x.kicad_sch" } }, freshDir()))
    .toThrow(/names not-a-circuit, which the packet does not carry/)
})

// THE STALE-PDF RERUN. The run prints into a directory it makes itself, so no old file can sit at a
// print target; what is checked is that a converter which exits 0 without writing refuses and that
// nothing is published. The refusal that fires is tools/guide's (packet.ts has no
// file check of its own behind it), so the pattern names the part's path, which is this run's.
const NO_PDF_AT_FIRST_PART = /wrote no PDF at .*cmos-chaos-lfo\.pdf/
test("a converter that exits 0 without writing refuses, naming the part, and publishes nothing", () => {
  const dir = freshDir()
  expect(() => buildPacket({ ...TOOLS, htmlToPdf: EXITS_ZERO_WRITES_NOTHING }, dir)).toThrow(NO_PDF_AT_FIRST_PART)
  expect(existsSync(join(dir, PACKET_NAME))).toBe(false)
})

test("a part already at the path a run prints to refuses rather than being trusted", () => {
  const runDir = freshMadeDir()
  writeFileSync(join(runDir, `${CIRCUITS[0]?.name}.pdf`), readFileSync(PRINTED.parts[0]?.path ?? ""))
  expect(() => printParts(TOOLS, runDir)).toThrow(/exists before this run printed it/)
})

test("nothing is published when any check fails, and an older packet is not left looking current", () => {
  const dir = freshDir()
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, PACKET_NAME), readFileSync(BUILT.path))
  expect(() => buildPacket({ ...TOOLS, htmlToPdf: EXITS_ZERO_WRITES_NOTHING }, dir)).toThrow(NO_PDF_AT_FIRST_PART)
  expect(existsSync(join(dir, PACKET_NAME))).toBe(false)
})
