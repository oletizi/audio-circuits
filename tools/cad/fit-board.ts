/**
 * Rows on the board as a whole against the enclosure, and on what the model does not hold
 * (owner, docs/known-gaps.md G355: *"I don't want sneaky workarounds to make it fit--I want to find
 * out when there's a problem so we can fix it."*):
 *
 * - `wallRows`: every board-borne body, and the board itself, against the enclosure body at its
 *   nearest point, held above zero with the tolerances that place it stacked: across the face the
 *   board is located by the face parts in their holes (Tayda face drilling), its outline is
 *   PCBWay's, the cavity is the casting's, and a part's own size takes ISO 2768-m on its largest
 *   extent where its source states no tolerance; toward the face or the lid, what sets the board's
 *   height (fit-height.ts).
 * - `ledLeadRows`: an LED's leads and pads under a jack's body. The leads are modelled uncut and are
 *   trimmed after soldering to a length nobody states, so the row measures the room between the
 *   board and the jack's body over them and holds it to the leads' protrusion, which is missing.
 * - `bossRows`: the body's four lid-screw bosses are not modelled and their size is not stated, so
 *   nothing is checked against them; each row lists the bodies nearest that screw axis, NOT CHECKED.
 * - `panelRows`: a panel part with no solid (footswitch, bezel, DC jack) is checked against nothing;
 *   each gets a not-run row naming what is missing.
 * - `windowRow`: the board height at which the owner's preferred build (every control seated, two
 *   nuts) fits every pot and toggle at nominal, as a finding (fit-height.ts boardWindow).
 */
import type { FitMeasurement } from "./fit.ts"
import type { Geometry, Segment } from "./fit-geometry.ts"
import { ENCLOSURE_BODY, LEADS_TRIMMED, r3, type Ctx } from "./fit-checks.ts"
import { boardWindow, controls, heightStack, heightStackMm } from "./fit-height.ts"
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

function extentTol(c: Ctx, name: string): string[] {
  if (name === "pcb") return []
  const b = c.a.bodies.find((x) => x.name === name)?.bbox
  if (b === undefined || b.length !== 6) throw new Error(`${name}: the assembly records no bounding box, so its size tolerance cannot be named`)
  const ext = Math.max((b[3] ?? 0) - (b[0] ?? 0), (b[4] ?? 0) - (b[1] ?? 0), (b[5] ?? 0) - (b[2] ?? 0))
  return [`iso2768m:${r3(ext)}`]
}

export function wallRows(c: Ctx, g: Geometry): FitMeasurement[] {
  const H = heightStack(c)
  return g.distances.filter((d) => d.b === ENCLOSURE_BODY).map((d) => {
    const dz = Math.abs(d.p2[2] - d.p1[2])
    const dxy = Math.hypot(d.p2[0] - d.p1[0], d.p2[1] - d.p1[1])
    const vertical = d.mm > 0 && dz >= dxy
    const lateral = d.mm > 0 && !vertical
    const own = d.a === "pcb" ? ["pcbway-outline"] : extentTol(c, d.a)
    const across = ["tayda-drill-position-face", ...(d.a === "pcb" ? [] : ["pcbway-outline"]), "a5165-general-0.0"]
    const stack = [...new Set([...(vertical ? [] : across), ...(lateral ? [] : H.stack), ...own])]
    const inHole = d.p2[2] >= c.faceInnerZ - 1e-6 && d.p1[2] >= c.faceInnerZ - 1e-6
    return {
      check: 1 as const,
      subject: `${d.a} to the enclosure body (nearest point)`,
      measured_mm: r3(d.mm),
      unit: "mm" as const,
      note: `least distance, seated, the board at the face-part fit; nearest points (${d.p1.map(r3).join(", ")}) and (${d.p2.map(r3).join(", ")}), ${d.mm === 0 ? "touching or overlapping: every contributor is stacked" : vertical ? "toward the face or the lid: what sets the board's height is stacked" : "across the face: the face drilling that locates the board, the outline and the casting are stacked"}${inHole ? "; within the face's thickness, so this is the part against its own hole's wall, which check 2 also judges with its own stack" : ""}; ${d.a === "pcb" ? "the board's own outline tolerance is PCBWay's" : "the part's size tolerance is ISO 2768-m on its largest extent, its source stating none"}`,
      limit: { kind: "at least" as const, value_mm: 0, valueSource: "a clearance", stack, ...(lateral ? {} : { stackMissing: H.missing }) },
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
      limit: { kind: "at least" as const, value_mm: null, valueSource: "", valueMissing: `${led}'s lead protrusion past the board, with its solder fillet, as built: not stated by any source (the leads are cut after soldering)`, stack: [`iso2768m:${r3(gap)}`] },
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

/** The owner's preferred build's board-height window, as a finding row on the side-hole lines. */
export function windowRow(c: Ctx, seated: Geometry): FitMeasurement {
  const ks = controls(c)
  const w = boardWindow(ks)
  const sides = [...new Set(c.a.pose.fits.map((f) => f.hole))].sort((a, b) => a - b)
  const width = w.hi - w.lo
  const st = heightStackMm(c)
  const refs = new Set(ks.map((k) => k.part.ref))
  const stuck = seated.overlaps.filter((o) => (refs.has(o.a) || refs.has(o.b)) && ![o.a, o.b].some((n) => n === ENCLOSURE_BODY || n === LID)).map((o) => `${o.a} x ${o.b} ${r3(o.volume)} mm3`)
  const move = (["C", "E"] as const).map((s) => {
    const z = c.spec.sides[s].xAxis[2]
    const a = r3(-w.lo / z)
    const b = r3(-w.hi / z)
    return `side ${s}: template x ${Math.min(a, b)} to ${Math.max(a, b)}`
  })
  return {
    check: 6,
    subject: "board height for your preferred build: every control seated, two nuts",
    measured_mm: r3(width),
    unit: "mm",
    holes: sides,
    finding: "board-height-window",
    note: `the board moved d farther from the face (d > 0) widens every gap by d; each control needs d from its lower nut to its top washer and nut: ${w.per.map((p) => `${p.ref} ${r3(p.lo)} to ${r3(p.hi)}`).join(", ")}. ${width >= 0 ? `Every one fits for d from ${r3(w.lo)} to ${r3(w.hi)} (nominal), a window ${r3(width)} wide` : `No d fits them all: the ranges do not meet (the nearest ends are ${r3(w.hi)} and ${r3(w.lo)})`}. Moving the board by d means moving every side-hole centre on lines ${sides.join(", ")} toward the lid by d/${r3(Math.abs(c.spec.sides.C.xAxis[2]))} along its wall: ${move.join("; ")} from where it is. The height stack against that window is ${r3(st)} known (Tayda side holes, casting, jack axis height, board thickness), plus the jacks' radial float, which is not known. What no board height changes: ${stuck.length > 0 ? `the seated collisions ${stuck.join(", ")} (both bodies on the board; where they are a jack's leads you accept clipping them, G355, and the clip rows give the height)` : "no seated collision between a control and another part"}, and the pins' protrusion seated (the minimum is not recorded)`,
    limit: null,
  }
}
