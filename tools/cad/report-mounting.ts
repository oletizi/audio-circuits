/**
 * The fit report's sections on how each pot and toggle is held at its height (owner,
 * docs/known-gaps.md G355; fit-modes.ts), and on what the model assumes or leaves out.
 *
 * The owner's preferred build comes first: *"if there is room to fit a lower nut to the pots with
 * the pots' end pins fitted all the way into the board, that's the easiest way manufacture the
 * board"*: every control seated, two nuts. Then every way checked, at every height, with its rows
 * and their margins. Nothing here picks a way for him.
 */
import type { FitResult } from "./fit.ts"
import { controlOptions } from "./fit-modes.ts"

function cell(s: string): string {
  return s.replace(/\|/g, "/").replace(/\n/g, " ")
}

function n3(v: number): string {
  return Number(v.toFixed(3)).toString()
}

/** A row's margin over its limit (positive clears it), or why there is none. */
export function margin(r: FitResult): string {
  if (r.overlap !== undefined) return r.verdict === "fail" ? `collision, ${n3(r.overlap.volume_mm3)} mm3` : r.verdict
  if (r.measured_mm === null || r.limit_mm === null) return r.verdict === "not run" ? `not run (missing ${r.missing.join("; ")})` : r.verdict
  const m = r.limit?.kind === "at most" ? r.limit_mm - r.measured_mm : r.measured_mm - r.limit_mm
  return `${n3(r.measured_mm)} against ${n3(r.limit_mm)}: margin ${n3(m)}`
}

function rowLine(r: FitResult): string {
  return `| ${cell(r.subject)} | ${r.measured_mm === null ? "" : `${r.measured_mm} ${r.unit}`} | ${r.limit_mm === null ? "" : n3(r.limit_mm)} | ${r.verdict} | ${cell(margin(r))} | ${cell(r.limitSource)} |`
}

export function mountingSection(results: readonly FitResult[]): string[] {
  const mounts = results.filter((r) => r.mounting !== undefined)
  if (mounts.length === 0) return []
  const preferred = mounts.map((m) => {
    const ref = m.mounting?.ref ?? ""
    const o = controlOptions(results, ref).find((x) => x.mode === "two nuts" && x.lift === 0)
    const bad = o === undefined ? [] : o.rows.filter((x) => x.verdict !== "pass")
    return `- **${ref}**: ${o === undefined ? "not checked" : o.verdict.toUpperCase()}${bad.length > 0 ? `: ${bad.map((x) => `${cell(x.subject)} (${cell(margin(x))})`).join("; ")}` : ""}`
  })
  return [
    "## The pots and toggles: how each is held at its height",
    "",
    "The jacks in their side holes set the board's height off the face, and every part is seated on the board; nothing is lifted to meet the face (G355). Each pot and toggle can be held two ways, and each way is checked on its own at the heights its pins allow: **two nuts** (seated, a nut below the face and a washer and nut on top: your preferred build) and **body on the face** (lifted up its pins until its mounting face bears on the face's inner surface, one washer and nut on top). A control fits when one way passes every row at one height; it FAILS when every way fails at every height checked; otherwise it is not run. No lower washer is counted under the lower nut, since no source we hold says one is used; **whether these parts ship with one nut or two is not stated by any source we hold.**",
    "",
    "### Your preferred build: seated, two nuts",
    "",
    ...preferred,
    "",
    "The board height at which this build would fit every control is the finding \"The board height at which your preferred build ... fits\" below.",
    "",
    ...mounts.flatMap((m) => {
      const ref = m.mounting?.ref ?? ""
      const opts = controlOptions(results, ref)
      return [
        `### ${ref}: ${m.verdict.toUpperCase()}`,
        "",
        cell(m.mounting?.ranges ?? ""),
        "",
        ...opts.flatMap((o) => [
          `**${o.mode}${o.mode === "two nuts" ? " (your preferred build)" : ""}, lift ${o.lift}: ${o.verdict.toUpperCase()}**`,
          "",
          "| row | measured | limit | verdict | margin | limit source |",
          "| --- | --- | --- | --- | --- | --- |",
          ...o.rows.map(rowLine),
          "",
        ]),
      ]
    }),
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
    "",
    "Left out of the enclosure model (cad/enclosures/tayda-125B.json not_modelled):",
    "",
    ...m.notModelled.map((s) => `- ${cell(s)}`),
    "",
    "The body's screw bosses are therefore NOT CHECKED against anything: the rows \"bodies near the lid screw boss\" list the bodies nearest each screw axis.",
    "",
  ]
}
