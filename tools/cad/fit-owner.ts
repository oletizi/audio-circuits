/**
 * Check 1 rows that a collision verdict would misreport, rewritten to say what they are.
 *
 * - A pot's anti-rotation tab against the face's inner surface (Alpha p.3 draws the tab proud of
 *   the mounting face and gives its panel hole). The pot's own hole is fine; whether to drill a
 *   tab hole, remove the tab, or let the tab hold the pot off the face is the OWNER's choice, so
 *   the row is an "owner decision" (fit.ts) with each option's consequence, computed from the
 *   datums. Only an overlap whose volume is the tab's own section times its protrusion is taken
 *   for the tab; anything more stays a collision.
 * - A face part's bushing grazing its hole's wall: the row points at the check-2 spacing finding
 *   that explains it, since no board offset centres every part of that kind.
 */
import { dia } from "./drill.ts"
import type { FitMeasurement, OwnerDecision } from "./fit.ts"
import { datumCite, datumOf, ENCLOSURE_BODY, faceParts, hole, r3, threadReach, type Ctx, type FacePart } from "./fit-checks.ts"
import { riseOf } from "./fit-reach.ts"
import type { Transform } from "./geometry.ts"
import { applyPose, innerHalfWidth, modelOriginOnBoard, placementFor } from "./place.ts"
import { stack } from "./tolerance.ts"

type TabName = "tab_radius" | "tab_width" | "tab_height" | "tab_hole_dia" | "tab_protrusion"
const TAB: readonly TabName[] = ["tab_radius", "tab_width", "tab_height", "tab_hole_dia", "tab_protrusion"]

function tabDatums(model: string): Record<TabName, number> | null {
  const d = TAB.map((n) => datumOf(model, n))
  if (d.every((x) => typeof x !== "number")) return null
  const [radius, width, height, holeDia, proud] = d
  if (typeof radius !== "number" || typeof width !== "number" || typeof height !== "number" || typeof holeDia !== "number" || typeof proud !== "number") {
    const absent = d.find((x): x is { missing: string } => typeof x !== "number")
    throw new Error(`${model} records an anti-rotation tab but not all of it: ${absent?.missing ?? "a tab datum"}`)
  }
  return { tab_radius: radius, tab_width: width, tab_height: height, tab_hole_dia: holeDia, tab_protrusion: proud }
}

/** The tab's centre in the face's template frame (face A: the enclosure's X and Y), from the model's -X at tab_radius. */
function tabOnFace(c: Ctx, p: FacePart, radius: number): { x: number; y: number; dx: number; dy: number } {
  const pl = placementFor(p.model, p.fp.footprint, p.ref)
  if (pl.transform.rotate.some((r) => r !== 0)) throw new Error(`${p.ref}: the tab position assumes an unrotated model transform; ${p.model}'s placement rotates it`)
  const at = (dxModel: number): [number, number] => {
    const t: Transform = { ...pl.transform, offset: [pl.transform.offset[0] + dxModel, pl.transform.offset[1], pl.transform.offset[2]] }
    const v = applyPose(c.a.pose, [...modelOriginOnBoard(p.fp, t), 0])
    return [v[0], v[1]]
  }
  const axis = at(0)
  const tab = at(-radius)
  const dx = tab[0] - axis[0]
  const dy = tab[1] - axis[1]
  if (Math.abs(Math.hypot(dx, dy) - radius) > 1e-6) throw new Error(`${p.ref}: the tab came out ${Math.hypot(dx, dy)} from the axis, not ${radius}: the placement frame is not what tools/cad/fit-owner.ts assumes`)
  // template frame: the offset projected on face A's axes (placeHole's mapping), from the hole's own centre
  const face = c.spec.sides["A"]
  const h = hole(c, p.line)
  const tx = dx * face.xAxis[0] + dy * face.xAxis[1]
  const ty = dx * face.yAxis[0] + dy * face.yAxis[1]
  return { x: h.x + tx, y: h.y + ty, dx: tx, dy: ty }
}

