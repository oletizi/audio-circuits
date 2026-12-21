/**
 * The fit checks' vocabulary and verdicts: a measurement says what was measured and which limit
 * applies (a datasheet or owner-set value, and the published tolerances stacked against it);
 * `judge` turns it into a verdict. The measuring is in fit-checks.ts (checks 2-8, from the
 * assembly's pose and the parts' datums) and here (check 1, from the assembly STEP itself).
 *
 * Verdict rules (spec, "Where the limits come from"):
 * - "at least": passes when measured - stack > value (a clearance stays above zero with every
 *   tolerance against it). "at most": passes when measured + stack <= value (a hole's radial
 *   play covers the offset plus the stacked position tolerances). At exactly zero margin the
 *   two rules go opposite ways, as the spec words them: a clearance of exactly zero is not
 *   "above zero" and fails; a play exactly equal to offset plus stack "covers" it and passes.
 *   Both sides are rounded to 1e-9 mm first, so floating-point noise cannot decide a tie.
 * - A missing tolerance or a missing limit value is never zero and never a pass: the row is
 *   "not run", naming what is missing. Since a tolerance only ever counts against a fit, a
 *   row that already fails on its known contributors fails, and says what is still missing;
 *   likewise an "at least" row with a missing minimum fails when it fails for a minimum of 0.
 * - No limit at all: "no limit". A measurement that could not be taken: "not run".
 * - A row only the owner can settle (no change to its hole cures it, and each way of building
 *   it has a stated consequence): "owner decision", with every option and its consequence;
 *   never a pass and never a fail, and counted on its own.
 * - Overlaps (check 1) pass only when enclosure.json allows that pair and the volume is within
 *   its max_mm3. Until the owner confirms the list, or while the entry that allows it is only
 *   PROPOSED, an overlap within its allowance is "provisional": neither pass nor fail, and
 *   counted on its own. An overlap no entry allows, or over its allowance, fails.
 */
import fs from "node:fs"
import path from "node:path"
import { repoRoot, runCadJson } from "./env.ts"
import { missingReason, stack } from "./tolerance.ts"

export type Check = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export interface Limit {
  readonly kind: "at least" | "at most"
  /** The datasheet or owner-set value the measurement is held to; null when its source does not give it. */
  readonly value_mm: number | null
  readonly valueSource: string
  /** Why value_mm is null: the datum that is absent and where it would come from. */
  readonly valueMissing?: string
  /** Tolerance names (tools/cad/tolerance.ts) stacked against the fit. */
  readonly stack: readonly string[]
  /**
   * Contributors the stack should hold but cannot name, because the datum their tolerance is
   * taken from is absent: each one says which. Never a zero: they are listed as MISSING.
   */
  readonly stackMissing?: readonly string[]
}

export interface FitMeasurement {
  check: Check
  subject: string
  measured_mm: number | null
  /** What measured_mm counts: mm, or mm3 for an overlap volume, or deg for an angle. */
  unit: "mm" | "mm3" | "deg"
  note: string
  /** The drill-template line (1-based) the row bears on, when it bears on one. */
  hole?: number
  /** Every template line the row bears on, when it is more than `hole` (a spacing row names two rows of holes). */
  holes?: number[]
  /** null: nothing publishes a limit for this measurement. */
  limit?: Limit | null
  /** The measurement could not be taken, and why (a missing datum, named). */
  notRun?: string
  overlap?: { a: string; b: string; volume_mm3: number }
  /**
   * A row only the owner can settle: no change to the hole cures or condemns it, and each way of
   * building it has a stated consequence. Judged "owner decision", never pass and never fail.
   */
  ownerDecision?: OwnerDecision
  /**
   * The hole diameter the part's own cited need asks for (a panel part's stated mounting hole or
   * cut-out), carried for the drill-template proposal (tools/cad/drill.ts), which never invents one.
   */
  proposeDia?: { mm: number; cite: string }
  /**
   * Where the part's own axis puts its hole (template x, y), when the part is located by its pins
   * under an owner decision (G353) and so its axis is off the template's hole; carried for the
   * drill-template proposal, which moves the hole there only through the same re-run rules.
   */
  proposeAt?: { x: number; y: number; cite: string }
  /**
   * A row between two parts fixed to the board, or a part and the board itself: no change to any
   * drill-template line (position or diameter) can change what it measures, since the parts' places
   * on the board are set by their pads. Stated as why; the drill proposal never attaches the row
   * to a line, and the report gives it its own section, still counted (owner, 2026-12-20: *"why
   * would moving the mounting holes for the pots have any effect on the pots' geometry on the
   * board?"*).
   */
  boardFinding?: string
  /** The finding (tools/cad/fit-findings.ts) this row is a consequence of; the report shows it under that finding, still counted. */
  finding?: string
}

