import { test, expect, beforeAll, afterAll } from "bun:test"
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { defaultPdfMerge } from "../../tools/guide/pdf-merge-install.ts"
import { defaultHtmlToPdf } from "../../tools/guide/browser-install.ts"
import { defaultPrintGuidePdf } from "../../tools/guide/print-pdf.ts"
import { defaultPdfPageCount, defaultPdfPageSizes } from "../../tools/guide/merge-pdf.ts"
import { concatPdfs, exportSheetPdf, pageContentHashes, pageFontHashes } from "../../tools/bench-packet/concat-pdf.ts"

// Resolved the way the repository resolves them: an explicit environment
// variable wins, otherwise the per-platform install default. A tool that is
// not there FAILS the suite in beforeAll; nothing here skips.
const KICAD_CLI = process.env["KICAD_CLI"] ?? defaultKicadCli()
const PDF_MERGE = process.env["PDF_MERGE"] ?? defaultPdfMerge()

const LFO_SCH = "drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_sch"
const LFO_PDF = "drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.pdf"
const DRIVE_SCH = "drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_sch"
const DRIVE_PDF = "drafted/vco-current-drive/vco-current-drive/vco-current-drive.pdf"
const CIRCUITS = [
  { name: "lfo", sch: LFO_SCH, committedPdf: LFO_PDF },
  { name: "drive", sch: DRIVE_SCH, committedPdf: DRIVE_PDF },
] as const

const WORK = mkdtempSync(join(tmpdir(), "concat-pdf-test-"))
const tmp = (name: string): string => join(WORK, `${name}.pdf`)

afterAll(() => {
  rmSync(WORK, { recursive: true, force: true })
})

beforeAll(() => {
  for (const [what, path] of [["kicad-cli (set KICAD_CLI)", KICAD_CLI], ["qpdf (set PDF_MERGE)", PDF_MERGE]] as const) {
    if (!existsSync(path)) {
      throw new Error(`${what} not found at ${path}. These tests need the real tool and do not skip without it.`)
    }
  }
})

test("the exported pages match the committed pages by content stream", () => {
  // Measured 2026-12-12: a colour export reproduces both committed pages
  // exactly. This compares the exported page's bytes against the committed render beside the sheet.
  for (const c of CIRCUITS) {
    exportSheetPdf(KICAD_CLI, c.sch, tmp(c.name))
    expect(pageContentHashes(PDF_MERGE, tmp(c.name)))
      .toEqual(pageContentHashes(PDF_MERGE, c.committedPdf))
    // A content stream names glyphs; the glyph shapes are compared too.
    expect(pageFontHashes(PDF_MERGE, tmp(c.name)))
      .toEqual(pageFontHashes(PDF_MERGE, c.committedPdf))
  }
})

test("two exports a second apart differ only in the CreationDate, and agree in content stream and glyphs", () => {
  // The /CreationDate trap, pinned: the bytes DO differ, and only there, so a
  // whole-file hash is not a stable identity while the content hash is.
  exportSheetPdf(KICAD_CLI, LFO_SCH, tmp("a"))
  Bun.sleepSync(1100)
  exportSheetPdf(KICAD_CLI, LFO_SCH, tmp("b"))
  const a = readFileSync(tmp("a"))
  const b = readFileSync(tmp("b"))
  expect(b.length).toBe(a.length)
  const differing: number[] = []
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) differing.push(i)
  expect(differing.length).toBeGreaterThan(0)
  const text = a.toString("latin1")
  const start = text.indexOf("/CreationDate (")
  const end = text.indexOf(")", start)
  expect(start).toBeGreaterThan(-1)
  for (const offset of differing) {
    expect(offset > start && offset < end).toBe(true)
  }
  expect(pageContentHashes(PDF_MERGE, tmp("a"))).toEqual(pageContentHashes(PDF_MERGE, tmp("b")))
  expect(pageFontHashes(PDF_MERGE, tmp("a"))).toEqual(pageFontHashes(PDF_MERGE, tmp("b")))
})

/**
 * A copy of the committed LFO page with ONE digit changed inside one glyph
 * stream of its first font - same length, same content stream, different
 * glyph shape - written to the scratch directory only.
 */
