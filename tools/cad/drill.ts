/**
 * The drill-template proposal (owner, 2026-12-20: *"I want to ensure the drill spec is correct
 * or correct it before ordering the drilled enclosures"*). One decision per template line:
 *
 * - "changed (old -> new)": a check with a cited limit FAILS on the line, the row carries the
 *   diameter the part's own cited need asks for (`proposeDia`; a diameter is never invented
 *   here), and the fit re-run on the proposed template no longer fails that row and fails no
 *   row on the line that passed before.
 * - "kept": every check bearing on the line passes.
 * - "undecided": anything else, with what would settle it (a missing datum, an owner decision,
 *   a finding). A position is never changed: where another reading of the build would move a
 *   hole (`altPosition`), both positions are reported and neither is chosen.
 *
 * The proposed template keeps every line but the changed ones byte for byte.
 */
import type { FitResult } from "./fit.ts"
import type { TemplateHole } from "./template.ts"

export interface DrillLine {
  readonly hole: TemplateHole
  readonly status: "kept" | "changed" | "undecided"
  /** The proposed diameter, on a changed line. */
  readonly newDia?: number
  /** The rows that decide the line, with their verdicts. */
  readonly decidedBy: readonly string[]
  /** What stands between the line and an order: on an undecided line what would settle it; on a changed line what is still open after the change. */
  readonly settle: readonly string[]
  /** Positions another reading of the build would put the hole at; reported, never chosen. */
  readonly alternatives: readonly string[]
}

export interface Proposal {
  readonly line: number
  readonly mm: number
  readonly cite: string
  readonly subject: string
}

/** Short forms of a row's missing items, for a table cell. */
export function shortMissing(s: string): string {
  const datum = /^(\S+) has no datum "([^"]+)"/.exec(s)
  if (datum !== null) return `${datum[1]} datum ${datum[2]}`
  const panel = /\b(A-\d+) \(\S+\) has no datum "([^"]+)"/.exec(s)
  if (panel !== null) return `${panel[1]} datum ${panel[2]}`
  const holds = /holds (A-\d+)\b.*?missing: ([^:]+):/.exec(s)
  if (holds !== null) return `${holds[1]}: ${holds[2]}`
  if (/^[a-z0-9.:-]+$/.test(s)) return `tolerance ${s}`
  const cut = s.indexOf(" (")
  return cut > 0 && cut < 140 ? s.slice(0, cut) : s.slice(0, 140)
}

function n3(v: number): string {
  return Number(v.toFixed(3)).toString()
}

/** One row as a short phrase: what it is, its verdict, and why it is not a pass. */
export function rowPhrase(r: FitResult): string {
  const what = `check ${r.check} ${r.subject}`
  const f = r.finding === undefined ? "" : ` (finding ${r.finding})`
  switch (r.verdict) {
    case "pass":
      return `${what}: pass`
    case "fail":
      return `${what}: FAIL, ${r.measured_mm === null ? "" : `${n3(r.measured_mm)} ${r.unit}`} against ${r.limit_mm === null ? "a missing limit" : n3(r.limit_mm)}${f}`
    case "not run":
      return `${what}: not run, missing ${[...new Set(r.missing.map(shortMissing))].join("; ")}${f}`
    case "no limit":
      return `${what}: no limit${f}`
    case "provisional":
      return `${what}: provisional, awaits your confirmation of enclosure.json${f}`
    case "owner decision":
      return `${what}: your decision (see the questions below)${f}`
  }
}

/** What would settle a non-passing row, grouped so a finding is named once rather than by each of its rows. */
function settleItems(rows: readonly FitResult[]): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const add = (s: string): void => {
    if (!seen.has(s)) {
      seen.add(s)
      out.push(s)
    }
  }
  for (const r of rows) {
    if (r.verdict === "pass") continue
    if (r.finding !== undefined) add(`finding ${r.finding} (see Findings)`)
    // the part named in the subject is the line's own; without it one question reads as one item across lines
    else if (r.verdict === "owner decision") add(`your decision: ${r.subject.includes(": ") ? r.subject.slice(r.subject.indexOf(": ") + 2) : r.subject}`)
    else if (r.verdict === "provisional") add("your confirmation of enclosure.json's allowed overlaps")
    else if (r.verdict === "not run") for (const m of r.missing) add(`missing ${shortMissing(m)}`)
    else add(rowPhrase(r))
  }
  return out
}