export interface OwnerOption {
  readonly choice: string
  readonly consequence: string
}

export interface OwnerDecision {
  readonly question: string
  readonly options: readonly OwnerOption[]
}

export interface FitResult extends FitMeasurement {
  limit_mm: number | null
  limitSource: string
  verdict: "pass" | "fail" | "no limit" | "not run" | "provisional" | "owner decision"
  /** The owner's options, on an "owner decision" row. */
  options?: readonly OwnerOption[]
  /** What the row lacks: missing tolerance names, a missing limit value, or why it could not be measured. Empty when nothing is missing. */
  missing: string[]
}

export interface AllowedOverlap {
  /** The part whose own mounting feature this is. */
  ref: string
  /** The body that feature legitimately enters. */
  other: string
  feature: string
  max_mm3: number
  note: string
  /** "proposed": put forward for the owner (R20) and not yet confirmed; such an entry never yields a pass. */
  status?: "proposed"
}

export interface EnclosureRules {
  /** "unconfirmed" until the owner confirms the list (plan Task 10); overlap verdicts are provisional until then. */
  status: "unconfirmed" | "confirmed"
  allowed_overlaps: AllowedOverlap[]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function defaultRulesPath(): string {
  return path.join(repoRoot(), "docs", "soundsketch", "enclosure", "enclosure.json")
}

export function loadEnclosureRules(file: string = defaultRulesPath()): EnclosureRules {
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!isRecord(raw)) throw new Error(`${file} must be an object`)
  const status = raw["status"]
  if (status !== "unconfirmed" && status !== "confirmed") throw new Error(`${file}: status must be "unconfirmed" or "confirmed" (the owner confirms the allowed overlaps)`)
  const list = raw["allowed_overlaps"]
  if (!Array.isArray(list)) throw new Error(`${file}: allowed_overlaps must be an array`)
  const allowed = list.map((v: unknown, i): AllowedOverlap => {
    const w = `${file}: allowed_overlaps[${i}]`
    if (!isRecord(v)) throw new Error(`${w} must be an object`)
    const s = (k: string): string => {
      const x = v[k]
      if (typeof x !== "string" || x.trim() === "") throw new Error(`${w}: "${k}" must be a non-empty string`)
      return x
    }
    const max = v["max_mm3"]
    if (typeof max !== "number" || !(max >= 0)) throw new Error(`${w}: max_mm3 must be a non-negative number`)
    const st = v["status"]
    if (st !== undefined && st !== "proposed") throw new Error(`${w}: status, when given, must be "proposed"`)
    return { ref: s("ref"), other: s("other"), feature: s("feature"), max_mm3: max, note: s("note"), ...(st === "proposed" ? { status: "proposed" as const } : {}) }
  })
  return { status, allowed_overlaps: allowed }
}

function fmt(n: number): string {
  return Number(n.toFixed(3)).toString()
}

function judgeOverlap(m: FitMeasurement, o: NonNullable<FitMeasurement["overlap"]>, rules: EnclosureRules): Omit<FitResult, "missing"> {
  const provisional = rules.status === "confirmed" ? "" : "PROVISIONAL (enclosure.json allowed_overlaps not yet confirmed by the owner): "
  const rule = rules.allowed_overlaps.find((r) => (r.ref === o.a && r.other === o.b) || (r.ref === o.b && r.other === o.a))
  if (rule === undefined) {
    // a collision fails whatever the list's status, so it carries no PROVISIONAL prefix
    return { ...m, limit_mm: 0, limitSource: `${o.a} and ${o.b} share ${fmt(o.volume_mm3)} mm3; no allowed overlap in enclosure.json names this pair, so it is a collision`, verdict: "fail" }
  }
  // A relative 1e-9 absorbs floating-point rounding in the boolean's volume (a bound equal to the
  // feature's own volume measures 49.15200000000002 against 49.152); it is not a fit allowance.
  const ok = o.volume_mm3 <= rule.max_mm3 * (1 + 1e-9)
  const proposed = rule.status === "proposed" ? "PROPOSED entry (R20), awaiting the owner: " : ""
  const verdict = !ok ? "fail" : proposed !== "" || provisional !== "" ? "provisional" : "pass"
  return { ...m, limit_mm: rule.max_mm3, limitSource: `${verdict === "fail" ? "" : provisional}${proposed}enclosure.json allows ${rule.ref} into ${rule.other} (${rule.feature}) up to ${fmt(rule.max_mm3)} mm3: ${rule.note}`, verdict }
}

