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

/** The decision for every template line, from the fit on the template and the fit re-run on the proposal (null when nothing was proposed). */
export function decideDrill(holes: readonly TemplateHole[], results: readonly FitResult[], rerun: readonly FitResult[] | null): DrillLine[] {
  const props = proposals(results)
  if (props.length > 0 && rerun === null) throw new Error("diameters were proposed but the fit was not re-run on the proposed template; a change is only made when the re-run shows it clears its row")
  return holes.map((h) => {
    const rows = results.filter((r) => r.hole === h.line)
    const alternatives = [...new Set(rows.flatMap((r) => (r.altPosition === undefined ? [] : [`(${r.altPosition.x}, ${r.altPosition.y}) if ${r.altPosition.reading}`])))]
    const p = props.find((x) => x.line === h.line)
    if (p !== undefined && rerun !== null) {
      const after = rerun.filter((r) => r.hole === h.line)
      const failedBefore = new Set(rows.filter((r) => r.verdict === "fail").map(key))
      const proposer = after.find((r) => r.check === 3 && r.subject === p.subject)
      const newFails = after.filter((r) => r.verdict === "fail" && !failedBefore.has(key(r)))
      const before = rows.find((r) => r.subject === p.subject)
      if (proposer !== undefined && before !== undefined && proposer.verdict !== "fail" && newFails.length === 0) {
        return {
          hole: h,
          status: "changed",
          newDia: p.mm,
          decidedBy: [`${rowPhrase(before)} at ${dia(h.dia)}; re-run at ${dia(p.mm)} (the part's own stated hole: ${p.cite}): ${proposer.verdict}${proposer.verdict === "not run" ? `, missing ${proposer.missing.map(shortMissing).join("; ")}` : ""}`],
          settle: settleItems(after),
          alternatives,
        }
      }
      const why = proposer === undefined ? "the re-run has no such row" : proposer.verdict === "fail" ? `the re-run still fails it (${rowPhrase(proposer)})` : `the re-run fails other rows on the line: ${newFails.map(rowPhrase).join("; ")}`
      return { hole: h, status: "undecided", decidedBy: rows.map(rowPhrase), settle: [`${dia(p.mm)} was proposed from ${p.cite}, but ${why}`, ...settleItems(rows)], alternatives }
    }
    if (rows.length > 0 && rows.every((r) => r.verdict === "pass")) return { hole: h, status: "kept", decidedBy: rows.map(rowPhrase), settle: [], alternatives }
    return { hole: h, status: "undecided", decidedBy: rows.map(rowPhrase), settle: rows.length === 0 ? ["no check bears on this line: nothing modelled sits in it"] : settleItems(rows), alternatives }
  })
}
