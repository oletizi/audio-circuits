/**
 * The fit report, for the owner deciding whether the drill template can be ordered.
 *
 * Order: what was run (fork commit, part set, date); the drill template, one row per line (kept,
 * changed or undecided, tools/cad/drill.ts); the count line; the open questions only the owner
 * can answer; the findings, each with the rows it accounts for; one table per check for the rest;
 * the unmodelled parts and layer overrides. A part's omitted model features stand beside each of
 * its rows. "not run", "no limit", "provisional" and "owner decision" are never counted as passes.
 */
import { dia, placeRows, rowPhrase, shortMissing, type DrillLine } from "./drill.ts"
import { counted, type EnclosureRules, type FitResult } from "./fit.ts"
import { FINDINGS } from "./fit-findings.ts"
import { missingReason } from "./tolerance.ts"
import { assumptionsSection, mountingSection } from "./report-mounting.ts"

export interface ReportMeta {
  partSet: string
  forkCommit: string
  unmodelled: string[]
  layerOverrides: string[]
  /** Reference -> the features its model omits (from its generator or manifest). */
  omitted: Record<string, string[]>
  date: string
  /** The enclosure spec's wall_origin reading the side holes were placed by. */
  reading: string
  /** Repository-relative path of the template the enclosure was drilled to. */
  template: string
  drill: DrillLine[]
  /** Repository-relative path of the proposed template, or null when nothing was changed. */
  proposedTemplate: string | null
  rules: EnclosureRules
  /** The enclosure source's drawn-but-not-dimensioned geometry, which the owner is asked to confirm. */
  enclosureOpen: string[]
  /** What the enclosure model leaves out (its source's not_modelled). */
  notModelled: string[]
  /** The fit re-run on the proposed template, or null when nothing was proposed. */
  rerun: readonly FitResult[] | null
  /** Bodies the one-solid STEP for Onshape turned into their bounding box. */
  boxed: readonly string[]
  /** Which state the STEP files and the renders show, in words. */
  stepState: string
  /** The owner's decisions the part set builds to, with the references each applies to. */
  decisions: readonly { id: string; owner: string; decides: string; refs: readonly string[] }[]
}

/** The re-run's count, and every row whose verdict it changed, matched by check and subject. */
function rerunLines(results: readonly FitResult[], rerun: readonly FitResult[] | null): string[] {
  if (rerun === null) return []
  const before = new Map(results.map((r) => [`${r.check}|${r.subject}`, r.verdict]))
  const moved = rerun.filter((r) => counted(r)).flatMap((r) => {
    const was = before.get(`${r.check}|${r.subject}`)
    return was === r.verdict ? [] : [`- check ${r.check} ${cell(r.subject)}: ${was ?? "absent"} → ${r.verdict}`]
  })
  const gone = results.filter((r) => counted(r) && !rerun.some((x) => x.check === r.check && x.subject === r.subject)).map((r) => `- check ${r.check} ${cell(r.subject)}: ${r.verdict} → absent`)
  // the template's spacing as the proposal leaves it: a finding with no limit, so no verdict changes to show it
  const spacing = rerun.filter((r) => r.check === 2 && r.subject.startsWith("template spacing")).map((r) => `- ${cell(r.subject)}: ${r.measured_mm ?? "?"} ${r.unit} (${cell(r.note)})`)
  return [
    `Re-run on the proposed template: ${countLine(rerun)} A change stands only if no row that did not fail before fails in this re-run, on any line or on none. Rows whose verdict the re-run changed:`,
    "",
    ...(moved.length + gone.length === 0 ? ["None."] : [...moved, ...gone]),
    "",
    ...(spacing.length === 0 ? [] : ["The template's spacing against the board's, measured on the proposal (a finding with no limit; each part's own rows judge its effect):", "", ...spacing, ""]),
  ]
}

function decisionsRecorded(m: ReportMeta): string[] {
  if (m.decisions.length === 0) return []
  return [
    "### Your decisions this build follows",
    "",
    ...m.decisions.map((d) => `- **${d.id}**${d.refs.length === 0 ? " (no part is built or placed by it)" : ` (${d.refs.join(", ")})`}: *"${d.owner}"*. ${d.decides}`),
    "",
  ]
}

const VERDICTS: readonly FitResult["verdict"][] = ["pass", "fail", "not run", "no limit", "provisional", "owner decision"]