function round9(n: number): number {
  return Math.round(n * 1e9) / 1e9
}

function missingOf(m: FitMeasurement): string[] {
  if (m.notRun !== undefined) return [m.notRun]
  if (m.ownerDecision !== undefined || m.overlap !== undefined || m.limit === undefined || m.limit === null) return []
  const L = m.limit
  return [...stack(L.stack).missing, ...(L.stackMissing ?? []), ...(L.value_mm === null ? [L.valueMissing ?? "the limit value"] : [])]
}

function judgeOne(m: FitMeasurement, rules: EnclosureRules): Omit<FitResult, "missing"> {
  if (m.notRun !== undefined) return { ...m, limit_mm: null, limitSource: `not run: ${m.notRun}`, verdict: "not run" }
  if (m.ownerDecision !== undefined) {
    const d = m.ownerDecision
    if (d.options.length < 2) throw new Error(`${m.subject}: an owner decision needs at least two options, each with its consequence; one option is not a choice`)
    const opts = d.options.map((o, i) => `(${i + 1}) ${o.choice}: ${o.consequence}`)
    return { ...m, limit_mm: null, limitSource: `OWNER DECISION: ${d.question} | ${opts.join(" | ")}`, verdict: "owner decision", options: d.options }
  }
  if (m.overlap !== undefined) return judgeOverlap(m, m.overlap, rules)
  if (m.limit === undefined || m.limit === null) return { ...m, limit_mm: null, limitSource: "no published or owner-set limit", verdict: "no limit" }
  if (m.measured_mm === null) return { ...m, limit_mm: null, limitSource: "not run: nothing was measured", verdict: "not run" }
  const L = m.limit
  const s = stack(L.stack)
  const contributors = s.contributors.map((c) => `${c.name} +/-${fmt(c.mm)} (${c.source})`)
  const missing = [...s.missing.map((n) => `${n}: ${missingReason(n)}`), ...(L.stackMissing ?? []), ...(L.value_mm === null ? [L.valueMissing ?? "the limit value"] : [])]
  const parts = [
    L.value_mm === null ? `limit value MISSING` : `${L.kind} ${fmt(L.value_mm)} (${L.valueSource})`,
    `stack ${fmt(s.mm)}: ${contributors.join("; ") || "none"}`,
    ...(missing.length > 0 ? [`MISSING: ${missing.join("; ")}`] : []),
  ]
  if (L.kind === "at most" && L.value_mm === null) return { ...m, limit_mm: null, limitSource: `not run: ${parts.join(" | ")}`, verdict: "not run" }
  const limit = round9(L.kind === "at least" ? (L.value_mm ?? 0) + s.mm : (L.value_mm ?? NaN) - s.mm)
  const measured = round9(m.measured_mm)
  const ok = L.kind === "at least" ? measured > limit : measured <= limit
  if (!ok) {
    const why = missing.length > 0 ? ` | fails on the known contributors alone${L.value_mm === null ? " and for any minimum of 0 or more" : ""}` : ""
    return { ...m, limit_mm: limit, limitSource: parts.join(" | ") + why, verdict: "fail" }
  }
  if (missing.length > 0) return { ...m, limit_mm: L.value_mm === null ? null : limit, limitSource: `not run: ${parts.join(" | ")}`, verdict: "not run" }
  return { ...m, limit_mm: limit, limitSource: parts.join(" | "), verdict: "pass" }
}

export function judge(m: readonly FitMeasurement[], rules: EnclosureRules): FitResult[] {
  return m.map((x) => ({ ...judgeOne(x, rules), missing: missingOf(x) }))
}

export interface Probe {
  readonly name: string
  readonly origin: readonly number[]
  readonly dir: readonly number[]
  readonly radius: number
  readonly length: number
  readonly exclude: readonly string[]
}

