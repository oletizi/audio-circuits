// The owner's own words about the two bench schematic pages, read out of
// docs/schematic/verdicts.md, and the sha256 identities those words are bound to.
//
// This module extracts what he wrote. It never decides, derives or names a
// status: approval is state he writes, and the cover prints his strings with
// their dates and nothing else (EVALUATING-DRAWINGS.md).
//
// Everything is read from ONE entry, located by its `## ` heading. The entries
// either side of it carry their own `Verdict, verbatim` line, so a whole-file
// search would either refuse as duplicated or, worse, return another circuit's
// verdict as this one's. And one of this entry's two phrases contains the other
// as a prefix, so no parse here searches for a quoted phrase: each quotation is
// taken from its own labelled line.
import { createHash } from "node:crypto"

export interface BoundFile { readonly path: string; readonly sha256: string }
export interface Quoted { readonly words: string; readonly date: string }

const ENTRY_HEADING =
  "## cmos-chaos-lfo and vco-current-drive, the first two off-board bench experiments, copperhead drafts repaired with akcli"
const WHERE = "docs/schematic/verdicts.md"

/** The bench entry's text: from its heading to the next `## ` heading (a `### ` does not end it). */
function benchEntry(verdictsMd: string): string {
  const lines = verdictsMd.split("\n")
  const at = lines.flatMap((l, i) => (l === ENTRY_HEADING ? [i] : []))
  if (at.length === 0) {
    throw new Error(
      `bench entry heading is absent from ${WHERE}: expected the line "${ENTRY_HEADING}". ` +
      `It is the anchor every quotation is read under; it is not searched for by approximation, ` +
      `because the neighbouring entries carry their own verdict lines. If the heading was reworded, ` +
      `update ENTRY_HEADING in tools/bench-packet/verdict.ts to match.`)
  }
  if (at.length > 1) {
    throw new Error(
      `bench entry heading appears more than once in ${WHERE} (lines ${at.map((i) => i + 1).join(", ")}). ` +
      `Which entry is meant cannot be chosen by this tool; remove the duplicate.`)
  }
  const rest = lines.slice(at[0] + 1)
  const stop = rest.findIndex((l) => l.startsWith("## "))
  return lines.slice(at[0], stop === -1 ? undefined : at[0] + 1 + stop).join("\n")
}

/** One labelled line's quotation, within the bench entry only. */
function quoteFor(verdictsMd: string, label: string): Quoted {
  const hits = benchEntry(verdictsMd).split("\n").filter((l) => l.startsWith(`- **${label}**`))
  if (hits.length === 0) {
    throw new Error(
      `the "${label}" line is absent from the bench entry in ${WHERE}: expected a line beginning ` +
      `"- **${label}** (YYYY-MM-DD): *"..."*". It is not defaulted or searched for elsewhere; ` +
      `without his recorded words the cover has nothing to print.`)
  }
  if (hits.length > 1) {
    throw new Error(
      `the "${label}" line appears more than once in the bench entry in ${WHERE} (${hits.length} times). ` +
      `This tool will not pick one; keep a single line per label in the entry.`)
  }
  const m = /^- \*\*[^*]+\*\* \((\d{4}-\d{2}-\d{2})\): \*"([^"]+)"\*/.exec(hits[0])
  if (m === null) {
    throw new Error(
      `the "${label}" line in the bench entry in ${WHERE} does not read ` +
      `"- **${label}** (YYYY-MM-DD): *"words"*": ${hits[0]}`)
  }
  return { words: m[2], date: m[1] }
}

export function verdictQuote(verdictsMd: string): Quoted {
  return quoteFor(verdictsMd, "Verdict, verbatim")
}

export function approvalQuote(verdictsMd: string): Quoted {
  return quoteFor(verdictsMd, "Approval, verbatim")
}

/**
 * The four bound files of the `Sheets:` block. A sheet is written with its
 * full path and a `.kicad_pro` written with its bare name, which lives beside
 * that sheet; the path is resolved from it.
 */
export function boundFiles(verdictsMd: string): readonly BoundFile[] {
  const lines = benchEntry(verdictsMd).split("\n")
  const from = lines.findIndex((l) => l.startsWith("- **Sheets:**"))
  if (from === -1) {
    throw new Error(`the "- **Sheets:**" block is absent from the bench entry in ${WHERE}; the bound files cannot be read.`)
  }
  const after = lines.slice(from + 1)
  const stop = after.findIndex((l) => l.startsWith("- **"))
  const block = after.slice(0, stop === -1 ? undefined : stop).join("\n")
  const out: BoundFile[] = []
  let dir = ""
  for (const m of block.matchAll(/`([^`]+)`\s+sha256\s+`([0-9a-f]{64})`/g)) {
    const given = m[1]
    if (!given.includes("/") && dir === "") {
      throw new Error(
        `the Sheets block in the bench entry of ${WHERE} names "${given}" with no directory before any sheet: ` +
        `a bare .kicad_pro name is resolved against the sheet it follows, so it must come after the sheet ` +
        `whose directory it belongs to. The path is not guessed.`)
    }
    const path = given.includes("/") ? given : `${dir}/${given}`
    if (given.includes("/")) dir = given.slice(0, given.lastIndexOf("/"))
    out.push({ path, sha256: m[2] })
  }
  if (out.length !== 4) {
    throw new Error(
      `the Sheets block in the bench entry of ${WHERE} yields ${out.length} path+sha256 pairs; expected four ` +
      `(a sheet and a project file for each of two circuits). The count is checked because a short parse ` +
      `would silently bind fewer files than the cover claims.`)
  }
  return out
}

/** Hash each file and throw on the first whose bytes differ from the recorded sha256. */
export function assertBound(files: readonly BoundFile[], read: (p: string) => Buffer): void {
  for (const f of files) {
    const actual = createHash("sha256").update(read(f.path)).digest("hex")
    if (actual !== f.sha256) {
      throw new Error(
        `${f.path} no longer matches the identity recorded in ${WHERE}: recorded ${f.sha256}, on disk ${actual}. ` +
        `His verdict is bound to the recorded bytes, so a cover must not be printed over changed ones; ` +
        `the page has to be shown to him again.`)
    }
  }
}