export function countLine(all: readonly FitResult[]): string {
  const results = all.filter((r) => counted(r))
  const modes = all.filter((r) => r.mode !== undefined).length
  const owned = all.filter((r) => r.mode === undefined && r.ownedBy !== undefined).length
  const count = (v: FitResult["verdict"]): number => results.filter((r) => r.verdict === v).length
  return `${results.length} rows: ${VERDICTS.map((v) => `${count(v)} ${v}`).join(", ")}${modes > 0 ? `, besides ${modes} mounting-mode rows judged under their control's mounting row (one way of mounting failing is no fault when another fits)` : ""}${owned > 0 ? `, and ${owned} wall rows on a part's own hole, shown but not counted because a counted row of the check that owns that contact already fails on it, so one contact is not counted twice` : ""} ("not run", "no limit", "provisional" and "owner decision" are not passes; provisional: an overlap within an allowance the owner has not confirmed; owner decision: a row no change to its hole settles, with each option's consequence in its limit source).`
}

function cell(s: string): string {
  return s.replace(/\|/g, "/").replace(/\n/g, " ")
}

function n3(v: number): string {
  return Number(v.toFixed(3)).toString()
}

/** The part references a row is about: an overlap's two bodies, else the subject's first word. */
function refsOf(r: FitResult): string[] {
  if (r.overlap !== undefined) return [r.overlap.a, r.overlap.b]
  const first = r.subject.split(" ")[0]
  return first === undefined ? [] : [first]
}

function omittedCell(r: FitResult, omitted: Record<string, string[]>): string {
  return refsOf(r).flatMap((ref) => {
    const o = omitted[ref]
    return o === undefined || o.length === 0 ? [] : [`${ref}: ${o.join("; ")}`]
  }).join(" / ")
}

function rowTable(rows: readonly FitResult[], omitted: Record<string, string[]>): string[] {
  return [
    "| hole | subject | measured | limit | verdict | limit source | note | omitted from the part's model |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows.map((r) => `| ${r.hole ?? ""} | ${cell(r.subject)} | ${r.measured_mm === null ? "" : `${r.measured_mm} ${r.unit}`} | ${r.limit_mm === null ? "" : n3(r.limit_mm)} | ${r.verdict}${r.ownedBy === undefined ? "" : " (not counted)"} | ${cell(r.limitSource)} | ${cell(r.note)} | ${cell(omittedCell(r, omitted))} |`),
  ]
}

function drillSection(m: ReportMeta, results: readonly FitResult[]): string[] {
  const decision = (d: DrillLine): string =>
    d.status === "changed" && d.newDia !== undefined
      ? `**changed** (${dia(d.hole.dia)} → ${dia(d.newDia)})`
      : d.status === "changed" && d.newAt !== undefined
        ? `**moved** (${d.hole.x}, ${d.hole.y} → ${d.newAt.x}, ${d.newAt.y})`
        : d.status === "kept" ? "kept" : "undecided"
  const counts = (["kept", "changed", "undecided"] as const).map((s) => `${m.drill.filter((d) => d.status === s).length} ${s}`).join(", ")
  return [
    "## Drill template",
    "",
    `The template is \`${m.template}\`, one hole per line (side, diameter, x, y from the centre of that side). ${counts}.`,
    "",
    "A line is **changed** only where a check with a cited limit fails on it and the fit, re-run on the proposed template, no longer fails that check; the new diameter is always the part's own stated hole, never a chosen number, and a moved hole (**moved**, a kind of change) is where the part's own axis lands when it is built as you decided (G353: the pots seated by their pins on their pads), never a chosen offset. A line is **kept** where every check bearing on it passes. Every other line is **undecided**, with what would settle it; the proposal keeps it at its original value. A changed diameter follows the part on the list; buying a part sized for the original hole instead settles the same row, and which to do is your choice.",
    "",
    m.proposedTemplate === null ? "Nothing is changed, so no proposed template was written." : `The proposed template, in Tayda's format, is \`${m.proposedTemplate}\`. It is a proposal: the undecided lines in it are the original values, not confirmed ones.`,
    "",
    ...rerunLines(results, m.rerun),
    ...decisionsRecorded(m),
    "| line | side | diameter | x | y | decision | what decides it | what would settle it, or is still open |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...m.drill.map((d) => {
      const passing = d.decidedBy.filter((s) => s.endsWith(": pass")).map((s) => s.slice(0, -": pass".length))
      const decides = d.status === "undecided" ? `${d.decidedBy.length - passing.length} of ${d.decidedBy.length} rows do not pass; passing: ${passing.join("; ") || "none"}` : d.decidedBy.join("; ")
      return `| ${d.hole.line} | ${d.hole.side} | ${dia(d.hole.dia)} | ${d.hole.x} | ${d.hole.y} | ${decision(d)} | ${cell(decides)} | ${cell(d.settle.join("; "))} |`
    }),
    "",
    "### What stands between this template and an order",
    "",
    "Each open item once, with the template lines it holds:",
    "",
    ...openItems(m.drill),
    "",
    "### Rows that bear on no template line",
    "",
    "Rows that name no hole and no part with a hole, and do not pass. They stand between the build and an order as much as any line does:",
    "",
    ...unplacedItems(results),
    "",
    "### Board findings: no change to the drill template affects these",
    "",
    "Rows between two bodies on the board, both seated on it. Each is placed on the board by its pads, so no hole's position or size changes what these measure, and none of them holds a template line undecided or blocks a change. They are still counted, and still fail where they fail: what would change them is the board, or the parts on it. (A pot's or toggle's collisions and clearances are rows of the ways of mounting it, under its mounting row above, since it may be mounted at another height.)",
    "",
    ...boardItems(results),
    "",
  ]
}

