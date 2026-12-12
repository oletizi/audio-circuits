/**
 * Prints and binds the bench packet: one PDF, from the cover, each circuit's
 * procedure and each circuit's committed schematic page.
 *
 * **EVERYTHING IS PRINTED INTO A FRESH PER-RUN DIRECTORY AND PUBLISHED LAST.**
 * `tools/guide/print-pdf.ts`'s own check is that the output path exists and
 * begins with `%PDF`, and neither can tell this run's output from an earlier
 * run's file at the same path: Chrome exits 0 when it prints nothing, so at a
 * fixed path a failed print would publish the previous run's part. That file is
 * not edited here. Instead every part is written under a directory made for this
 * run and found empty, the path is asserted absent before the converter runs,
 * and the one finished PDF is moved into `outDir` only after every check has
 * passed. An older packet at the published path is removed first, so a run that
 * fails leaves no packet that looks like this run's.
 *
 * Page identity is the content stream and glyph hashes of `./concat-pdf.ts`;
 * a whole-file hash carries kicad-cli's `/CreationDate` and is not used.
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { defaultPdfPageCount } from "../guide/merge-pdf.ts"
import { defaultPrintGuidePdf, PDF_MAGIC } from "../guide/print-pdf.ts"
import { boundFiles, assertBound } from "./verdict.ts"
import { concatPdfs, exportSheetPdf, pageContentHashes } from "./concat-pdf.ts"
import { PACKET_CIRCUITS, type PacketCircuit } from "./packet-circuits.ts"
import {
  circuitHtml, frontHtml, repoPath, VERDICTS_PATH, type ContentsEntry,
} from "./packet-html.ts"

export { circuitHtml, frontHtml } from "./packet-html.ts"

export const PACKET_NAME = "bench-packet.pdf"

export interface PacketTools {
  readonly kicadCli: string
  /** A Chromium-family browser binary (`HTML_TO_PDF`). */
  readonly htmlToPdf: string
  /** A qpdf binary (`PDF_MERGE`). */
  readonly pdfMerge: string
  /** Circuit name to the repository-relative path of its sheet. */
  readonly sheets: Readonly<Record<string, string>>
}

export interface PrintedPart {
  readonly kind: "front" | "procedure" | "schematic"
  readonly circuit: string | null
  readonly path: string
  readonly pages: number
}

export interface Assembled {
  readonly path: string
  readonly parts: readonly PrintedPart[]
  readonly frontHtml: string
}

/** The version string of the `kicad-cli` that will export the pages, read from that binary. */
export function kicadVersion(kicadCli: string): string {
  const result = spawnSync(kicadCli, ["version"], { encoding: "utf8" })
  if (result.error) {
    throw new Error(`could not run kicad-cli at ${kicadCli} to read its version: ${result.error.message}. Set KICAD_CLI; it is not defaulted here.`)
  }
  const text = (result.stdout ?? "").trim()
  if (result.status !== 0 || text === "") {
    throw new Error(`${kicadCli} version exited ${String(result.status)} with output ${JSON.stringify(text)}; the cover names this version and none is substituted.`)
  }
  return text
}

/** The committed render beside a sheet: the page a verdict was given on. */
function committedPdf(sch: string): string {
  if (!sch.endsWith(".kicad_sch")) throw new Error(`${sch} is not a .kicad_sch path; the committed render beside it cannot be located.`)
  return repoPath(`${sch.slice(0, -".kicad_sch".length)}.pdf`)
}

/**
 * Each circuit's supplied sheet must be the one its declaration names, and no
 * sheet may serve two circuits. The sheets map is addressed by name so a slot
 * is bound by name and not by position; this is the boundary that notices the
 * two having been exchanged.
 */
