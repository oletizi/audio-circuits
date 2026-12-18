/**
 * THE ROOM IN FRONT OF A STACKED BOARD'S FACES (h7 Seed stack plan 4 Task 6; the approved
 * drafted/h7-seed-stack/layout-criteria/placement-rules.json `heights`, G364). The bench profile judges no face room,
 * because a bench board has nothing in front of either face (G333). A board in a stack does: the next board's lead tips
 * stand in front of its fitted face, and its own leads reach toward the board behind. The bench frame's `faceLimits`
 * (`./layout-data.ts`) carries the two figures, and this file holds none:
 *
 * - `above`: a part on the fitted face whose courtyard's extent meets a rectangle another board can stand over is held
 *   to `limit` above the face. The test is the approved rule's own (`heights.where_it_binds.rule`): the courtyard's
 *   least x below the rectangle's xMax and its least y below its yMax (with the rectangle's other two bounds, which the
 *   stack's rectangles put at the board's west and top edges, where every courtyard on the board lies past them). A part
 *   meeting no rectangle is not held to the limit, and its finding says so, so the reader sees the rule applied, not
 *   skipped. With no rectangle at all, nothing stands over the face anywhere (the rearmost board).
 * - `leads`: every through-hole part's leads reach at most `limit` past the other face, the footprints in `except`
 *   excepted (the stack-through contacts, which leave that face by design); `notJudged` names them. THIS RE-READS THE
 *   FOOTPRINT RECORDS AND CANNOT FAIL FOR A PLACEMENT: a lead's reach is its record's `below`, which the height modules
 *   build already trimmed (the bench's `trimmed`, the stack's `TRIMMED`), and placement does not change it. It is a guard
 *   on the data the run binds, not run-time enforcement of the trim.
 * - THE BOARD'S OUTLINE: a part whose courtyard is not within `outline` (a part still parked off the board, or one
 *   straddling an edge) has no room in front of it that this rule describes, so it is `unchecked` - which the height
 *   check's verdict refuses, as it does every other unchecked part - and is never reported as a fit.
 *
 * NOMINAL, NOT NET OF THE FRAME'S TOLERANCE: the approved limit already carries its clearance (circuits/h7-seed-stack/
 * layout/frame.ts heightLimit: the standoff less the lead trim less a 1.0 clearance), and the approved rule and its
 * census compare a part's height with it directly ("no part stands more than 13.6 above F"). Taking the tolerance off
 * again would be a second clearance nobody approved.
 */
import type { HeightFinding, Checked } from "./height-pairs.ts"
import { fmt } from "./height-pairs.ts"
import type { FaceLimits, NamedRect } from "./layout-data.ts"
import { onBoundary, strictlyInside } from "./plan-geometry.ts"

const onBoard = (c: Checked, outline: FaceLimits["outline"]): boolean =>
  c.plan.flat().every((p) => strictlyInside(p, outline) || onBoundary(p, outline))

function extent(c: Checked): { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number } {
  const pts = c.plan.flat()
  return { xMin: Math.min(...pts.map((p) => p.x)), xMax: Math.max(...pts.map((p) => p.x)), yMin: Math.min(...pts.map((p) => p.y)), yMax: Math.max(...pts.map((p) => p.y)) }
}

/** The rectangles the courtyard's extent meets: least x and y below the far bounds, greatest x and y past the near ones. */
function over(c: Checked, where: readonly NamedRect[]): readonly NamedRect[] {
  const e = extent(c)
  return where.filter((r) => e.xMin < r.xMax && e.yMin < r.yMax && e.xMax > r.xMin && e.yMax > r.yMin)
}

function aboveFinding(c: Checked, limits: FaceLimits, face: "top"): HeightFinding {
  const { limit, where, source } = limits.above
  const tall = `${fmt(c.height.above)} above the ${face} face (${c.height.source})`
  if (where.length === 0) {
    return { ref: c.body.ref, region: `${face} face, nothing standing over it`, status: "fits", detail: `${tall}; no board stands over this board's ${face} face (${source}), so the ${fmt(limit)} limit does not bind` }
  }
  const boards = over(c, where)
  if (boards.length === 0) {
    const e = extent(c)
    return { ref: c.body.ref, region: `${face} face, where no other board stands over it`, status: "fits", detail: `${tall}; its courtyard (least x ${fmt(e.xMin)}, least y ${fmt(e.yMin)}) meets none of ${where.map((r) => r.name).join(", ")}, so the ${fmt(limit)} limit does not bind (${source})` }
  }
  const names = boards.map((r) => r.name).join(", ")
  const fits = c.height.above <= limit
  return {
    ref: c.body.ref, region: `${face} face, under ${names}`, status: fits ? "fits" : "exceeds",
    detail: `${tall}; ${names} can stand over it, so it is held to ${fmt(limit)} (${source}): ${fits ? `${fmt(limit - c.height.above)} under it` : `${fmt(c.height.above - limit)} OVER it`}`,
  }
}

/** Every face-limit finding on the parts already judged in their frames (`./height-check.ts`). */
export function faceLimitFindings(checked: readonly Checked[], limits: FaceLimits, face: "top"): readonly HeightFinding[] {
  const out: HeightFinding[] = []
  for (const c of checked) {
    if (c.frame.board !== "main") continue
    if (!onBoard(c, limits.outline)) {
      const e = extent(c)
      out.push({
        ref: c.body.ref, region: "off the board's outline", status: "unchecked",
        detail: `its courtyard (x ${fmt(e.xMin)} to ${fmt(e.xMax)}, y ${fmt(e.yMin)} to ${fmt(e.yMax)}) lies outside the board's outline, so neither face's room can be judged for it (a part still parked, or one across an edge)`,
      })
      continue
    }
    if (c.body.side === face) out.push(aboveFinding(c, limits, face))
    if (limits.leads.except.includes(c.body.fpid) || !c.body.pads.some((p) => p.through)) continue
    const fits = c.height.below <= limits.leads.limit
    out.push({
      ref: c.body.ref, region: "lead tails past the other face", status: fits ? "fits" : "exceeds",
      detail: `its footprint record gives ${fmt(c.height.below)} past the other face (${c.height.source}), against ${fmt(limits.leads.limit)} (${limits.leads.source})${fits ? "" : `: ${fmt(c.height.below - limits.leads.limit)} OVER it`}; this re-reads the record and cannot fail for a placement`,
    })
  }
  return out
}

/** What the face limits leave unjudged by the rule's own exception, for the height check's detail. */
export function faceLimitsNotJudged(limits: FaceLimits): readonly string[] {
  return limits.leads.except.length === 0 ? [] : [`the lead tails of ${limits.leads.except.join(", ")} past the other face (excepted by the rule: ${limits.leads.source})`]
}