function unplacedItems(results: readonly FitResult[]): string[] {
  const open = placeRows(results).unplaced.filter((r) => r.verdict !== "pass")
  return open.length === 0 ? ["None."] : open.map((r) => `- ${cell(rowPhrase(r))}`)
}

function boardItems(results: readonly FitResult[]): string[] {
  const rows = placeRows(results).board
  return rows.length === 0 ? ["None."] : rows.map((r) => `- ${cell(rowPhrase(r))}: ${cell(r.boardFinding ?? "")}`)
}

/** Every distinct settle item across the lines, with the lines it holds, most lines first. */
function openItems(drill: readonly DrillLine[]): string[] {
  const by = new Map<string, number[]>()
  for (const d of drill) for (const s of d.settle) by.set(s, [...(by.get(s) ?? []), d.hole.line])
  if (by.size === 0) return ["Nothing: every line is kept or changed with nothing left open."]
  return [...by.entries()].sort((a, b) => b[1].length - a[1].length).map(([s, lines]) => `- ${cell(s)}: line${lines.length === 1 ? "" : "s"} ${lines.join(", ")}`)
}

/** Every missing item across the results: its short form, how many rows it stops, and why it is missing. */
function missingSection(results: readonly FitResult[]): string[] {
  const by = new Map<string, { full: string; rows: number }>()
  for (const r of results) {
    const seen = new Set<string>()
    for (const mi of new Set(r.missing)) {
      const k = shortMissing(mi)
      const had = by.get(k)
      const full = k.startsWith("tolerance ") ? missingReason(mi) : mi
      // the longer wording of one datum says more (for example why the jacks' float needs it)
      by.set(k, { full: had !== undefined && had.full.length >= full.length ? had.full : full, rows: (had?.rows ?? 0) + (seen.has(k) ? 0 : 1) })
      seen.add(k)
    }
  }
  return [...by.entries()].sort((a, b) => b[1].rows - a[1].rows).map(([k, v]) => `- **${k}** (stops ${v.rows} row${v.rows === 1 ? "" : "s"}): ${cell(v.full)}`)
}

/** Owner-decision rows grouped by option text, so an option shared by several parts is shown once with the parts it applies to. */
function decisionsSection(results: readonly FitResult[]): string[] {
  const rows = results.filter((r) => r.verdict === "owner decision" && r.options !== undefined)
  if (rows.length === 0) return []
  const by = new Map<string, string[]>()
  for (const r of rows) {
    for (const o of r.options ?? []) {
      const k = `${o.choice}: ${o.consequence}`
      by.set(k, [...(by.get(k) ?? []), r.subject.split(" ")[0] ?? r.subject])
    }
  }
  return [
    `**Your decision on ${rows.length} row${rows.length === 1 ? "" : "s"}** (${rows.map((r) => r.subject.split(":")[0]).join("; ")}). The question each asks: ${cell(rows[0]?.limitSource.split(" | ")[0]?.replace(/^OWNER DECISION: /, "") ?? "")}. The options, each with the parts it applies to:`,
    "",
    ...[...by.entries()].map(([k, refs]) => `- (${refs.join(", ")}) ${cell(k)}`),
    "",
  ]
}

