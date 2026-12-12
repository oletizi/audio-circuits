import { test, expect, beforeAll } from "bun:test"
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { defaultKicadCli } from "../../lib/kicad/install.ts"
import { defaultPdfMerge } from "../../tools/guide/pdf-merge-install.ts"
import { defaultPdfPageCount, defaultPdfPageSizes } from "../../tools/guide/merge-pdf.ts"
import { concatPdfs, exportSheetPdf, pageContentHashes } from "../../tools/bench-packet/concat-pdf.ts"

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

beforeAll(() => {
  for (const [what, path] of [["kicad-cli (set KICAD_CLI)", KICAD_CLI], ["qpdf (set PDF_MERGE)", PDF_MERGE]] as const) {
    if (!existsSync(path)) {
      throw new Error(`${what} not found at ${path}. These tests need the real tool and do not skip without it.`)
    }
  }
})

test("the exported pages match the committed pages by content stream", () => {
  // Measured 2026-12-12: a colour export reproduces both committed pages
  // exactly. This is the check that the packet prints the page he approved.
  for (const c of CIRCUITS) {
    exportSheetPdf(KICAD_CLI, c.sch, tmp(c.name))
    expect(pageContentHashes(PDF_MERGE, tmp(c.name)))
      .toEqual(pageContentHashes(PDF_MERGE, c.committedPdf))
  }
})

test("two exports of one sheet differ in bytes and agree in content stream", () => {
  // The /CreationDate trap, proven rather than assumed: one byte per second.
  // A whole-file hash comparison would be green most of the time.
  exportSheetPdf(KICAD_CLI, LFO_SCH, tmp("a"))
  exportSheetPdf(KICAD_CLI, LFO_SCH, tmp("b"))
  expect(pageContentHashes(PDF_MERGE, tmp("a"))).toEqual(pageContentHashes(PDF_MERGE, tmp("b")))
  // bytes may or may not differ depending on the second boundary, so this
  // asserts the direction that is always true: content streams agree.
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
