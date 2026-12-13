/**
 * The h7-pedal's provenance check (h7 pedal pages plan, Task 5; Review Focus 4): every component's
 * `provenance.source` cites at least one `file:line` or ruling id, and every citation it carries
 * resolves. Tasks 6, 8 and 10 run it again over each group's blocks.
 *
 * What resolves:
 * - a `path:line` (`.md`, `.ts` or `.json`): the file exists, under `docs/h7-platform/` for a bare
 *   name such as `parts.md:158` or from the repository root for a path such as
 *   `docs/h7-platform/parts.md:158`, and the line exists and is not blank;
 * - a `decisions.md:<n>` line, in addition: it is written `decisions.md:<n> (<ID>)`, naming the
 *   `### <ID>` entry the line is in, and line `<n>` falls inside that entry. decisions.md is the file
 *   most often amended mid-file, and a line that only has to be non-blank stays green when an
 *   insertion above it moves the entry away (final review M3);
 * - a ruling id (`CR-...`, `R-<n>`, `RR-<n>`, `O-<n>`, `D<n>`): a `### <id>` heading in
 *   `docs/h7-platform/decisions.md`;
 * - a data-sheet citation: a vendor document number in one of the two shapes the h7 sources cite,
 *   optionally followed by a parenthesised revision, then a page, `p. <n>`. The shapes, surveyed from
 *   every h7 component's provenance and the h7 docs (loopback plan Task 4, fix round 1):
 *   - TI literature numbers, S + three letters + three letters or digits (at least one digit) + one or
 *     two revision letters: SBOS724A,
 *     SBVS050N, SBVS121E, SBVS386E, SCDS220M, SCDS255G, SCES200O, SCES296AG, SCES366L, SCES519O,
 *     SLAS533B, SLVSES2J, SLVSEZ8A;
 *   - DS-numbered data sheets, DS + three to eight digits + an optional letter: DS20001733L
 *     (Microchip), DS12110 (ST), DS120 (Electrosmith).
 *   A part number ("TL072 p. 3", "LM317 p. 2", "USB3 p. 2") is not a document number and does not
 *   count. A data-sheet citation cannot be resolved against a file here, so it counts as a citation
 *   without a resolution check (controller ruling: cut one's carrier_c_usbsw cites "TI SCDS220M p. 15
 *   section 8.3" and nothing else). A new vendor's numbering is added here with its own control.
 *
 * A source with no citation, or with one citation that does not resolve, is a problem: a citation
 * that points at nothing is a source nobody can read, which is the failure this check exists for.
 *
 * Its limit: it proves a citation resolves, not that the cited line supports the claim. A pass here
 * is not verification of a part; a reviewer still reads the cited line.
 */
import fs from "node:fs"
import path from "node:path"
import type { Component } from "../../lib/model/index.ts"

const REPO = path.join(import.meta.dir, "../..")
const DOCS = path.join(REPO, "docs/h7-platform")
const DECISIONS = fs.readFileSync(path.join(DOCS, "decisions.md"), "utf8")
const DECISIONS_LINES = DECISIONS.split("\n")
const HEADINGS = new Set(DECISIONS_LINES.filter((l) => l.startsWith("### ")).map((l) => l.slice(4).trim()))

const FILE_LINE = /([\w./-]+\.(?:md|ts|json)):(\d+)/g
/** A data-sheet citation: a TI or DS-numbered document number, an optional `(rev. ...)`, then `p. <n>`. */
export const DATASHEET_PAGE = /\b(?:S[A-Z]{3}(?=[A-Z0-9]{0,2}\d)[A-Z0-9]{3}[A-Z]{1,2}|DS\d{3,8}[A-Z]?)\b(?:\s*\([^)]*\))?\s+p\.\s*\d+/g
const RULING_ID = /\b(CR-[A-Z0-9]+(?:-[A-Z0-9]+)*|RR-\d+|R-\d+|O-\d+|D\d+)\b/g
/** A decisions.md line citation with the entry it names: `decisions.md:<n> (<ID>)`. */
const DECISIONS_CITATION = /(?:^|[\s/(])decisions\.md:(\d+)( \(([^)\s]+)\))?/g