function withAlteredGlyph(name: string): string {
  const qdf = join(WORK, `${name}-qdf.pdf`)
  const run = spawnSync(PDF_MERGE, ["--qdf", "--normalize-content=n", "--object-streams=disable", LFO_PDF, qdf])
  if (run.status !== 0) throw new Error(`test fixture: qpdf --qdf exited ${String(run.status)}`)
  const text = readFileSync(qdf).toString("latin1")
  const procs = /\/CharProcs (\d+) 0 R/.exec(text)
  if (procs?.[1] === undefined) throw new Error("test fixture: no /CharProcs in the committed page")
  const dict = text.slice(text.indexOf(`\n${procs[1]} 0 obj`))
  const glyph = /\/g\d+ (\d+) 0 R/.exec(dict)
  if (glyph?.[1] === undefined) throw new Error("test fixture: no glyph in the first /CharProcs")
  const objStart = text.indexOf(`\n${glyph[1]} 0 obj`)
  const streamStart = text.indexOf("stream\n", objStart) + "stream\n".length
  const streamEnd = text.indexOf("endstream", streamStart)
  const body = text.slice(streamStart, streamEnd)
  const digit = /[0-9]/.exec(body)
  if (digit === null) throw new Error("test fixture: the glyph stream holds no digit to alter")
  const at = streamStart + digit.index
  const swapped = String((Number(digit[0]) + 1) % 10)
  const out = tmp(name)
  writeFileSync(qdf, Buffer.from(text.slice(0, at) + swapped + text.slice(at + 1), "latin1"))
  const fix = spawnSync(PDF_MERGE, [qdf, out])
  if (fix.status !== 0) throw new Error(`test fixture: qpdf rewrite exited ${String(fix.status)}`)
  return out
}

test("an altered glyph keeps the content hash and changes the font hash, naming page and font", () => {
  const altered = withAlteredGlyph("altered")
  expect(pageContentHashes(PDF_MERGE, altered)).toEqual(pageContentHashes(PDF_MERGE, LFO_PDF))
  const was = pageFontHashes(PDF_MERGE, LFO_PDF)[0] ?? {}
  const now = pageFontHashes(PDF_MERGE, altered)[0] ?? {}
  const changed = Object.keys(was).filter((k) => was[k] !== now[k])
  expect(changed).toEqual(["/KiCadStroke0"])
})

test("a merge that carries altered glyphs is refused, naming the page and the font", () => {
  const altered = withAlteredGlyph("altered2")
  const tool = stubMerge(
    "glyph-merge",
    `${PDF_MERGE} --empty --pages ${altered} 1 ${DRIVE_PDF} 1 -- "$out"\nexit 0`,
  )
  expect(() => concatPdfs(tool, [LFO_PDF, DRIVE_PDF], tmp("glyphs"))).toThrow(
    /page 1 of the merged.*does not carry the glyphs of page 1 of .*cmos-chaos-lfo\.pdf: font \/KiCadStroke0/s,
  )
})

test("the two circuits' pages have equal size and different content", () => {
  // Why page count and page size cannot establish page identity.
  expect(defaultPdfPageSizes(PDF_MERGE, LFO_PDF)).toEqual(defaultPdfPageSizes(PDF_MERGE, DRIVE_PDF))
  expect(pageContentHashes(PDF_MERGE, LFO_PDF)).not.toEqual(pageContentHashes(PDF_MERGE, DRIVE_PDF))
})

test("concatenation preserves page count, page sizes and page identity in order", () => {
  const out = tmp("concat")
  concatPdfs(PDF_MERGE, [LFO_PDF, DRIVE_PDF], out)
  expect(defaultPdfPageCount(PDF_MERGE, out)).toBe(2)
  expect(defaultPdfPageSizes(PDF_MERGE, out)).toEqual([
    ...defaultPdfPageSizes(PDF_MERGE, LFO_PDF),
    ...defaultPdfPageSizes(PDF_MERGE, DRIVE_PDF),
  ])
  expect(pageContentHashes(PDF_MERGE, out)).toEqual([
    ...pageContentHashes(PDF_MERGE, LFO_PDF),
    ...pageContentHashes(PDF_MERGE, DRIVE_PDF),
  ])
})

/**
 * A stand-in merge tool: it answers every query by running the real one, but a
 * MERGE (`--empty ...`) it answers with `onMerge`. This is how a misbehaving
 * merge is made without a misbehaving real tool.
 */
