/**
 * Findings: one cause behind several rows. The report shows a finding once, with every row it
 * accounts for listed under it (and still counted), so the owner is not shown one fact as many
 * separate failures. A row is attached to a finding only by what the row itself carries (its
 * check, its subject's form, its overlap pair, its limit), never by its verdict, so a finding
 * that stops failing still groups its rows.
 */
import type { FitMeasurement } from "./fit.ts"
import { stack } from "./tolerance.ts"

export interface Finding {
  readonly id: string
  readonly title: string
  /** What it means for the drill template, in plain words. */
  readonly meaning: string
  /** A question only the owner can answer, when the finding raises one, with its options. */
  readonly question?: string
  readonly options?: readonly string[]
}

export const FINDINGS: readonly Finding[] = [
  {
    id: "play-under-stack",
    title: "Tayda's face drilling tolerance (±0.5) is at least as large as the play a face part has in its hole",
    meaning:
      "Tayda states its face holes may land 0.5 mm from where they are asked for; with PCBWay's ±0.075 on the board's holes that is a 0.575 stack. An 8.0 hole on a 7 mm pot bushing has 0.5 of radial play, and a 6.55 hole on a 1/4-40 toggle bushing has 0.111, so these rows fail on the stack alone, wherever the hole is put. That is a statement about worst-case drilling, not evidence that a hole is in the wrong place: no position fixes it, and only a larger hole (no part's datasheet asks for one) or a measured drilling accuracy would change the verdict.",
  },
  {
    id: "spacing",
    title: "The template's row-to-row spacing disagrees with the board's",
    meaning:
      "Face holes in one row are set apart differently from the parts on the board, so no single board position centres every part. For the toggles (the smallest play of all) this is what makes their bushings touch the hole walls (the `SWn x enclosure-body` overlaps). Moving the toggle holes would be a position change, and no check with a cited limit says by how much, so the lines are left undecided.",
  },
  {
    id: "jack-premise",
    title: "The jacks' bodies stand about 4 mm off both side walls, so their rear-mount ferrules clamp nothing",
    meaning:
      "The NMJ6HCD2 mounts from the rear: its ferrule screws into the nose from outside and clamps the wall between its head and the jack body's front. Measured where the board puts the jacks (the top controls fixed to the face first and locating the board, owner, docs/known-gaps.md G352), the cavity is about 4 mm wider than the board's jack-to-jack span on each side, so no jack body bears on its wall: the ferrule cannot be tightened against anything, and the jack is held by its solder joints alone. Each body-front row FAILS (\"at most 0\"). No change to a jack hole's size or position takes the gap up; it is the board's jack spacing against the cavity, or a spacer, or another jack: how to fix it is yours to decide.",
  },
  {
    id: "board-height-window",
    title: "The board height at which your preferred build (pots and toggles seated, two nuts) fits",
    meaning:
      "The jacks in their side holes set the board's height off the face (G355). Seated, each control needs its mounting face far enough below the face for the lower nut, and near enough for the thread to take the top washer and nut; the row below gives, for each control, the range of board heights (as a move of the board away from the face) that does both at nominal, where those ranges meet, and what moving the side-hole centres by that much means in the template. It is a finding, not a proposal: the drill template changes only by the re-run rules. A window narrower than the height tolerance stack cannot be relied on whatever the holes say; and a collision between two parts on the board at the seated height is the same at every board height.",
  },
]

function findingOf(r: FitMeasurement, spacingRefs: ReadonlySet<string>): string | undefined {
  if (r.finding !== undefined) return r.finding
  if (r.overlap !== undefined) {
    const { a, b } = r.overlap
    if ((b === "enclosure-body" && spacingRefs.has(a)) || (a === "enclosure-body" && spacingRefs.has(b))) {
      if (r.ownerDecision === undefined) return "spacing"
    }
  }
  if (r.check === 2 && r.subject.startsWith("template spacing")) return "spacing"
  if (r.check === 5 && r.subject.includes("where the jack sits")) return "jack-premise"
  if (r.check === 2 && r.limit !== undefined && r.limit !== null && r.limit.kind === "at most" && r.limit.value_mm !== null) {
    const position = r.limit.stack.filter((n) => n === "tayda-drill-position-face" || n === "pcbway-hole-position")
    if (position.includes("tayda-drill-position-face") && r.limit.value_mm < stack(position).mm) return "play-under-stack"
  }
  return undefined
}

/** The parts named in the template spacing rows that compare one part with itself across two rows (the toggles). */
function sameKindSpacingRefs(rows: readonly FitMeasurement[]): Set<string> {
  const refs = new Set<string>()
  for (const r of rows) {
    if (r.check !== 2 || !r.subject.startsWith("template spacing") || !r.subject.includes("the same part")) continue
    for (const m of r.subject.matchAll(/\b([A-Z]+\d+)\b/g)) if (m[1] !== undefined) refs.add(m[1])
  }
  return refs
}

/** Every row with the finding it is a consequence of, where it has one. */
export function attachFindings(rows: readonly FitMeasurement[]): FitMeasurement[] {
  const spacing = sameKindSpacingRefs(rows)
  return rows.map((r) => {
    // a mounting-mode row is shown under its control's mounting row, not under a finding
    if (r.mode !== undefined) return r
    const id = findingOf(r, spacing)
    if (id !== undefined && !FINDINGS.some((f) => f.id === id)) throw new Error(`row "${r.subject}" names finding "${id}", which tools/cad/fit-findings.ts does not define`)
    return id === undefined ? r : { ...r, finding: id }
  })
}
