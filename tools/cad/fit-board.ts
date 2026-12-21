/**
 * Rows on the board as a whole against the enclosure, and on what the model does not hold
 * (owner, docs/known-gaps.md G355: *"I don't want sneaky workarounds to make it fit--I want to find
 * out when there's a problem so we can fix it."*):
 *
 * - `wallRows`: every board-borne body, and the board itself, against the enclosure body at its
 *   nearest point. Across the face the board is located by the face controls in their holes, and
 *   can still move toward the wall until the first of them meets its hole's wall (`boardPlay`; not
 *   defined, and so missing, where the fit leaves a control colliding with its hole), so
 *   the clearance must exceed that play with the tolerances stacked: Tayda's face drilling and
 *   drilled diameter (missing, and the play depends on it), PCBWay's hole position for a part (its
 *   outline for the board), the casting, and a part's own size, ISO 2768-m on its largest extent
 *   where its source states none (an agent's choice of nominal). Toward the face or the lid, what
 *   sets the board's height (fit-height.ts). Each family acts by its direction cosine along the
 *   nearest-point vector, so a drafted wall's slight tilt brings in only that fraction of the height
 *   stack.
 *   Where the nearest point is the part against its OWN hole's wall (a bushing in its face hole, a
 *   jack's nose in its side hole), checks 1, 2, 3 and 5 own that fit: the row carries the hole's own
 *   stack, and is shown but not counted (`ownedBy`), so one contact is not counted twice.
 * - `ledLeadRows`: an LED's leads and pads under a jack's body. The leads are modelled uncut and are
 *   trimmed after soldering to a length nobody states, so the row measures the room between the
 *   board and the jack's body over them and holds it to the leads' protrusion, which is missing.
 * - `bossRows`: the body's four lid-screw bosses are not modelled and their size is not stated, so
 *   nothing is checked against them; each row lists the bodies nearest that screw axis, NOT CHECKED.
 * - `panelRows`: a panel part with no solid (footswitch, bezel, DC jack) is checked against nothing;
 *   each gets a not-run row naming what is missing.
 */
import { counted, type FitMeasurement, type FitResult } from "./fit.ts"
import type { Geometry, Segment } from "./fit-geometry.ts"
import { axisXY, bushing, ENCLOSURE_BODY, faceParts, hole, LEADS_TRIMMED, panelAt, r3, type Ctx } from "./fit-checks.ts"
import { placeHole } from "./enclosure.ts"
import { heightStack } from "./fit-height.ts"
import { PANEL_PARTS } from "./panel-parts.ts"
import { applyPose } from "./place.ts"

const LID = "enclosure-lid"

/** The bodies carried by the board: the board itself, its parts, a module on its sockets. */
export function boardBorne(c: Ctx, bodies: readonly string[]): string[] {
  return bodies.filter((b) => b === "pcb" || c.set.board[b] !== undefined || c.set.stacked.some((s) => s.name === b))
}

export function wallPairs(c: Ctx, bodies: readonly string[]): [string, string][] {
  return boardBorne(c, bodies).map((b): [string, string] => [b, ENCLOSURE_BODY])
}

export function extentTol(c: Ctx, name: string): string[] {
  if (name === "pcb") return []
  const b = c.a.bodies.find((x) => x.name === name)?.bbox
  if (b === undefined || b.length !== 6) throw new Error(`${name}: the assembly records no bounding box, so its size tolerance cannot be named`)
  const ext = Math.max((b[3] ?? 0) - (b[0] ?? 0), (b[4] ?? 0) - (b[1] ?? 0), (b[5] ?? 0) - (b[2] ?? 0))
  return [`iso2768m:${r3(ext)}`]
}

const EPS = 1e-3

/**
 * How far the board can move along `u` (a unit vector across the face) from the face-part fit before
 * the first face control's bushing meets its hole's wall, nominal: for a bushing whose axis is `e` off
 * its hole's centre with radial play P, the travel s along u with |e + s u| = P. Where the fit leaves
 * any face control past its hole's wall (a collision), the board's position is not a fit the parts
 * allow, so its play is NOT DEFINED, and the row names it missing rather than taking 0, which
 * would lower its limit.
 */