function questionsSection(results: readonly FitResult[], m: ReportMeta): string[] {
  const proposed = m.rules.allowed_overlaps.filter((o) => o.status === "proposed")
  const confirmed = m.rules.allowed_overlaps.filter((o) => o.status !== "proposed")
  const present = new Set(results.flatMap((r) => (r.finding === undefined ? [] : [r.finding])))
  const findingQs = FINDINGS.filter((f) => present.has(f.id) && f.question !== undefined)
  return [
    "## Questions only you can answer",
    "",
    ...(m.rules.status === "confirmed"
      ? []
      : [
          `**Are the allowed overlaps right?** \`docs/soundsketch/enclosure/enclosure.json\` lists the places one body may legitimately enter another (a part's own mounting features). Until you confirm it, every overlap it allows is reported "provisional", not "pass". It lists ${m.rules.allowed_overlaps.length} entries, ${proposed.length} of them PROPOSED and awaiting you:`,
          "",
          ...confirmed.map((o) => `- ${o.ref} into ${o.other} (${o.feature}), up to ${n3(o.max_mm3)} mm3: ${cell(o.note)}`),
          ...proposed.map((o) => `- PROPOSED: ${o.ref} into ${o.other} (${o.feature}), up to ${n3(o.max_mm3)} mm3: ${cell(o.note)}`),
          "",
          "Options: confirm the list as it stands; confirm it without the PROPOSED entries (their overlaps then fail as collisions); or amend it.",
          "",
        ]),
    ...decisionsSection(results),
    ...findingQs.flatMap((f) => [`**${f.question ?? ""}** (finding ${f.id})`, "", ...(f.options ?? []).map((o) => `- ${o}`), ""]),
    ...m.enclosureOpen.map((s) => `**Is this reading of the enclosure drawing right?** ${cell(s)}. Options: confirm it; or say how the outer wall really runs, and the enclosure model is rebuilt to match.\n`),
    "**What is missing.** These are not in any public document read so far. Each one stops the checks that need it; a measurement of the part, or the maker's figure, settles it:",
    "",
    ...missingSection(results),
    "",
  ]
}

function findingsSection(results: readonly FitResult[], omitted: Record<string, string[]>): string[] {
  return FINDINGS.flatMap((f) => {
    const rows = results.filter((r) => r.finding === f.id)
    if (rows.length === 0) return []
    const verdicts = VERDICTS.map((v) => [v, rows.filter((r) => r.verdict === v).length] as const).filter(([, n]) => n > 0).map(([v, n]) => `${n} ${v}`).join(", ")
    return [`### ${f.title}`, "", f.meaning, "", `${rows.length} rows (${verdicts}), each still counted in the count line above:`, "", ...rowTable(rows, omitted), ""]
  })
}

const CHECK_NAMES: Readonly<Record<number, string>> = {
  1: "overlap",
  2: "hole alignment",
  3: "hole size",
  4: "bushing reach",
  5: "jack seating",
  6: "lead reach",
  7: "DC jack clearance",
  8: "lid clearance",
}

export function writeReport(results: readonly FitResult[], meta: ReportMeta): string {
  const loose = results.filter((r) => r.finding === undefined && r.mode === undefined)
  const checks = [...new Set(results.map((r) => r.check))].sort((a, b) => a - b)
  return [
    `# SoundSketch fit report: part set ${meta.partSet}`,
    "",
    `- Fork commit: \`${meta.forkCommit}\``,
    `- Part set: ${meta.partSet}`,
    `- Date: ${meta.date}`,
    `- Side-hole origin reading: ${meta.reading}`,
    `- The STEP files and the renders show ${meta.stepState}.`,
    `- In the original template's one-solid STEP for Onshape (each template's is listed with its files above), these bodies are boxed (each is its bounding box, not its shape): ${meta.boxed.length === 0 ? "none" : meta.boxed.join(", ")}.`,
    "",
    ...drillSection(meta, results),
    ...mountingSection(results, meta.rerun),
    "## Count",
    "",
    `Everything from here down is measured on the original template (\`${meta.template}\`), not on the proposal: a moved or changed line's rows below are at its old position or size. The re-run's own values for a changed line are in its row of the drill table above.`,
    "",
    countLine(results),
    "",
    ...questionsSection(results, meta),
    "## Findings",
    "",
    "One cause behind several rows. Each finding's rows are listed under it and not repeated in the check tables below.",
    "",
    ...findingsSection(results, meta.omitted),
    ...checks.flatMap((n) => {
      const rows = loose.filter((r) => r.check === n)
      const under = results.filter((r) => r.check === n && r.finding !== undefined && r.mode === undefined).length
      return [`## Check ${n}: ${CHECK_NAMES[n] ?? ""}`, "", ...(under > 0 ? [`${under} more check-${n} rows are listed under their findings above.`, ""] : []), ...(rows.length > 0 ? rowTable(rows, meta.omitted) : ["Every row of this check is under a finding."]), ""]
    }),
    ...assumptionsSection({ notModelled: meta.notModelled }),
    "## Unmodelled parts",
    "",
    ...(meta.unmodelled.length === 0 ? ["None."] : meta.unmodelled.map((u) => `- ${u}`)),
    "",
    "## Layer overrides",
    "",
    "Parts whose model is mounted on the other side of the board from their footprint, to pass through the face:",
    "",
    ...(meta.layerOverrides.length === 0 ? ["None."] : meta.layerOverrides.map((u) => `- ${u}`)),
    "",
  ].join("\n")
}