function assertSheets(tools: PacketTools): void {
  const seen = new Map<string, string>()
  for (const c of PACKET_CIRCUITS) {
    const given = tools.sheets[c.name]
    if (given === undefined) throw new Error(`PacketTools.sheets has no entry for ${c.name}; each circuit's sheet is named, not inferred.`)
    if (given !== c.sch) {
      throw new Error(
        `PacketTools.sheets[${c.name}] is ${given}, but ${c.name} declares its sheet as ${c.sch} ` +
          "(tools/bench-packet/packet-circuits.ts). A page is printed in a circuit's slot only from that circuit's own sheet.",
      )
    }
    const earlier = seen.get(given)
    if (earlier !== undefined) throw new Error(`the sheet ${given} is supplied for both ${earlier} and ${c.name}; each circuit has its own.`)
    seen.set(given, c.name)
  }
  const extra = Object.keys(tools.sheets).filter((k) => !PACKET_CIRCUITS.some((c) => c.name === k))
  if (extra.length > 0) throw new Error(`PacketTools.sheets names ${extra.join(", ")}, which the packet does not carry.`)
}

/** The sheet to export for a circuit: the one supplied under its name, which `assertSheets` has checked against its declaration. */
function sheetOf(tools: PacketTools, circuit: PacketCircuit): string {
  const given = tools.sheets[circuit.name]
  if (given === undefined) throw new Error(`PacketTools.sheets has no entry for ${circuit.name}.`)
  return given
}

function printHtml(tools: PacketTools, html: string, runDir: string, name: string): string {
  const htmlPath = join(runDir, `${name}.html`)
  const pdfPath = join(runDir, `${name}.pdf`)
  // The run directory is new, so this path holds nothing. Asserted rather than assumed: the
  // converter's own check cannot tell this run's file from an old one.
  if (existsSync(pdfPath)) throw new Error(`${pdfPath} exists before this run printed it; the run directory must start empty.`)
  writeFileSync(htmlPath, html)
  defaultPrintGuidePdf(tools.htmlToPdf, htmlPath, pdfPath)
  assertPdf(tools.pdfMerge, pdfPath, `${tools.htmlToPdf} printing ${name}.html`)
  return pdfPath
}

/** Exists, begins with %PDF, and has at least one page. Chrome's exit status and print-pdf.ts's own check are not relied on. */
function assertPdf(pdfMerge: string, pdfPath: string, producer: string): number {
  if (!existsSync(pdfPath)) throw new Error(`${producer} left no file at ${pdfPath}.`)
  const head = readFileSync(pdfPath).subarray(0, PDF_MAGIC.length).toString("latin1")
  if (head !== PDF_MAGIC) throw new Error(`${pdfPath} (from ${producer}) does not begin with ${PDF_MAGIC}.`)
  const pages = defaultPdfPageCount(pdfMerge, pdfPath)
  if (pages < 1) throw new Error(`${pdfPath} (from ${producer}) has ${String(pages)} pages.`)
  return pages
}

/** The contents label of a printed part, from its circuit's declaration. */
export function contentsLabel(p: PrintedPart): string {
  const c = PACKET_CIRCUITS.find((x) => x.name === p.circuit)
  if (c === undefined) {
    throw new Error(`the printed part ${p.path} names circuit ${String(p.circuit)}, which is not declared in tools/bench-packet/packet-circuits.ts; the contents label comes from the declaration and is not made up from the internal name.`)
  }
  return `${c.title}: ${p.kind === "schematic" ? "schematic page" : "parts, build and bench procedure"}`
}

/** Print the cover until the page count it assumed in its own contents is the count it has. */
function printFront(
  tools: PacketTools, runDir: string, version: string, others: readonly PrintedPart[],
): { part: PrintedPart; html: string } {
  let assumed = 1
  for (let attempt = 0; attempt < 3; attempt++) {
    let next = assumed + 1
    const contents: ContentsEntry[] = [{ label: "Cover and hookup", firstPage: 1, pages: assumed }]
    for (const p of others) {
      contents.push({ label: contentsLabel(p), firstPage: next, pages: p.pages })
      next += p.pages
    }
    const html = frontHtml({ kicadVersion: version, contents })
    const pdf = printHtml(tools, html, runDir, `front-${attempt}`)
    const pages = defaultPdfPageCount(tools.pdfMerge, pdf)
    if (pages === assumed) return { part: { kind: "front", circuit: null, path: pdf, pages }, html }
    assumed = pages
  }
  throw new Error("the cover's page count did not settle: its contents print page numbers that depend on its own length, and three prints disagreed.")
}