function stubMerge(name: string, onMerge: string): string {
  const path = join(WORK, name)
  writeFileSync(
    path,
    `#!/bin/sh\nif [ "$1" = "--empty" ]; then\nfor out; do :; done\n${onMerge}\nfi\nexec ${PDF_MERGE} "$@"\n`,
  )
  chmodSync(path, 0o755)
  return path
}

test("a resized page is refused, naming the input page", () => {
  // A4 copy of the LFO sheet, exported by the real kicad-cli, stands in for a
  // merge tool that fitted a page to other paper. The copy lives in WORK only.
  const dir = join(WORK, "a4")
  mkdirSync(dir)
  const a4Sch = join(dir, "a4.kicad_sch")
  const text = readFileSync(LFO_SCH, "utf8")
  expect(text).toContain('(paper "USLetter")')
  writeFileSync(a4Sch, text.replace('(paper "USLetter")', '(paper "A4")'))
  const a4Pdf = tmp("a4")
  exportSheetPdf(KICAD_CLI, a4Sch, a4Pdf)
  expect(defaultPdfPageSizes(PDF_MERGE, a4Pdf)).not.toEqual(defaultPdfPageSizes(PDF_MERGE, LFO_PDF))
  // Two pages out, as expected, but the first is the A4 one.
  const tool = stubMerge(
    "resizing-merge",
    `${PDF_MERGE} --empty --pages ${a4Pdf} 1 ${DRIVE_PDF} 1 -- "$out"\nexit 0`,
  )
  expect(() => concatPdfs(tool, [LFO_PDF, DRIVE_PDF], tmp("resized"))).toThrow(
    new RegExp(`page 1 of the merged.*${LFO_PDF.replace(/[.]/g, "\\.")}.*RESIZED`, "s"),
  )
})

test("a page whose content differs from its source is refused, naming the input page", () => {
  // Same size, same count, wrong content: the other circuit's page in slot 1.
  const tool = stubMerge(
    "swapping-merge",
    `${PDF_MERGE} --empty --pages ${DRIVE_PDF} 1 ${DRIVE_PDF} 1 -- "$out"\nexit 0`,
  )
  expect(() => concatPdfs(tool, [LFO_PDF, DRIVE_PDF], tmp("swapped"))).toThrow(
    new RegExp(`page 1 of the merged.*${LFO_PDF.replace(/[.]/g, "\\.")}.*content`, "s"),
  )
})

test("any nonzero qpdf status refuses, with the diagnostic attached", () => {
  // 0 only. Exit 3 is success-with-warnings and is refused here exactly as
  // tools/guide/merge-pdf.ts refuses it: the inputs are this repository's own
  // printed parts and the export of a committed sheet, so a warning means a
  // malformed input. Assert the message carries qpdf's own stderr.
  const tool = stubMerge(
    "warning-merge",
    `echo "WARNING: stand-in repaired a page" >&2\nexit 3`,
  )
  expect(() => concatPdfs(tool, [LFO_PDF, DRIVE_PDF], tmp("warned"))).toThrow(
    /exited 3[\s\S]*WARNING: stand-in repaired a page/,
  )
})

test("exit 3 with a usable merged PDF is refused all the same", () => {
  // Success-with-warnings: the output is a valid, correct PDF and the status
  // is 3. The rule is exit 0 only, so this is refused, with the diagnostic.
  const tool = stubMerge(
    "warning-with-output",
    `${PDF_MERGE} --empty --pages ${LFO_PDF} 1-z ${DRIVE_PDF} 1-z -- "$out"\necho "WARNING: stand-in repaired a page" >&2\nexit 3`,
  )
  const out = tmp("warned-output")
  expect(() => concatPdfs(tool, [LFO_PDF, DRIVE_PDF], out)).toThrow(
    /exited 3[\s\S]*WARNING: stand-in repaired a page/,
  )
  expect(existsSync(out)).toBe(true) // it was a usable file, and was still refused
})

test("a merge that writes nothing is refused, and a stale file at the path is not mistaken for output", () => {
  // The latent hole in print-pdf.ts, not repeated: the output path is cleared
  // before the merge, so a previous run's file cannot be what is verified.
  const stale = tmp("stale")
  copyFileSync(LFO_PDF, stale)
  const tool = stubMerge("silent-merge", "exit 0")
  expect(() => concatPdfs(tool, [LFO_PDF, DRIVE_PDF], stale)).toThrow(/wrote no PDF/)
})