export interface Geometry {
  readonly bodies: string[]
  readonly shellOnly: string[]
  readonly overlaps: { a: string; b: string; volume: number }[]
  readonly distances: { a: string; b: string; mm: number }[]
  readonly probes: { name: string; hits: { body: string; depth: number }[] }[]
}

/** Overlaps, distances and probes on an assembly STEP (tools/cad/py/fit_check.py). */
/**
 * `moves`: bodies translated (enclosure frame, mm) before anything is measured, to put the
 * assembly in its build state (the pots and toggles raised off the board to the face).
 */
export function measureGeometry(step: string, job: { distances?: readonly (readonly [string, string])[]; probes?: readonly Probe[]; moves?: Readonly<Record<string, readonly number[]>> }, scratch: string): Geometry {
  fs.mkdirSync(scratch, { recursive: true })
  const file = path.join(scratch, "fit-job.json")
  fs.writeFileSync(file, JSON.stringify({ step, distances: job.distances ?? [], probes: job.probes ?? [], moves: job.moves ?? {} }))
  const r = runCadJson("fit_check.py", ["measure", file])
  if (!isRecord(r) || !Array.isArray(r["bodies"]) || !Array.isArray(r["overlaps"]) || !Array.isArray(r["distances"]) || !Array.isArray(r["probes"]) || !Array.isArray(r["shell_only"])) {
    throw new Error("fit_check.py printed an unexpected record: the script and tools/cad/fit.ts disagree")
  }
  const str = (v: unknown): string => {
    if (typeof v !== "string") throw new Error("fit_check.py printed a non-string name")
    return v
  }
  const num = (v: unknown): number => {
    if (typeof v !== "number") throw new Error("fit_check.py printed a non-number measurement")
    return v
  }
  const rec = (v: unknown): Record<string, unknown> => {
    if (!isRecord(v)) throw new Error("fit_check.py printed a malformed entry")
    return v
  }
  return {
    bodies: r["bodies"].map(str),
    shellOnly: r["shell_only"].map(str),
    overlaps: r["overlaps"].map((o) => ({ a: str(rec(o)["a"]), b: str(rec(o)["b"]), volume: num(rec(o)["volume"]) })),
    distances: r["distances"].map((d) => ({ a: str(rec(d)["a"]), b: str(rec(d)["b"]), mm: num(rec(d)["mm"]) })),
    probes: r["probes"].map((p) => {
      const hits = rec(p)["hits"]
      if (!Array.isArray(hits)) throw new Error("fit_check.py printed a probe without hits")
      return { name: str(rec(p)["name"]), hits: hits.map((h) => ({ body: str(rec(h)["body"]), depth: num(rec(h)["depth"]) })) }
    }),
  }
}

/**
 * Every body the assembly was built with must be in the measured geometry: a body the pass did not
 * load has no collision rows, and a collision row missing from a re-run is read as cleared, so a
 * missing body would pass as a fix.
 */
export function requireBodies(expected: readonly string[], g: Pick<Geometry, "bodies">): void {
  const missing = expected.filter((n) => !g.bodies.includes(n))
  if (missing.length > 0) throw new Error(`the geometry pass did not load ${missing.join(", ")}: its collision rows would be missing, not measured; check the assembly STEP's named components (tools/cad/py/xcaf.py)`)
}

/** Check 1 rows from a measured geometry: one per overlapping pair, and one per body with no solid (it cannot be checked). */
export function overlapRows(g: Geometry): FitMeasurement[] {
  const rows: FitMeasurement[] = g.overlaps.map((o) => ({
    check: 1,
    subject: `${o.a} x ${o.b}`,
    measured_mm: Number(o.volume.toFixed(3)),
    unit: "mm3",
    note: "common volume of the two bodies' solids",
    overlap: { a: o.a, b: o.b, volume_mm3: o.volume },
  }))
  for (const n of g.shellOnly) {
    rows.push({ check: 1, subject: `${n} (no solid)`, measured_mm: null, unit: "mm3", note: "", notRun: `${n}'s model has open shells and no solid, so it has no volume to overlap anything` })
  }
  return rows
}

/** Check 1 on an assembly STEP: every pair of named bodies whose solids share volume. */
export function measureOverlaps(step: string): FitMeasurement[] {
  return overlapRows(measureGeometry(step, {}, path.join(path.dirname(step), "fit")))
}