export function boardPlay(c: Ctx, u: readonly [number, number]): { mm: number; ref: string } | { undefinedBy: string[] } {
  const colliding: string[] = []
  const per = faceParts(c).flatMap((p) => {
    if (panelAt(c, p.line) !== undefined) return []
    const b = bushing(p.model)
    if ("missing" in b) return []
    const h = hole(c, p.line)
    const o = placeHole(c.spec, h).origin
    const xy = axisXY(c, p)
    const e = [xy[0] + c.fit.t[0] - o[0], xy[1] + c.fit.t[1] - o[1]]
    const play = h.dia / 2 - b.d / 2
    const eu = (e[0] ?? 0) * u[0] + (e[1] ?? 0) * u[1]
    const e2 = (e[0] ?? 0) ** 2 + (e[1] ?? 0) ** 2
    if (e2 > play * play + EPS) {
      colliding.push(`${p.ref} (${r3(Math.sqrt(e2))} off hole ${p.line}'s centre against ${r3(play)} of play)`)
      return []
    }
    return [{ mm: Math.max(0, -eu + Math.sqrt(Math.max(0, eu * eu - e2 + play * play))), ref: p.ref }]
  })
  if (colliding.length > 0) return { undefinedBy: colliding }
  const least = per.sort((x, y) => x.mm - y.mm)[0]
  if (least === undefined) throw new Error("no face control with a bushing diameter locates the board, so its play across the face cannot be worked out")
  return least
}

/** A direction cosine, rounded up to 0.001 so the weighted tolerance is never under-stated. */
export function cosine(part: number, whole: number): number {
  return Math.min(1, Math.ceil((part / whole) * 1000) / 1000)
}

export function weigh(names: readonly string[], w: number): string[] {
  return w >= 1 ? [...names] : names.map((n) => `${n}*${w}`)
}

/** The hole whose wall the nearest point is on, when it is the body's own (a face part's or a jack's). */
function ownHole(c: Ctx, body: string, p2: readonly number[]): { line: number; side: boolean } | null {
  const line = c.a.faceHoles[body] ?? c.a.pose.fits.find((f) => f.ref === body)?.hole
  if (line === undefined) return null
  const h = hole(c, line)
  const ph = placeHole(c.spec, h)
  const v = [0, 1, 2].map((i) => (p2[i] ?? 0) - (ph.origin[i] ?? 0))
  const n = ph.outward
  const ax = (v[0] ?? 0) * n[0] + (v[1] ?? 0) * n[1] + (v[2] ?? 0) * n[2]
  const rad = Math.hypot((v[0] ?? 0) - ax * n[0], (v[1] ?? 0) - ax * n[1], (v[2] ?? 0) - ax * n[2])
  return Math.abs(rad - h.dia / 2) < 0.05 && Math.abs(ax) < 6 ? { line, side: h.side !== "A" } : null
}