test("an unrunnable tool is refused by name", () => {
  expect(() => concatPdfs(join(WORK, "no-such-qpdf"), [LFO_PDF, DRIVE_PDF], tmp("x"))).toThrow(/no-such-qpdf/)
})

test("a missing kicad-cli is refused by name", () => {
  expect(() => exportSheetPdf(join(WORK, "no-such-kicad-cli"), LFO_SCH, tmp("y"))).toThrow(/no-such-kicad-cli/)
})

// THERE IS DELIBERATELY NO SWAP CONTROL IN THIS TASK, and saying so is the
// point. `concatPdfs` derives its expected hashes FROM THE INPUTS IT IS GIVEN,
// so a correct merge of swapped inputs satisfies every check above - this
// task's checks establish that the merge preserved what it was handed, and
// nothing about whether it was handed the right thing. The slot binding lives
// at the assembly boundary, in Task 8, where the names are.

// ---- the font arms added for browser-printed pages -----------------------------------------
// A font that is neither Type3 nor a Type0 with exactly one readable embedded program must refuse:
// an unhashed font is an unchecked glyph set. Each fixture is a copy doctored in the scratch directory.

function doctoredCopy(source: string, name: string, edit: (text: string) => string): string {
  const qdf = join(WORK, `${name}-qdf.pdf`)
  const run = spawnSync(PDF_MERGE, ["--qdf", "--object-streams=disable", source, qdf])
  if (run.status !== 0) throw new Error(`test fixture: qpdf --qdf exited ${String(run.status)}`)
  const before = readFileSync(qdf).toString("latin1")
  const after = edit(before)
  if (after === before) throw new Error(`test fixture ${name}: the edit changed nothing`)
  writeFileSync(qdf, Buffer.from(after, "latin1"))
  const out = tmp(name)
  const fix = spawnSync(PDF_MERGE, [qdf, out])
  if (fix.status !== 0) throw new Error(`test fixture ${name}: qpdf rewrite exited ${String(fix.status)}`)
  return out
}

function browserPdf(): string {
  const html = join(WORK, "browser.html")
  const pdf = tmp("browser")
  writeFileSync(html, "<!DOCTYPE html><html><body><p>Fit: R1 and C2</p></body></html>")
  defaultPrintGuidePdf(process.env["HTML_TO_PDF"] ?? defaultHtmlToPdf(), html, pdf)
  return pdf
}

test("a browser-printed page is hashed, one hash per font", () => {
  const fonts = pageFontHashes(PDF_MERGE, browserPdf())[0] ?? {}
  expect(Object.keys(fonts).length).toBeGreaterThan(0)
  for (const hash of Object.values(fonts)) expect(hash).toMatch(/^[0-9a-f]{64}$/)
})

test("a font that is neither Type3 nor Type0 refuses, naming its subtype", () => {
  const doctored = doctoredCopy(LFO_PDF, "type3-no-procs", (t) => t.replaceAll("/CharProcs", "/CharProcz"))
  expect(() => pageFontHashes(PDF_MERGE, doctored)).toThrow(/has no \/CharProcs and is not a Type0 font with an embedded program \(its \/Subtype is "\/Type3"\)/)
})

test("a Type0 font with no embedded program refuses on the count", () => {
  const doctored = doctoredCopy(browserPdf(), "type0-no-program", (t) => t.replaceAll("/FontFile2", "/FontFilX2"))
  expect(() => pageFontHashes(PDF_MERGE, doctored)).toThrow(/has 0 embedded programs .*exactly one is expected/)
})

test("a Type0 font whose one program is not an indirect reference refuses, and does not blame the count", () => {
  const doctored = doctoredCopy(browserPdf(), "type0-bad-ref", (t) =>
    t.replace(/\/FontFile2 (\d+) 0 R/, (_m, n: string) => `/FontFile2 /${"A".repeat(`${n} 0 R`.length - 1)}`),
  )
  let message = ""
  try {
    pageFontHashes(PDF_MERGE, doctored)
  } catch (caught) {
    message = caught instanceof Error ? caught.message : String(caught)
  }
  expect(message).toMatch(/has exactly one embedded program, \/FontFile2, but its value "\/A+" is not an indirect reference/)
  expect(message).not.toMatch(/exactly one is expected/)
})
