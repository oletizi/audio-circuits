/**
 * The bench packet's two kinds of HTML page: the cover with the hookup table,
 * and one procedure document per circuit. Printing and binding are in
 * `./packet.ts`.
 *
 * THE COVER PRINTS HIS WORDS AND NOTHING OF ITS OWN ABOUT THE PAGES. Both
 * quotations are read out of `docs/schematic/verdicts.md` by `./verdict.ts`
 * with their dates, under labels that say only whose words they are and when. No
 * word on the cover describes the state of a schematic page or of the packet;
 * a status is state he writes (EVALUATING-DRAWINGS.md).
 */
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { assertStageCoverage, renderStages } from "./stages.ts"
import { renderExcept, renderMarkdown, renderSlice } from "./markdown.ts"
import { assertHookup, hookupRows, renderHookup } from "./hookup.ts"
import { approvalQuote, assertBound, boundFiles, verdictQuote } from "./verdict.ts"
import { PACKET_CIRCUITS, type PacketCircuit } from "./packet-circuits.ts"
import { tickDone, tickStages, tickSteps } from "./ticks.ts"
import { PACKET_STYLE } from "./style.ts"
import { LFO_PREFIX, rigPt2399Core } from "../../circuits/vco-current-drive/rig-pt2399-core.ts"

export const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url))
export const repoPath = (relative: string): string => resolve(REPO_ROOT, relative)

export const VERDICTS_PATH = "docs/schematic/verdicts.md"

/** One line of the cover's contents: a part of the printed document and the pages it occupies. */
export interface ContentsEntry {
  readonly label: string
  readonly firstPage: number
  readonly pages: number
}

/** What the cover needs from the run that is printing it. */
export interface RunFacts {
  /** The output of `kicad-cli version` for the binary that exported the pages. */
  readonly kicadVersion: string
  readonly contents: readonly ContentsEntry[]
}

/** The marker the first build stage prints; every caution must come before it. */
export const FIRST_FIT_MARKER = "<strong>Stage 1:"

const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function documentOf(title: string, body: string): string {
  return (
    `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${escapeHtml(title)}</title>\n` +
    `<style>${PACKET_STYLE}</style>\n</head>\n<body>\n${body}\n</body>\n</html>\n`
  )
}

function railNote(): string {
  const names = new Set<string>()
  const grounds = new Set<string>()
  for (const c of PACKET_CIRCUITS) {
    for (const net of c.intent.nets) {
      if (net.kind === "power") names.add(net.name)
      if (net.kind === "ground") grounds.add(net.name)
    }
  }
  if (names.size !== 1 || grounds.size !== 1) {
    throw new Error(
      `the two circuits' drawing intents name ${names.size} supply rail(s) and ${grounds.size} ground(s) ` +
        `(${[...names].join(", ")}; ${[...grounds].join(", ")}); the cover's rail note states one of each. ` +
        "Reconcile the names in the circuits' *.drawing.ts netKinds, or extend the note.",
    )
  }
  const own = [...names][0] ?? ""
  const ground = [...grounds][0] ?? ""
  const rows = hookupRows()
  const rail = rows.find((r) => r.endpoints.some((e) => e.ref === LFO_PREFIX && e.pin !== ground))
  if (rail === undefined) {
    throw new Error(`the hookup has no supply-rail row (a row with an ${LFO_PREFIX} endpoint other than ${ground}); the rail note cannot name it.`)
  }
  return (
    `<p>The hookup table names the supply rail <code>${escapeHtml(rail.net)}</code>, as the rig and the core board do. ` +
    `Each circuit's own schematic page, parts list and notes name the same conductor <code>${escapeHtml(own)}</code>. ` +
    `They are one net: where the hookup says <code>${escapeHtml(rail.net)}</code> on a circuit's board, that circuit's page says ` +
    `<code>${escapeHtml(own)}</code>.</p>`
  )
}

function contentsTable(entries: readonly ContentsEntry[]): string {
  const rows = entries.map((e) => {
    const last = e.firstPage + e.pages - 1
    const span = last === e.firstPage ? `${e.firstPage}` : `${e.firstPage} to ${last}`
    return `<tr><td>${escapeHtml(e.label)}</td><td>${span}</td></tr>`
  })
  return `<table>\n<thead><tr><th>Part</th><th>Pages</th></tr></thead>\n<tbody>\n${rows.join("\n")}\n</tbody>\n</table>`
}

