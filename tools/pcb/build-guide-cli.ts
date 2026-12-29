/**
 * `bun tools/pcb/build-guide-cli.ts [--check] [--packet <dir>]`
 *
 * Builds the pt2399-core build guide from the fabricated board and the circuit
 * model. By default it writes `docs/pt2399-core/BUILD.md`; with `--check` it
 * compares instead of writing and exits 3 when the committed copy is no longer
 * what the board says, which is what a hand edit to the document trips. With
 * `--packet <dir>` it also writes the printable pair into that directory:
 *
 *   assembly-top.pdf   the drawing on its own, 1:1, to lay against the board
 *   guide.html         the whole document, drawing inlined
 *   guide.pdf          THAT, printed - the thing you carry to the bench
 *
 * **IT READS THE OWNER'S LIVE BOARD, DELIBERATELY.** A build guide is about the
 * DELIVERABLE: the boards in his hands. `tests/pcb/placed-board.ts` states the
 * dividing line this follows - a test of the tooling takes the committed
 * fixture, a statement about the artifact takes the artifact - and a guide
 * generated from a fixture would describe a board nobody has.
 *
 * **ONLY THE MARKDOWN IS COMMITTED.** `kicad-cli` and the HTML-to-PDF converter
 * both stamp a creation date into what they write, so a committed PDF would
 * come back modified on every regeneration - a dirty tree whose diff says
 * nothing, the trap `make/board.mk` already records for the netlist export. The
 * packet goes to the git-ignored `build/`, beside the stripboard packets
 * `.gitignore` puts there for the same reason.
 *
 * **THE PACKET IS ALL-OR-NOTHING.** A missing `kicad-cli` or converter refuses
 * by name rather than writing a guide with a hole where the drawing goes: the
 * failure being prevented is somebody carrying a sheet to the bench and finding
 * out there that the picture is missing.
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { buildGuideDocument } from "./build-guide.ts"
import { renderMarkdown } from "./build-guide-markdown.ts"
import { renderHtml } from "./build-guide-html.ts"
import { assemblySvg, AssemblyPlotRefusal, plotAssembly } from "./assembly-plot.ts"
import { BuildGuideRefusal } from "./build-guide-read.ts"
import { defaultPrintGuidePdf } from "../guide/print-pdf.ts"
import { defaultHtmlToPdf } from "../guide/browser-install.ts"
import { BOM_RAIL, DESIGNATORS, pt2399Core } from "../../circuits/pt2399-core/pt2399-core.ts"

const REPO = path.resolve(import.meta.dir, "../..")
export const BOARD = path.join(REPO, "circuits/pt2399-core/pt2399-core.kicad_pcb")
export const RULES = path.join(REPO, "circuits/pt2399-core/placement-rules.json")
export const GUIDE = path.join(REPO, "docs/pt2399-core/BUILD.md")

/** The document as this repository's own board and model say it today. */
export function currentDocument() {
  return buildGuideDocument({
    boardText: fs.readFileSync(BOARD, "utf8"),
    boardPath: BOARD,
    rules: JSON.parse(fs.readFileSync(RULES, "utf8")),
    rulesPath: RULES,
    designators: DESIGNATORS,
    ports: pt2399Core().ports,
    rail: BOM_RAIL,
  })
}

/** The committed markdown copy, as the board says it today. */
export function currentGuide(): string {
  return renderMarkdown(currentDocument())
}

function writePacket(dir: string): readonly string[] {
  fs.mkdirSync(dir, { recursive: true })
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-build-guide-"))
  try {
    const svg = assemblySvg(BOARD, scratch)
    const htmlPath = path.join(dir, "guide.html")
    const pdfPath = path.join(dir, "guide.pdf")
    const plotPath = path.join(dir, "assembly-top.pdf")
    fs.writeFileSync(htmlPath, renderHtml(currentDocument(), svg))
    plotAssembly(BOARD, plotPath)
    defaultPrintGuidePdf(defaultHtmlToPdf(), htmlPath, pdfPath)
    return [plotPath, htmlPath, pdfPath]
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}

function main(argv: readonly string[]): number {
  const packetAt = argv.indexOf("--packet")
  const packet = packetAt < 0 ? null : argv[packetAt + 1]
  if (packetAt >= 0 && packet === undefined) {
    process.stderr.write("--packet needs a directory\n")
    return 2
  }
  let markdown: string
  try {
    markdown = currentGuide()
  } catch (error) {
    if (!(error instanceof BuildGuideRefusal)) throw error
    process.stderr.write(`${error.message}\n`)
    return 2
  }
  if (argv.includes("--check")) {
    const committed = fs.existsSync(GUIDE) ? fs.readFileSync(GUIDE, "utf8") : null
    if (committed === markdown) {
      process.stdout.write("docs/pt2399-core/BUILD.md is what the board says.\n")
      return 0
    }
    process.stderr.write(
      `docs/pt2399-core/BUILD.md is ${committed === null ? "missing" : "not what the board says"}. It is generated ` +
        "from circuits/pt2399-core/pt2399-core.kicad_pcb and circuits/pt2399-core/pt2399-core.ts; regenerate it " +
        "with `make build-guide-pt2399-core` rather than editing it, or the next regeneration throws the edit " +
        "away.\n",
    )
    return 3
  }
  fs.mkdirSync(path.dirname(GUIDE), { recursive: true })
  fs.writeFileSync(GUIDE, markdown)
  process.stdout.write("wrote docs/pt2399-core/BUILD.md\n")
  if (packet !== null) {
    try {
      for (const written of writePacket(packet)) process.stdout.write(`wrote ${path.relative(REPO, written)}\n`)
    } catch (error) {
      if (!(error instanceof AssemblyPlotRefusal) && !(error instanceof Error)) throw error
      process.stderr.write(`${error.message}\n`)
      return 2
    }
  }
  return 0
}

if (import.meta.main) process.exit(main(process.argv.slice(2)))