/** A diameter as Tayda's template writes it: at least one decimal. */
export function dia(v: number): string {
  return Number.isInteger(v) ? v.toFixed(1) : String(v)
}

/** The diameters failing rows ask for, one per line; two different needs on one line refuse. */
export function proposals(results: readonly FitResult[]): Proposal[] {
  const by = new Map<number, Proposal>()
  for (const r of results) {
    if (r.verdict !== "fail" || r.proposeDia === undefined || r.hole === undefined) continue
    const p = { line: r.hole, mm: r.proposeDia.mm, cite: r.proposeDia.cite, subject: r.subject }
    const had = by.get(r.hole)
    if (had !== undefined && had.mm !== p.mm) throw new Error(`template line ${r.hole}: "${had.subject}" asks for ${had.mm} and "${p.subject}" for ${p.mm}; two parts in one hole is not a drill proposal`)
    by.set(r.hole, p)
  }
  return [...by.values()].sort((a, b) => a.line - b.line)
}

/** The template text with each proposed line's diameter replaced; every other line is kept as it was. */
export function proposedTemplate(original: string, holes: readonly TemplateHole[], props: readonly Proposal[]): string {
  const lines = original.split("\n")
  for (const p of props) {
    const h = holes.find((x) => x.line === p.line)
    const text = lines[p.line - 1]
    if (h === undefined || text === undefined) throw new Error(`template line ${p.line} does not exist`)
    // only the diameter field changes; side, x and y keep the original text (8.1 0.0 7.0 stays 0.0 7.0)
    const fields = text.trim().split(/\s+/)
    lines[p.line - 1] = [fields[0] ?? h.side, dia(p.mm), ...fields.slice(2)].join("\t")
  }
  return lines.join("\n")
}

function key(r: FitResult): string {
  return `${r.check}|${r.subject}`
}

const REF = /\b[A-Z]+\d+\b/g

/** The part a row with a hole is about: its subject's first word, when that is a reference. */
function leadRef(r: FitResult): string | undefined {
  const first = r.subject.split(" ")[0] ?? ""
  return /^[A-Z]+\d+$/.test(first) ? first : undefined
}

/**
 * Which template lines each row bears on: its `holes`, else its `hole`, else the lines of the
 * parts it names (an overlap's two bodies, the references in its subject), read off the rows
 * that do carry a hole. A row that reaches no line is `unplaced`, so that no row, and above all
 * no failing one, drops out of the drill decision unseen.
 */
export function placeRows(results: readonly FitResult[]): { byLine: Map<number, FitResult[]>; unplaced: FitResult[] } {
  const refLines = new Map<string, Set<number>>()
  for (const r of results) {
    const ref = leadRef(r)
    if (ref === undefined || r.hole === undefined) continue
    refLines.set(ref, (refLines.get(ref) ?? new Set()).add(r.hole))
  }
  const byLine = new Map<number, FitResult[]>()
  const unplaced: FitResult[] = []
  for (const r of results) {
    let lines: number[]
    if (r.holes !== undefined) lines = r.holes
    else if (r.hole !== undefined) lines = [r.hole]
    else {
      const refs = new Set([...(r.overlap === undefined ? [] : [r.overlap.a, r.overlap.b]), ...[...r.subject.matchAll(REF)].map((m) => m[0])])
      lines = [...new Set([...refs].flatMap((ref) => [...(refLines.get(ref) ?? [])]))].sort((a, b) => a - b)
    }
    if (lines.length === 0) unplaced.push(r)
    for (const l of lines) byLine.set(l, [...(byLine.get(l) ?? []), r])
  }
  return { byLine, unplaced }
}