/** The cover: what this is, his words with dates, what is bound, the sources, the contents, and the hookup. */
export function frontHtml(facts: RunFacts): string {
  if (facts.kicadVersion.trim() === "") {
    throw new Error("frontHtml was given an empty kicad-cli version; the cover names the version that exported the pages and does not default one.")
  }
  if (facts.contents.length === 0) {
    throw new Error("frontHtml was given no contents entries; the cover lists what follows it and does not print an empty list.")
  }
  const verdicts = readFileSync(repoPath(VERDICTS_PATH), "utf8")
  const bound = boundFiles(verdicts)
  assertBound(bound, (p) => readFileSync(repoPath(p)))
  const verdict = verdictQuote(verdicts)
  const approval = approvalQuote(verdicts)
  const rows = hookupRows()
  assertHookup(rows)
  const hookup = tickDone(renderMarkdown(renderHookup(rows, rigPt2399Core()), "hookup"))
  const identities = bound
    .map((f) => `<p class="ident"><code>${escapeHtml(f.path)}</code><br><code>${f.sha256}</code></p>`)
    .join("\n")
  const body = [
    "<h1>Bench packet: CMOS chaos LFO and VCO current drive</h1>",
    "<p>For building and measuring two circuits off-board, beside the PT2399 core board. It holds the wires to run between the three boards, then, for each circuit, its parts list, its build stages in stuffing order, its bench procedure with tables to write readings into, and its schematic page at the size it was exported.</p>",
    "<h2>His words about the two schematic pages</h2>",
    `<p class="quote">&ldquo;${escapeHtml(verdict.words)}&rdquo;</p><p class="quote-date">His words, ${verdict.date}, recorded in <code>${VERDICTS_PATH}</code>.</p>`,
    `<p class="quote">&ldquo;${escapeHtml(approval.words)}&rdquo;</p><p class="quote-date">His words, ${approval.date}, recorded in <code>${VERDICTS_PATH}</code>.</p>`,
    "<p>This packet adds nothing to those two lines.</p>",
    "<h2>The four files those words are bound to</h2>",
    `<p>Each file below hashed to the sha256 beside it, as recorded in <code>${VERDICTS_PATH}</code>, when this packet was assembled. Assembly stops if any differs.</p>`,
    identities,
    "<h2>Two sources</h2>",
    "<p>The hookup rows and the build-stage net rows are derived from the circuit model in this repository. The schematic pages are exported from the committed sheets. These are two sources, and nothing in this packet compares one with the other: a disagreement between them would not be reported here.</p>",
    "<h2>Names</h2>",
    railNote(),
    "<h2>Exported with</h2>",
    `<p>The schematic pages in this packet were exported in colour by <code>kicad-cli ${escapeHtml(facts.kicadVersion.trim())}</code> and joined without scaling.</p>`,
    "<h2>Contents</h2>",
    contentsTable(facts.contents),
    "<h2>Wires between the three boards</h2>",
    hookup,
  ].join("\n")
  return documentOf("Bench packet: cover and hookup", body)
}

function assertCautionsFirst(html: string, circuit: PacketCircuit): void {
  const firstFit = html.indexOf(FIRST_FIT_MARKER)
  if (firstFit === -1) throw new Error(`${circuit.name}: the printed procedure has no "${FIRST_FIT_MARKER}" build stage to order the cautions against.`)
  for (const caution of circuit.cautions) {
    const at = html.indexOf(escapeHtml(caution))
    if (at === -1) {
      throw new Error(
        `${circuit.name}: the caution "${caution}" is not in the printed procedure. It is declared in ` +
          "tools/bench-packet/packet-circuits.ts and must reach paper; fix the declaration or the BENCH.md text.",
      )
    }
    if (at > firstFit) {
      throw new Error(
        `${circuit.name}: the caution "${caution}" prints after the first build stage. Cautions precede ` +
          `the first fit step; the front headings in ${circuit.name}'s *.packet.ts decide what is printed first.`,
      )
    }
  }
}

/** Every declared stage note must reach the printed procedure; a note that vanished from the render is refused. */
function assertNotesPrinted(html: string, circuit: PacketCircuit): void {
  for (const stage of circuit.stages) {
    if (stage.note !== undefined && !html.includes(escapeHtml(stage.note))) {
      throw new Error(
        `${circuit.name}: the note of the stage "${stage.title}" is not in the printed procedure. It is declared in ` +
          `${circuit.name}'s *.packet.ts and must reach paper; fix the declaration or the renderer.`,
      )
    }
  }
}

/** One circuit's document: parts and cautions, then the build stages, then the rest of its procedure. */
export function circuitHtml(circuit: PacketCircuit): string {
  const source = readFileSync(repoPath(circuit.benchPath), "utf8")
  assertStageCoverage(circuit.stages, circuit.intent, circuit.designators)
  const stages = tickStages(
    renderMarkdown(renderStages(circuit.stages, circuit.intent), `${circuit.name} build stages`),
    circuit.stages.length,
  )
  const front = renderSlice(source, circuit.benchPath, circuit.frontHeadings)
  const rest = tickSteps(renderExcept(source, circuit.benchPath, circuit.frontHeadings))
  const body = [
    `<h1>${escapeHtml(circuit.title)}: parts, build and bench procedure</h1>`,
    front,
    "<h2>Build stages, in stuffing order</h2>",
    stages,
    rest,
  ].join("\n")
  const html = documentOf(`${circuit.title} bench procedure`, body)
  assertCautionsFirst(html, circuit)
  assertNotesPrinted(html, circuit)
  return html
}