function tabDecision(c: Ctx, p: FacePart, tab: Record<TabName, number>): OwnerDecision {
  const at = tabOnFace(c, p, tab.tab_radius)
  const reach = threadReach(c, p.model)
  const rise = riseOf(c, p.model)
  if ("missing" in reach) throw new Error(reach.missing)
  if (rise === null) throw new Error(`${p.ref}: no seated height, so the tab's consequence on the pot's rise cannot be stated`)
  const s = stack(reach.limit.stack)
  const need = r3((reach.limit.value_mm ?? NaN) + s.mm)
  const lowered = r3(reach.measured - tab.tab_protrusion)
  const still = s.missing.length > 0 ? `not judged (${s.missing.join(", ")} missing)` : lowered > need ? "which still passes" : "which FAILS"
  const keep = `thread beyond the face drops from ${reach.measured} to ${lowered} against the ${need} needed (check 4: nut and washer ${reach.limit.value_mm} plus their stack ${r3(s.mm)}), ${still}`
  const line = `A\t${tab.tab_hole_dia.toFixed(1)}\t${r3(at.x)}\t${r3(at.y)}`
  // the cavity at the face's inner surface, draft included (place.ts innerHalfWidth, and its like along the length)
  const taper = (c.faceInnerZ - c.spec.lid_mm) * Math.tan((c.spec.draft_deg * Math.PI) / 180)
  const halfX = innerHalfWidth(c.spec, c.faceInnerZ)
  const halfY = c.spec.outer[1] / 2 - c.spec.wall_mm - taper
  const r = tab.tab_hole_dia / 2
  const margin = r3(Math.min(halfX - (Math.abs(at.x) + r), halfY - (Math.abs(at.y) + r)))
  const wall = margin > 0
    ? `its edge is ${margin} inside the side wall's inner face at the face (A-5165 cavity with its draft; inner corner radii not modelled)`
    : `its edge runs ${r3(-margin)} past the side wall's inner face at the face (A-5165 cavity with its draft), so the hole would cut into the wall's root: this option needs the pot turned, or a hole that is not Alpha's`
  return {
    question: `${p.ref}'s anti-rotation tab meets the face's inner surface beside hole ${p.line}; the ${dia(hole(c, p.line).dia)} pot hole itself is not at fault`,
    options: [
      {
        choice: `drill Alpha's tab hole, Ø3 (${tab.tab_hole_dia} +0.2/-0 by the datasheet), ${tab.tab_radius} from hole ${p.line}'s centre at (${r3(at.dx)}, ${r3(at.dy)}): template line "${line}"`,
        consequence: `${wall}; the pot seats on the face as modelled; thread beyond the face stays ${reach.measured} against the ${need} needed (check 4); the tab keys the pot against turning; the new hole's own fit (a ${tab.tab_width} x ${tab.tab_height} tab in it, under Tayda's face drilling tolerance) is not checked here`,
      },
      {
        choice: "remove the tab (break or file it off the pot's frame)",
        consequence: `the pot seats on the face as modelled; thread as in option 1 (${reach.measured} against ${need}); only the nut's clamp keeps the pot body from turning with the knob`,
      },
      {
        choice: "keep the tab and drill no tab hole",
        consequence: `the tab bears on the face's inner surface and the pot sits ${tab.tab_protrusion} lower (the protrusion is MODELLED, not stated by Alpha); ${keep}; the pot's rise off the board (check 6) drops from ${r3(rise)} to ${r3(rise - tab.tab_protrusion)}, so its pins pass further through the board; the pot may tilt on the one-sided tab, which is not modelled`,
      },
    ],
  }
}

/** Check 1, rewritten where a collision verdict would misreport the row (see the module comment). */
export function refineCheck1(c: Ctx, rows: readonly FitMeasurement[], check2: readonly FitMeasurement[]): FitMeasurement[] {
  const parts = new Map(faceParts(c).map((p) => [p.ref, p]))
  const spacing = check2.filter((r) => r.subject.startsWith("template spacing"))
  return rows.map((r) => {
    const o = r.overlap
    if (o === undefined) return r
    const ref = o.a === ENCLOSURE_BODY ? o.b : o.b === ENCLOSURE_BODY ? o.a : undefined
    const p = ref === undefined ? undefined : parts.get(ref)
    if (p === undefined) return r
    const tab = tabDatums(p.model)
    const tabVolume = tab === null ? null : tab.tab_width * tab.tab_height * tab.tab_protrusion
    if (tab !== null && tabVolume !== null && Math.abs(o.volume_mm3 - tabVolume) <= tabVolume * 1e-6) {
      const cites = `tab angle and size stated by the datasheet: ${datumCite(p.model, "tab_radius")}; tab hole: ${datumCite(p.model, "tab_hole_dia")}; tab protrusion: ${datumCite(p.model, "tab_protrusion")}`
      return {
        ...r,
        subject: `${r.subject}: the pot's anti-rotation tab against the face's inner surface`,
        note: `${r.note}; the shared volume is the tab's ${tab.tab_width} x ${tab.tab_height} section times its ${tab.tab_protrusion} protrusion (${r3(tabVolume)} mm3), and nothing else of the pot; ${cites}`,
        ownerDecision: tabDecision(c, p, tab),
      }
    }
    const mine = spacing.filter((s) => new RegExp(`\\b${p.ref}\\b`).test(s.subject))
    if (mine.length === 0) return r
    const sameKind = mine.filter((s) => s.subject.includes("the same part"))
    const cite = (sameKind.length > 0 ? sameKind : mine).map((s) => `"${s.subject}" ${s.measured_mm} mm`)
    return { ...r, note: `${r.note}; ${p.ref}'s bushing meets its hole's wall because no board offset centres every part of its kind: see the check-2 template spacing finding ${cite.join("; ")}, and ${p.ref}'s check-2 row for its offset against its play` }
  })
}