export function wallRows(c: Ctx, g: Geometry): FitMeasurement[] {
  return g.distances.filter((d) => d.b === ENCLOSURE_BODY).map((d): FitMeasurement => {
    const dz = Math.abs(d.p2[2] - d.p1[2])
    const dxy = Math.hypot(d.p2[0] - d.p1[0], d.p2[1] - d.p1[1])
    const touching = d.mm <= EPS
    const where = `nearest points (${d.p1.map(r3).join(", ")}) and (${d.p2.map(r3).join(", ")}), ${r3(dz)} along the face axis and ${r3(dxy)} across it`
    const base = { check: 1 as const, subject: `${d.a} to the enclosure body (nearest point)`, measured_mm: r3(d.mm), unit: "mm" as const }
    const own = ownHole(c, d.a, d.p2)
    if (own !== null) {
      const H = heightStack(c, "outer", "lid")
      const st = own.side ? [...H.stack, "tayda-drill-diameter", "pcbway-hole-position"] : ["tayda-drill-position-face", "tayda-drill-diameter", "pcbway-hole-position"]
      return { ...base, hole: own.line, ownedBy: `checks 1, 2, 3 and 5 (${d.a} in its own hole ${own.line})`, note: `least distance, seated, the board at the face-part fit; ${where}: on the wall of ${d.a}'s own hole ${own.line}, so this is the part in its hole, which checks 1 (a collision), 2, 3 and 5 judge; the row carries that hole's own stack, its drilled diameter's tolerance among it. Where the rest of ${d.a} stands off the enclosure is not measured here, the nearest point being in its hole`, limit: { kind: "at least" as const, value_mm: 0, valueSource: "a clearance", stack: st, ...(own.side ? { stackMissing: H.missing } : {}) } }
    }
    // each family acts along the nearest-point vector by its direction cosine (touching: no direction, so both in full)
    const wv = touching ? 1 : cosine(dz, d.mm)
    const wl = touching ? 1 : cosine(dxy, d.mm)
    // the face's inner surface is a real face contact; anywhere else (the drafted side walls, the
    // rim) the board's height is set against the outer face through the side holes
    const onFace = Math.abs(d.p2[2] - c.faceInnerZ) < 0.01
    const fromFaceSide = d.p1[2] > c.faceSeatZ - c.boardThk + EPS
    const H = heightStack(c, onFace ? "inner" : "outer", fromFaceSide ? "face" : "lid")
    const play = wl > 0 && !touching ? boardPlay(c, dxy > EPS ? [(d.p2[0] - d.p1[0]) / dxy, (d.p2[1] - d.p1[1]) / dxy] : [1, 0]) : null
    const lateral = wl > 0 ? [...weigh(["tayda-drill-position-face", "a5165-general-0.0@the cavity", d.a === "pcb" ? "pcbway-outline" : `pcbway-hole-position@${d.a}`], wl), "tayda-drill-diameter"] : []
    const vertical = wv > 0 ? weigh(H.stack, wv) : []
    // a body's size acts along the distance too: weighted by the larger cosine, the one its extent is nearest
    const size = d.a === "pcb" ? [] : weigh(extentTol(c, d.a).map((n) => `${n}@${d.a}`), Math.max(wl, wv))
    const playMm = play !== null && "mm" in play ? play.mm * wl : 0
    const missing = [...(wv > 0 ? H.missing : []), ...(play !== null && "undefinedBy" in play ? [`the board's play across the face (not defined: the face-part fit leaves ${play.undefinedBy.join(", ")} past ${play.undefinedBy.length === 1 ? "its hole's wall" : "their holes' walls"}, so the parts allow no board position there to measure play from)`] : [])]
    const playText = play === null ? "" : "mm" in play ? `across the face the board can still move ${r3(play.mm)} toward this wall before ${play.ref} meets its hole's wall (nominal), ${r3(playMm)} of it along this distance` : `the board's play across the face is not defined: the face-part fit leaves ${play.undefinedBy.join(", ")} past ${play.undefinedBy.length === 1 ? "its hole's wall" : "their holes' walls"}`
    return {
      ...base,
      note: `least distance, seated, the board at the face-part fit; ${where}; ${touching ? "touching or overlapping: every contributor is stacked in full" : `each tolerance acts along this distance by its direction cosine (${wl} across the face, ${wv} along the face axis)${playText === "" ? "" : `; ${playText}`}; along the face axis what sets the board's height against the ${onFace ? "face's inner surface (a contact with the face)" : "outer face through the side holes (not a contact with the face)"}`}; ${d.a === "pcb" ? "the board's outline tolerance is PCBWay's" : "the part's position on the board is PCBWay's hole position, and its size tolerance ISO 2768-m on its largest extent, its source stating none (an agent's choice of nominal)"}`,
      limit: { kind: "at least" as const, value_mm: r3(playMm), valueSource: play !== null && "mm" in play ? `a clearance beyond the board's play toward this wall about the face-part fit, ${r3(playMm)} along this distance (${play.ref} meets its hole's wall first; tools/cad/fit-board.ts boardPlay)` : "a clearance", stack: [...lateral, ...vertical, ...size], ...(missing.length > 0 ? { stackMissing: missing } : {}) },
    }
  })
}

export function ledLeadRows(c: Ctx, g: Geometry): FitMeasurement[] {
  const other = c.a.faceSide === "B" ? "F" : "B"
  const boardZ = applyPose(c.a.pose, [0, 0, c.a.seats[other]])[2]
  const jacks = new Set(c.a.pose.fits.map((f) => f.ref))
  return g.overlaps.flatMap((o) => {
    const led = [o.a, o.b].find((n) => LEADS_TRIMMED.has(c.set.board[n]?.model ?? ""))
    const jack = [o.a, o.b].find((n) => jacks.has(n))
    if (led === undefined || jack === undefined) return []
    const gap = boardZ >= o.box[5] ? boardZ - o.box[5] : o.box[2] - boardZ
    return [{
      check: 1 as const,
      subject: `${led} leads and pads under ${jack}'s body`,
      measured_mm: r3(gap),
      unit: "mm" as const,
      note: `${led}'s leads pass through the board under ${jack}'s body: between the board's surface on ${jack}'s side and ${jack}'s body over them there is ${r3(gap)} (measured from where the modelled leads enter the body). The leads are modelled uncut (27 min) and are trimmed after soldering to a length no source states, so their protrusion past the board, and the solder fillet on it, are not known; whatever they are, they must fit in this gap, and with ${jack} fitted its body covers the pads`,
      limit: { kind: "at least" as const, value_mm: null, valueSource: "", valueMissing: `${led}'s lead protrusion past the board, with its solder fillet, as built: not stated by any source (the leads are cut after soldering)`, stack: [], stackMissing: [`the height of ${jack}'s body over the board where it covers ${led}'s pads: Neutrik's drawing ST-NMJ6HCD2 states no dimension for it, so neither it nor its tolerance is known (the ${r3(gap)} is read from the model)`] },
      boardFinding: `${led} and ${jack} are both placed on the board by their pads; no hole's position or size changes this gap`,
    }]
  })
}

/** The lid-screw axes through the cavity (cad/enclosures/tayda-125B.json lid.screws.pitch_mm). */
export function bossSegments(c: Ctx): Segment[] {
  const [along, across] = c.spec.lidScrewPitch
  return [-1, 1].flatMap((sx) => [-1, 1].map((sy) => ({ name: `screw@${r3((sx * across) / 2)},${r3((sy * along) / 2)}`, origin: [(sx * across) / 2, (sy * along) / 2, c.spec.lid_mm], dir: [0, 0, 1], length: c.faceInnerZ - c.spec.lid_mm, exclude: [ENCLOSURE_BODY, LID] })))
}

export function bossRows(c: Ctx, g: Geometry): FitMeasurement[] {
  const [along, across] = c.spec.lidScrewPitch
  return g.segments.map((s) => ({
    check: 1 as const,
    subject: `bodies near the lid screw boss at (${s.name.slice("screw@".length)})`,
    measured_mm: null,
    unit: "mm" as const,
    note: `NOT CHECKED: the screw axis at the lid's screw pitch ${along} x ${across} (cad/enclosures/tayda-125B.json lid.screws), from the rim to the face's inner surface; the five bodies nearest it: ${s.hits.slice(0, 5).map((h) => `${h.body} ${r3(h.mm)}`).join(", ")}`,
    notRun: "the body's four screw bosses are not modelled (cad/enclosures/tayda-125B.json not_modelled) and no source we hold states their diameter, so no body is checked against them",
  }))
}

export function panelRows(c: Ctx): FitMeasurement[] {
  return c.set.panel.flatMap((p) => {
    const part = PANEL_PARTS.find((x) => x.name === p.model)
    if (part === undefined) throw new Error(`panel hole ${p.hole}: ${p.model} is not a datum-only panel part`)
    return [{
      check: 1 as const,
      subject: `${p.role} body against the board, the jacks and the parts (hole ${p.hole})`,
      measured_mm: null,
      unit: "mm3" as const,
      hole: p.hole,
      note: "the part has no solid in the model, so nothing it could touch is checked",
      notRun: `${part.tayda} is not modelled: missing ${part.missing}`,
    }]
  })
}

/**
 * A wall row on a part's own hole is not counted only where a counted row of the checks that own
 * that contact already FAILS on it: a check-1 collision of the part with the enclosure, or the
 * part's check-2 row on that hole. Where none does (a jack's nose at its side-hole rim, whose check-2
 * row is not run and whose check 5 judges the body's front), the wall row is the only verdict on
 * the contact, so it is counted.
 */
export function resolveOwned(results: readonly FitResult[]): FitResult[] {
  return results.map((r) => {
    if (r.ownedBy === undefined) return r
    const body = r.subject.split(" ")[0] ?? ""
    const owner = results.find((x) => counted(x) && x.verdict === "fail" && ((x.check === 1 && x.overlap !== undefined && [x.overlap.a, x.overlap.b].includes(body) && [x.overlap.a, x.overlap.b].includes(ENCLOSURE_BODY)) || (x.check === 2 && x.hole === r.hole && x.subject.startsWith(`${body} `))))
    if (owner === undefined) return { ...r, ownedBy: undefined, note: `counted: no counted row of the checks that own this contact fails on it, so this is its verdict; ${r.note}` }
    return { ...r, ownedBy: `check ${owner.check} ${owner.subject}`, note: `NOT COUNTED: check ${owner.check} "${owner.subject}" already fails on this contact; ${r.note}` }
  })
}
