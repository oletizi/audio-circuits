/**
 * The fit report's sections on how each pot and toggle is held at its height (owner,
 * docs/known-gaps.md G355; fit-modes.ts), and on what the model assumes or leaves out.
 * Every way checked, at every height, with its rows and their margins. Nothing here picks a way
 * for the owner.
 */
import type { FitResult } from "./fit.ts"
import { margin } from "./drill.ts"
import { controlOptions } from "./fit-modes.ts"

function cell(s: string): string {
  return s.replace(/\|/g, "/").replace(/\n/g, " ")
}

function n3(v: number): string {
  return Number(v.toFixed(3)).toString()
}

function rowLine(r: FitResult): string {
  return `| ${cell(r.subject)} | ${r.measured_mm === null ? "" : `${r.measured_mm} ${r.unit}`} | ${r.limit_mm === null ? "" : n3(r.limit_mm)} | ${r.verdict} | ${cell(margin(r))} | ${cell(r.limitSource)} |`
}

/** Each control's ways of mounting on the proposed template, verdict by verdict, with what does not pass. */
function rerunLines(rerun: readonly FitResult[] | null): string[] {
  if (rerun === null) return []
  return [
    "### On the proposed template (the re-run, every proposed change applied)",
    "",
    ...rerun.filter((r) => r.mounting !== undefined).map((m) => {
      const ref = m.mounting?.ref ?? ""
      const opts = controlOptions(rerun, ref).map((o) => {
        const bad = o.rows.filter((x) => x.verdict !== "pass")
        return `${o.mode} at lift ${o.lift}: ${o.verdict.toUpperCase()}${bad.length > 0 ? ` (${bad.map((x) => `${cell(x.subject)}: ${cell(margin(x))}`).join("; ")})` : ""}`
      })
      return `- **${ref}: ${m.verdict.toUpperCase()}**. ${opts.join(". ")}`
    }),
    "",
  ]
}

export function mountingSection(results: readonly FitResult[], rerun: readonly FitResult[] | null): string[] {
  const mounts = results.filter((r) => r.mounting !== undefined)
  if (mounts.length === 0) return []
  return [
    "## The pots and toggles: how each is held at its height",
    "",
    "The jacks in their side holes set the board's height off the face, and every part is seated on the board; nothing is lifted to meet the face (G355). Each pot and toggle can be held two ways, and each way is checked on its own at the heights its pins allow: **two nuts** (a nut below the face and a washer and nut on top) and **body on the face** (lifted up its pins until its mounting face bears on the face's inner surface, one washer and nut on top). A control fits when one way passes every row at one height; it FAILS when every way fails at every height checked; otherwise it is not run. No lower washer is counted under the lower nut, since no source we hold says one is used; **whether these parts ship with one nut or two is not stated by any source we hold.**",
    "",
    "### On the original template",
    "",
    ...mounts.flatMap((m) => {
      const ref = m.mounting?.ref ?? ""
      const opts = controlOptions(results, ref)
      return [
        `#### ${ref}: ${m.verdict.toUpperCase()}`,
        "",
        cell(m.mounting?.ranges ?? ""),
        "",
        ...opts.flatMap((o) => [
          `**${o.mode}, lift ${o.lift}: ${o.verdict.toUpperCase()}**`,
          "",
          "| row | measured | limit | verdict | margin | limit source |",
          "| --- | --- | --- | --- | --- | --- |",
          ...o.rows.map(rowLine),
          "",
        ]),
      ]
    }),
    ...rerunLines(rerun),
  ]
}

export interface AssumptionMeta {
  /** cad/enclosures/tayda-125B.json not_modelled. */
  readonly notModelled: readonly string[]
}

export function assumptionsSection(m: AssumptionMeta): string[] {
  return [
    "## What the model assumes, and leaves out",
    "",
    "Assumptions the checks rest on, each with its source:",
    "",
    "- **Alpha's recommended panel hole is not a fit limit.** Alpha's \"PCB MOUNTING HOLE DETAIL\" (Ø7.5 +0.2/-0) is reported as a no-limit row, not a fail. This is ruling R22, an agent's ruling on an acceptance criterion: you have not endorsed it. Classifying it is your call.",
    "- **Side holes are drilled normal to the drafted wall.** No Tayda statement on the drill direction in a drafted wall is cited (cad/enclosures/tayda-125B.json cite.outer_draft); the 2 degree tilt this gives is in check 5 and its lateral effect in check 2.",
    "- **The Daisy Seed's pins in their sockets are allowed exactly their own inserted volume** (enclosure.json, daisy-seed x J6/J7 49.152 mm3). The Seed is posed from the socket centres, so that overlap always equals its bound: it cannot show a pin row out of line with its socket. The sockets' spacing, measured, is 15.25 against the Seed3's 15.24 (datasheet p.9).",
    "- **Each control's lower nut has no washer under it**, and **nothing says whether a second nut ships with the part**.",
    "- **The jacks' radial float in their side holes is not known**, so every row whose value moves with the board's height names it missing and cannot pass.",
    "- **A part's size tolerance in the wall and jack clearances is ISO 2768-m on its largest bounding-box extent**, its source stating none, weighted by a direction cosine: in a wall row the larger of the two (which axis that extent lies along is not resolved), in a jack clearance the cosine across the face (along the face axis the pin length and seat height are those bodies' sizes, already counted). The nominal and the weight are an agent's choice, not a sourced figure.",
    "- **A pot's underside below its mounting face is not stated by Alpha**, so where a jack's pins meet it (the lift that clears them, and the jack clearances) ISO 2768-m on the 10.7 seat height stands in for that depth's tolerance. An agent's choice.",
    "- **In a clearance each tolerance acts by its direction cosine along the nearest-point vector**: a shift along the face axis moves a distance at an angle to it by that fraction only, so a drafted wall's 2 degree tilt brings in a few percent of the board-height stack, not all of it.",
    "- **The board's play across the face** (how far it can still move toward a wall about the face-part fit) is worked out from the nominal hole and bushing diameters; the drilled diameter's tolerance, which it depends on, is missing, so those rows cannot pass on it. Where the fit leaves a face control colliding with its hole (on the original template, the pots; on the proposal, the toggles), no board position is one the parts allow, so the play is not defined and is named missing.",
    "- **A wall row whose nearest point is a part's own hole's wall is counted unless a counted row of the checks that own that contact (a check-1 collision with the enclosure, or the part's check-2 row on that hole) already fails on it**; where one does, it is shown, marked \"not counted\", and not placed on a line.",
    "",
    "Left out of the enclosure model (cad/enclosures/tayda-125B.json not_modelled):",
    "",
    ...m.notModelled.map((s) => `- ${cell(s)}`),
    "",
    "The body's screw bosses are therefore NOT CHECKED against anything: the rows \"bodies near the lid screw boss\" list the bodies nearest each screw axis.",
    "",
  ]
}