/** Print every part into `runDir` and return them in binding order: cover, then each circuit's procedure and sheet. */
export function printParts(tools: PacketTools, runDir: string): Assembled {
  assertSheets(tools)
  const version = kicadVersion(tools.kicadCli)
  const others: PrintedPart[] = []
  for (const c of PACKET_CIRCUITS) {
    const proc = printHtml(tools, circuitHtml(c), runDir, c.name)
    others.push({ kind: "procedure", circuit: c.name, path: proc, pages: defaultPdfPageCount(tools.pdfMerge, proc) })
    const sheet = join(runDir, `${c.name}-sheet.pdf`)
    if (existsSync(sheet)) throw new Error(`${sheet} exists before this run exported it; the run directory must start empty.`)
    exportSheetPdf(tools.kicadCli, repoPath(sheetOf(tools, c)), sheet)
    others.push({ kind: "schematic", circuit: c.name, path: sheet, pages: assertPdf(tools.pdfMerge, sheet, `${tools.kicadCli} exporting ${c.sch}`) })
  }
  const front = printFront(tools, runDir, version, others)
  return { path: runDir, parts: [front.part, ...others], frontHtml: front.html }
}

/** Each circuit's slot in the merged PDF carries the page exported from that circuit's own sheet. */
function assertSlots(tools: PacketTools, out: string, parts: readonly PrintedPart[]): void {
  const merged = pageContentHashes(tools.pdfMerge, out)
  let at = 0
  for (const part of parts) {
    if (part.kind === "schematic") {
      const circuit: PacketCircuit | undefined = PACKET_CIRCUITS.find((c) => c.name === part.circuit)
      if (circuit === undefined) throw new Error(`a schematic part names circuit ${String(part.circuit)}, which is not declared.`)
      const reviewed = pageContentHashes(tools.pdfMerge, committedPdf(circuit.sch))
      const printed = merged.slice(at, at + part.pages)
      if (printed.length !== reviewed.length || printed.some((h, i) => h !== reviewed[i])) {
        throw new Error(
          `the ${circuit.name} slot (pages ${at + 1} to ${at + part.pages} of ${out}) does not carry the page committed beside ` +
            `${circuit.sch}: that page is what a verdict was given on, and the packet must print it. ` +
            "A kicad-cli that draws differently from the one that made the committed render will also stop here.",
        )
      }
    }
    at += part.pages
  }
  if (at !== merged.length) throw new Error(`the merged PDF has ${merged.length} pages; its parts hold ${at} between them.`)
}

/** Build the packet into `outDir`; returns the layout and the path of the published PDF. */
export function assemble(tools: PacketTools, outDir: string): Assembled {
  assertSheets(tools)
  assertBound(boundFiles(readFileSync(repoPath(VERDICTS_PATH), "utf8")), (p) => readFileSync(repoPath(p)))
  mkdirSync(outDir, { recursive: true })
  const published = join(outDir, PACKET_NAME)
  rmSync(published, { force: true })
  const runDir = mkdtempSync(join(outDir, ".run-"))
  try {
    const printed = printParts(tools, runDir)
    const merged = join(runDir, "packet.pdf")
    concatPdfs(tools.pdfMerge, printed.parts.map((p) => p.path), merged)
    assertSlots(tools, merged, printed.parts)
    renameSync(merged, published)
    return { ...printed, path: published }
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
}

/** Build the packet and return the path of the published PDF. */
export function buildPacket(tools: PacketTools, outDir: string): string {
  return assemble(tools, outDir).path
}
