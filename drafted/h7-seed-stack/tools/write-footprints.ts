/**
 * The last repair step of every h7 Seed stack block page, the bus page included: write the circuit model's footprint
 * assignment into the Footprint field of every placed symbol, and nothing else. Copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/write-footprints.ts`, the bench plan's Task 5) and edited for the
 * stack: the model is a parameter rather than `h7SeedBench()`, because the seven boards each have their own network and
 * share this one writer. Each board's `repair/tools/write-footprints.ts` names its network and calls `writeFootprints`
 * (h7 Seed stack plan 2, Tasks 4-8).
 *
 * The model is authoritative (TOOLING.md step 0): each symbol's footprint is `part.footprint` of the model component
 * whose designator (`STACK_DESIGNATORS`) is the symbol's Reference. Only the quoted value atom of the property changes;
 * its position, effects and hidden state are bytes this script never touches. Every unit of a multi-unit part carries the
 * same footprint.
 *
 * Refuses, writing nothing to any page, when:
 * - a placed symbol's Reference has no model component, or a model component of a page is not placed on it;
 * - a model footprint is missing, or its library nickname does not resolve through the fp-lib-tables of <tables-dir>
 *   (the committed project directory: its own fp-lib-table if it has one, then the user table), or the named
 *   `.kicad_mod` is not in that library;
 * - a Footprint field already holds something other than empty or the model's footprint;
 * - the parser's count of placed symbols and an independent line scan's count disagree;
 * - a placed symbol has no Footprint property.
 * Power and flag symbols (Reference starting `#`) carry no footprint; they are listed, never written.
 *
 * Writes the named block pages in <pages-dir> in place and prints a JSON summary. A page already written is left as it
 * is, so a second run writes the same bytes.
 */
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli } from "../../../lib/kicad/install.ts"
import { parse, quoteString, type SAtom, type SList } from "../../../lib/kicad/sexpr.ts"
import type { Network } from "../../../lib/model/index.ts"
import { resolveFootprintLibraries } from "../../../tools/pcb/fp-lib-table.ts"

interface Edit {
  readonly atom: SAtom
  readonly text: string
}

interface PageSummary {
  readonly page: string
  readonly placedSymbols: number
  readonly references: number
  readonly footprintsWritten: number
  readonly footprintsAlready: number
  readonly powerSymbols: readonly string[]
}

/** The board being written: its name (for messages), its drawn network and its designator table. */
export interface FootprintBoard {
  readonly name: string
  readonly network: Network
  readonly designators: Readonly<Record<string, string>>
}

function fail(message: string): never {
  throw new Error(`write-footprints.ts: ${message}`)
}

/** The model, keyed by Reference: each component's footprint, and which page (block) each is on. */
function modelByReference(board: FootprintBoard): { wanted: Map<string, string>; pages: Map<string, readonly string[]> } {
  const wanted = new Map<string, string>()
  for (const c of board.network.components) {
    const ref = board.designators[c.id] ?? fail(`${board.name}: model component ${c.id} has no designator in STACK_DESIGNATORS`)
    const footprint = c.part?.footprint ?? fail(`${board.name}: model component ${c.id} (${ref}) has no footprint; the model must assign one (not defaulted)`)
    if (wanted.has(ref)) fail(`${board.name}: designator ${ref} names two model components`)
    wanted.set(ref, footprint)
  }
  const pages = new Map<string, readonly string[]>()
  for (const block of board.network.blocks) {
    pages.set(block.prefix, block.componentIds.map((id) => board.designators[id] ?? fail(`${board.name}: no designator for ${id}`)))
  }
  return { wanted, pages }
}

/** Every model footprint's nickname resolves through <tables-dir>'s tables and its file exists there. */
function checkLibraries(tablesDir: string, wanted: ReadonlyMap<string, string>): void {
  const resolved = resolveFootprintLibraries({ projectDir: tablesDir, footprintRoot: defaultFootprintDir(defaultKicadCli()) })
  for (const fpid of new Set(wanted.values())) {
    const [nick, name, ...rest] = fpid.split(":")
    if (nick === undefined || name === undefined || rest.length > 0) fail(`model footprint "${fpid}" is not <library>:<name>`)
    const dir = resolved.directories[nick] ??
      fail(`library nickname "${nick}" (footprint ${fpid}) is not in any fp-lib-table searched: ${resolved.tablesSearched.join(", ")}. ` +
        "Add it to the project's fp-lib-table; a footprint KiCad cannot load is not a link")
    if (!fs.existsSync(path.join(dir, `${name}.kicad_mod`))) fail(`footprint ${fpid}: ${name}.kicad_mod is not in ${dir}`)
  }
}

function headed(list: SList, head: string): readonly SList[] {
  return list.lists.filter((l) => l.head === head)
}