/**
 * Ruling R21: after a change, the row that asked for it may be left short of a pass only for
 * want of Tayda's drilled-diameter tolerance, which Tayda does not publish and which stops the
 * hole-size check on every hole alike. Anything else missing, or any other verdict, is not a
 * cleared row.
 */
const R21_MISSING = "tayda-drill-diameter"

function cleared(r: FitResult): boolean {
  return r.verdict === "pass" || (r.verdict === "not run" && r.missing.length === 1 && r.missing[0] === R21_MISSING)
}

/** The decision for every template line, from the fit on the template and the fit re-run on the proposal (null when nothing was proposed). */
export function decideDrill(holes: readonly TemplateHole[], results: readonly FitResult[], rerun: readonly FitResult[] | null): DrillLine[] {
  const props = proposals(results)
  if (props.length > 0 && rerun === null) throw new Error("diameters were proposed but the fit was not re-run on the proposed template; a change is only made when the re-run shows it clears its row")
  const placed = placeRows(results).byLine
  const placedAfter = rerun === null ? new Map<number, FitResult[]>() : placeRows(rerun).byLine
  // the proposals are re-run together, so a new fail anywhere in the re-run (any line, or a row on
  // no line) cannot be laid at one change's door: it holds every change back
  const failedBefore = new Set(results.filter((r) => r.verdict === "fail").map(key))
  const newFails = (rerun ?? []).filter((r) => r.verdict === "fail" && !failedBefore.has(key(r)))
  return holes.map((h) => {
    const rows = placed.get(h.line) ?? []
    const alternatives = [...new Set(rows.flatMap((r) => (r.altPosition === undefined ? [] : [`(${r.altPosition.x}, ${r.altPosition.y}) if ${r.altPosition.reading}`])))]
    const p = props.find((x) => x.line === h.line)
    if (p !== undefined && rerun !== null) {
      const after = placedAfter.get(h.line) ?? []
      const proposer = after.find((r) => r.check === 3 && r.subject === p.subject)
      const before = rows.find((r) => r.check === 3 && r.subject === p.subject)
      if (proposer !== undefined && before !== undefined && cleared(proposer) && newFails.length === 0) {
        const residual = proposer.verdict === "not run" ? ` (R21: the only thing missing is Tayda's drilled-diameter tolerance, ${R21_MISSING}, which no hole can be checked against; "changed" is not a pass)` : ""
        // a clearance behind the hole that could not be measured is named: the new size is checked, the room behind it is not
        const behind = after.filter((r) => r.check === 7 && r.verdict === "not run").map((r) => `; NOT CHECKED: ${r.subject} (check 7) is not run, so the room behind the hole is not checked`)
        return {
          hole: h,
          status: "changed",
          newDia: p.mm,
          decidedBy: [`${rowPhrase(before)} at ${dia(h.dia)}; re-run at ${dia(p.mm)} (the part's own stated hole: ${p.cite}): ${proposer.verdict}${residual}${behind.join("")}`],
          settle: settleItems(after),
          alternatives,
        }
      }
      const why = proposer === undefined
        ? "the re-run has no such row"
        : proposer.verdict === "fail"
          ? `the re-run still fails it (${rowPhrase(proposer)})`
          : !cleared(proposer)
            ? `the re-run leaves it ${rowPhrase(proposer)}, which R21 does not accept as cleared`
            : `the re-run of the whole proposal fails rows that passed before: ${newFails.map(rowPhrase).join("; ")}`
      return { hole: h, status: "undecided", decidedBy: rows.map(rowPhrase), settle: [`${dia(p.mm)} was proposed from ${p.cite}, but ${why}`, ...settleItems(rows)], alternatives }
    }
    if (rows.length > 0 && rows.every((r) => r.verdict === "pass")) return { hole: h, status: "kept", decidedBy: rows.map(rowPhrase), settle: [], alternatives }
    return { hole: h, status: "undecided", decidedBy: rows.map(rowPhrase), settle: rows.length === 0 ? ["no check bears on this line: nothing modelled sits in it"] : settleItems(rows), alternatives }
  })
}
