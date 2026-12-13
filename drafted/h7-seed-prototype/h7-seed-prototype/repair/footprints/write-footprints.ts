/**
 * Task 6c of plan 2 (amendment 2): write the circuit model's footprint assignment into the Footprint field of
 * every placed symbol on the h7 Seed prototype's pages, and nothing else - except the Value field of J13 and J15,
 * which controller ruling R15 (CR-SEED-FSW-WIRE-PADS) changes with their part.
 *
 * The model is authoritative (TOOLING.md step 0): each symbol's footprint is `part.footprint` of the model component
 * whose designator (`DESIGNATORS`) is the symbol's Reference. Only the quoted value atom of the property changes;
 * its position, effects and hidden state are bytes this script never touches. Every unit of a multi-unit part
 * carries the same footprint.
 *
 * Refuses, writing nothing to any page, when:
 * - a placed symbol's Reference has no model component, or a model component of a page is not placed on it;
 * - a model footprint is missing, or its library nickname does not resolve through the fp-lib-tables of
 *   <tables-dir> (the committed project directory: its own fp-lib-table, then the user table), or the named
 *   `.kicad_mod` is not in that library;
 * - a Footprint field already holds something other than empty or the model's footprint;
 * - the parser's count of placed symbols and an independent line scan's count disagree;
 * - a placed symbol has no Footprint property.
 * Power and flag symbols (Reference starting `#`) carry no footprint; they are listed, never written.
 *
 * usage: bun write-footprints.ts <tables-dir> <pages-dir>      (from the repository root)
 * Writes the pages in <pages-dir> in place and prints a JSON summary. A page already written is left as it is,
 * so a second run writes the same bytes.
 */
import fs from "node:fs"
import path from "node:path"
import { h7SeedPrototype } from "../../../../../circuits/h7-seed-prototype/board.ts"
import { DESIGNATORS } from "../../../../../circuits/h7-seed-prototype/designators.ts"
import { valueFor } from "../../../../../lib/kicad/value-notation.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../../../../lib/kicad/install.ts"
import { parse, quoteString, type SAtom, type SList } from "../../../../../lib/kicad/sexpr.ts"
import { resolveFootprintLibraries } from "../../../../../tools/pcb/fp-lib-table.ts"

const ROOT_PAGE = "h7-seed-prototype"

/** R15: the only Value fields this step writes, each with the value the page held before it. */
const VALUE_WRITES: Readonly<Record<string, string>> = { J13: "TSW-102-07-G-S", J15: "TSW-102-07-G-S" }

interface Wanted {
  readonly footprint: string
  readonly value: string
}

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
  readonly valuesWritten: readonly string[]
  readonly powerSymbols: readonly string[]
}

function fail(message: string): never {
  throw new Error(`write-footprints.ts: ${message}`)
}

/** The model, keyed by Reference: footprint and value for every component, and which page (block) each is on. */
function modelByReference(): { wanted: Map<string, Wanted>; pages: Map<string, readonly string[]> } {
  const network = h7SeedPrototype()
  const wanted = new Map<string, Wanted>()
  for (const c of network.components) {
    const ref = DESIGNATORS[c.id] ?? fail(`model component ${c.id} has no designator in circuits/h7-seed-prototype/designators.ts`)
    const footprint = c.part?.footprint ?? fail(`model component ${c.id} (${ref}) has no footprint; the model must assign one (not defaulted)`)
    if (wanted.has(ref)) fail(`designator ${ref} names two model components`)
    wanted.set(ref, { footprint, value: valueFor(c) })
  }
  const pages = new Map<string, readonly string[]>()
  for (const block of network.blocks) {
    pages.set(block.prefix, block.componentIds.map((id) => DESIGNATORS[id] ?? fail(`no designator for ${id}`)))
  }
  pages.set(ROOT_PAGE, [])
  return { wanted, pages }
}

/** Every model footprint's nickname resolves through <tables-dir>'s tables and its file exists there. */
function checkLibraries(tablesDir: string, wanted: ReadonlyMap<string, Wanted>): void {
  const resolved = resolveFootprintLibraries({ projectDir: tablesDir, footprintRoot: defaultFootprintDir(defaultKicadCli()) })
  for (const fpid of new Set([...wanted.values()].map((w) => w.footprint))) {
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

function planPage(page: string, text: string, wanted: ReadonlyMap<string, Wanted>, onPage: readonly string[]): { edits: Edit[]; summary: PageSummary } {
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
  const values: string[] = []
  for (const [i, symbol] of placed.entries()) {
    const ref = refs[i] ?? fail(`${page}: symbol ${i} lost its reference`)
    if (ref.startsWith("#")) continue
    const want = wanted.get(ref) ?? fail(`${page}: ${ref} has no model component`)
    const atom = property(symbol, "Footprint")?.atoms[2] ?? fail(`${page}: ${ref} has no Footprint property to write`)
    if (atom.value === want.footprint) already += 1
    else if (atom.value === "") edits.push({ atom, text: quoteString(want.footprint) })
    else fail(`${page}: ${ref}'s Footprint is "${atom.value}", neither empty nor the model's "${want.footprint}"`)
    const before = VALUE_WRITES[ref]
    if (before !== undefined) {
      const v = property(symbol, "Value")?.atoms[2] ?? fail(`${page}: ${ref} has no Value property`)
      if (v.value === before) {
        edits.push({ atom: v, text: quoteString(want.value) })
        values.push(`${ref}: "${before}" -> "${want.value}"`)
      } else if (v.value !== want.value) {
        fail(`${page}: ${ref}'s Value is "${v.value}", neither "${before}" nor the model's "${want.value}"`)
      }
    }
  }
  const summary: PageSummary = {
    page, placedSymbols: placed.length, references: parts.size,
    footprintsWritten: edits.length - values.length, footprintsAlready: already, valuesWritten: values, powerSymbols: power,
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

function main(argv: readonly string[]): void {
  const [tablesDir, pagesDir] = argv
  if (tablesDir === undefined || pagesDir === undefined || argv.length !== 2) fail("usage: bun write-footprints.ts <tables-dir> <pages-dir>")
  const { wanted, pages } = modelByReference()
  checkLibraries(tablesDir, wanted)
  const planned = [...pages.entries()].map(([page, onPage]) => {
    const file = path.join(pagesDir, `${page}.kicad_sch`)
    const text = fs.readFileSync(file, "utf8")
    return { file, text, ...planPage(page, text, wanted, onPage) }
  })
  const handled = planned.reduce((n, p) => n + p.summary.footprintsWritten + p.summary.footprintsAlready, 0)
  const placed = planned.reduce((n, p) => n + p.summary.placedSymbols - p.summary.powerSymbols.length, 0)
  if (handled !== placed) fail(`${handled} Footprint fields handled against ${placed} placed part symbols`)
  for (const p of planned) {
    if (p.edits.length > 0) fs.writeFileSync(p.file, apply(p.text, p.edits))
  }
  console.log(JSON.stringify({ placedPartSymbols: placed, pages: planned.map((p) => p.summary) }, null, 1))
}

main(process.argv.slice(2))