function property(symbol: SList, name: string): SList | undefined {
  return headed(symbol, "property").find((p) => p.atoms[1]?.value === name)
}

/** The second count: top-level symbol starts in the raw text (one tab, both the block and the one-line form). */
function lineScanReferences(text: string): string[] {
  const starts = [...text.matchAll(/^\t\(symbol(?=[\s(])/gm)].map((m) => m.index ?? 0)
  return starts.map((start, i) => {
    const end = starts[i + 1] ?? text.length
    const m = /\(property "Reference" "([^"]*)"/.exec(text.slice(start, end))
    return m?.[1] ?? fail(`a top-level symbol at offset ${start} has no Reference in the line scan`)
  })
}

function planPage(page: string, text: string, wanted: ReadonlyMap<string, string>, onPage: readonly string[]): { edits: Edit[]; summary: PageSummary } {
  const root = parse(text)
  const placed = headed(root, "symbol").filter((s) => headed(s, "lib_id").length > 0)
  const refs = placed.map((s) => property(s, "Reference")?.atoms[2]?.value ?? fail(`${page}: a placed symbol has no Reference`))
  const scanned = lineScanReferences(text)
  if (JSON.stringify([...refs].sort()) !== JSON.stringify([...scanned].sort())) {
    fail(`${page}: the parser finds ${refs.length} placed symbols and the line scan ${scanned.length}; they must agree before anything is written`)
  }
  const power = refs.filter((r) => r.startsWith("#"))
  const parts = new Set(refs.filter((r) => !r.startsWith("#")))
  const expected = new Set(onPage)
  const extra = [...parts].filter((r) => !expected.has(r))
  const missing = [...expected].filter((r) => !parts.has(r))
  if (extra.length > 0 || missing.length > 0) {
    fail(`${page}: placed references not in the model's block: [${extra.join(", ")}]; model parts not placed: [${missing.join(", ")}]`)
  }
  const edits: Edit[] = []
  let already = 0
  for (const [i, symbol] of placed.entries()) {
    const ref = refs[i] ?? fail(`${page}: symbol ${i} lost its reference`)
    if (ref.startsWith("#")) continue
    const want = wanted.get(ref) ?? fail(`${page}: ${ref} has no model component`)
    const atom = property(symbol, "Footprint")?.atoms[2] ?? fail(`${page}: ${ref} has no Footprint property to write`)
    if (atom.value === want) already += 1
    else if (atom.value === "") edits.push({ atom, text: quoteString(want) })
    else fail(`${page}: ${ref}'s Footprint is "${atom.value}", neither empty nor the model's "${want}"`)
  }
  const summary: PageSummary = {
    page, placedSymbols: placed.length, references: parts.size, footprintsWritten: edits.length, footprintsAlready: already, powerSymbols: power,
  }
  return { edits, summary }
}

function apply(text: string, edits: readonly Edit[]): string {
  let out = text
  for (const e of [...edits].sort((a, b) => b.atom.start - a.atom.start)) {
    if (e.atom.lossyEscape !== null) fail(`an atom at offset ${e.atom.start} carries an escape this writer cannot reproduce`)
    out = out.slice(0, e.atom.start) + e.text + out.slice(e.atom.end)
  }
  parse(out)
  return out
}

/** usage, from a board's own script: writeFootprints(board, [<tables-dir>, <pages-dir>, <block>, ...]) */
export function writeFootprints(board: FootprintBoard, argv: readonly string[]): void {
  const [tablesDir, pagesDir, ...blocks] = argv
  if (tablesDir === undefined || pagesDir === undefined || blocks.length === 0) {
    fail("usage: bun write-footprints.ts <tables-dir> <pages-dir> <block> [<block> ...]")
  }
  const { wanted, pages } = modelByReference(board)
  checkLibraries(tablesDir, wanted)
  const planned = blocks.map((page) => {
    const onPage = pages.get(page) ?? fail(`"${page}" is not a block of ${board.name}; its blocks are ${[...pages.keys()].join(", ")}`)
    const file = path.join(pagesDir, `${page}.kicad_sch`)
    const text = fs.readFileSync(file, "utf8")
    return { file, text, ...planPage(page, text, wanted, onPage) }
  })
  for (const p of planned) {
    const handled = p.summary.footprintsWritten + p.summary.footprintsAlready
    if (handled !== p.summary.placedSymbols - p.summary.powerSymbols.length) {
      fail(`${p.summary.page}: ${handled} Footprint fields handled against ${p.summary.placedSymbols - p.summary.powerSymbols.length} placed part symbols`)
    }
  }
  for (const p of planned) {
    if (p.edits.length > 0) fs.writeFileSync(p.file, apply(p.text, p.edits))
  }
  console.log(JSON.stringify(planned.map((p) => p.summary)))
}