/**
 * The `### <id>` entry decisions.md line `line` (1-based) falls in: the nearest heading at or above it,
 * or null when that heading is not a `### ` entry (or there is none). An entry ends at the next line
 * starting with `#`, as `h7-pedal-rulings.test.ts`'s `entry` reads it.
 */
export function decisionsEntryAt(line: number): string | null {
  for (let i = line - 1; i >= 0; i--) {
    const text = DECISIONS_LINES[i] ?? ""
    if (text.startsWith("### ")) return text.slice(4).trim()
    if (text.startsWith("#")) return null
  }
  return null
}

/**
 * Every problem with the `decisions.md:<n>` line citations in `source`: each must name its entry as
 * `decisions.md:<n> (<ID>)`, the line must exist and not be blank, and it must fall inside `### <ID>`.
 * Empty is a pass; a source with no decisions.md line citation passes.
 */
export function decisionsCitationProblems(source: string): string[] {
  const problems: string[] = []
  for (const m of source.matchAll(DECISIONS_CITATION)) {
    const line = Number(m[1])
    const named = m[3]
    const text = DECISIONS_LINES[line - 1]
    if (text === undefined || text.trim().length === 0) {
      problems.push(`cites decisions.md:${line}, which is ${text === undefined ? "past the end of the file" : "blank"}`)
      continue
    }
    const at = decisionsEntryAt(line)
    if (named === undefined) {
      problems.push(
        `cites decisions.md:${line} without naming its entry; write it "decisions.md:${line} (${at ?? "<ID>"})" so a ` +
          "line that moves out of its entry fails instead of staying green",
      )
    } else if (at !== named) {
      problems.push(`cites decisions.md:${line} (${named}), but line ${line} is in ${at === null ? "no ### entry" : `### ${at}`}`)
    }
  }
  return problems
}

function lineProblem(file: string, line: number): string | null {
  const candidates = file.includes("/") ? [path.join(REPO, file)] : [path.join(DOCS, file), path.join(REPO, file)]
  const found = candidates.find((p) => fs.existsSync(p))
  if (found === undefined) return `cites ${file}:${line}, and no such file exists`
  const lines = fs.readFileSync(found, "utf8").split("\n")
  const text = lines[line - 1]
  if (text === undefined) return `cites ${file}:${line}, past the file's ${lines.length} lines`
  if (text.trim().length === 0) return `cites ${file}:${line}, which is blank`
  return null
}

/** Every problem with one component's provenance. Empty is a pass. */
export function provenanceProblems(c: Component): string[] {
  const source = c.provenance?.source ?? ""
  const problems: string[] = []
  const fileLines = [...source.matchAll(FILE_LINE)]
  // A ruling id is looked for in what is left once the file:line citations are taken out, so a file
  // name such as `R-61.md` is not read as a ruling.
  const rest = source.replace(FILE_LINE, " ")
  const rulings = [...rest.matchAll(RULING_ID)].map((m) => m[1] ?? "")
  const datasheets = [...source.matchAll(DATASHEET_PAGE)]
  if (fileLines.length === 0 && rulings.length === 0 && datasheets.length === 0) {
    return [`${c.id}: provenance ${JSON.stringify(source)} cites no file:line, no ruling id and no data-sheet page`]
  }
  for (const m of fileLines) {
    const problem = lineProblem(m[1] ?? "", Number(m[2]))
    if (problem !== null) problems.push(`${c.id}: ${problem}`)
  }
  for (const id of rulings) {
    if (!HEADINGS.has(id)) problems.push(`${c.id}: cites ruling ${id}, which is not a heading in docs/h7-platform/decisions.md`)
  }
  for (const problem of decisionsCitationProblems(source)) problems.push(`${c.id}: ${problem}`)
  return problems
}
