/**
 * Holds an arrangement of the h7 Seed stack panel to its approved criteria (plan 3 Task 4, Step 3). It encodes the rules;
 * it chooses none of them: every figure comes from `panel-rules.json` and `panel-intent.json` (`panel-rules.ts`), the
 * case (`case.ts`), the inventory (`inventory.ts`) and the part fronts (`part-fronts.ts`).
 *
 * It runs every one of the 64 control fit combinations: in each, the item fitted at each of the six control positions,
 * with its front and back shapes at its centre and rotation, is checked against every other item fitted at the same
 * time. The two fits of one position are never checked against each other; they are held concentric instead. Every
 * item's drilled holes are part of its front shapes, so an item whose nut is not modelled (G354) still has a size.
 */
import fs from "node:fs"
import type { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { axisToFootprintPose, extent, placeShape, rotate, shapeGap } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import type { PlacedShape, Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import type { FitName, PanelItem, PanelPosition } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import { drillFor } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import type { PartFront } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import { frontGapFor } from "./panel-rules.ts"
import type { PanelClass, PanelIntent, PanelRules, PanelZone } from "./panel-rules.ts"

export interface Placement {
  readonly at: Point
  readonly rotation: number
}

export type ArrangedPosition =
  | { readonly kind: "fixed"; readonly place: Placement }
  | { readonly kind: "fits"; readonly fits: Readonly<Record<FitName, Placement>> }

/** Each position's centre and rotation in the panel frame (front view, origin top left, y down). */
export interface Arrangement {
  readonly widthHp: number
  readonly positions: Readonly<Record<string, ArrangedPosition>>
}

export interface PanelFinding {
  readonly rule: string
  readonly positions: readonly string[]
  /** The control fits the finding holds in, e.g. "pos1=button pos2=pot"; absent where it holds in every fit. */
  readonly fits?: string
  readonly measured?: number
  readonly required?: number
  readonly detail: string
}

/** A footprint's courtyard as a polygon in its own frame, by fpid. */
export type Courtyards = Readonly<Record<string, readonly Point[]>>

type Case = typeof PANEL_CASE

const FIT_NAMES: readonly FitName[] = ["pot", "button"]

/** The criteria's class for a position, from its id and, at a control position, its fit. */
export function classOf(positionId: string, fit?: FitName): PanelClass {
  if (fit === "pot") return "knob"
  if (fit === "button") return "button"
  if (/^fsw\d$/.test(positionId)) return "footswitch"
  if (/^led\d$/.test(positionId)) return "led"
  if (/^(in|out)_[lr]$|^exp$/.test(positionId)) return "jack"
  if (/^midi_/.test(positionId)) return "midi"
  if (positionId === "9v") return "dc"
  if (positionId === "usb") return "usb"
  throw new Error(`panel-check: position ${positionId} has no class; add it to classOf and to the criteria's class list`)
}

interface Fitted {
  readonly id: string
  readonly fit?: FitName
  readonly cls: PanelClass
  readonly item: PanelItem
  readonly part: PartFront
  readonly place: Placement
  readonly front: readonly PlacedShape[]
  readonly back: readonly PlacedShape[]
  readonly courtyard?: PlacedShape
}

function fitted(id: string, item: PanelItem, place: Placement, fronts: Readonly<Record<string, PartFront>>, courtyards: Courtyards, fit?: FitName): Fitted {
  const part = fronts[item.mpn]
  if (part === undefined) throw new Error(`panel-check: no part front for ${item.mpn} at ${id}`)
  const holes = part.openings.map((o) => placeShape({ kind: "circle", at: o.at, d: drillFor(o) }, place.at, place.rotation))
  const front = [...holes, ...part.front.map((f) => placeShape(f.shape, place.at, place.rotation))]
  if (front.length === 0) throw new Error(`panel-check: ${item.mpn} at ${id} has neither an opening nor a front shape, so no gap to it could be measured; it is refused, not passed`)
  const back = part.back.map((f) => placeShape(f.shape, place.at, place.rotation))
  if (back.length === 0) throw new Error(`panel-check: ${item.mpn} at ${id} has no body behind the panel in its part front, so nothing could be held apart there; it is refused, not passed`)
  let courtyard: PlacedShape | undefined
  if (item.kind === "direct" && part.axis !== undefined) {
    const poly = courtyards[item.footprint]
    if (poly === undefined) throw new Error(`panel-check: no courtyard for ${item.footprint}; pass footprintCourtyards()`)
    const pose = axisToFootprintPose(part.axis.at, place.at, place.rotation)
    courtyard = { kind: "polygon", points: poly.map((p) => ({ x: pose.at.x + rotate(p, pose.rotation).x, y: pose.at.y + rotate(p, pose.rotation).y })) }
  }
  return { id, cls: classOf(id, fit), item, part, place, front, back, ...(fit === undefined ? {} : { fit }), ...(courtyard === undefined ? {} : { courtyard }) }
}

function gapOf(a: readonly PlacedShape[], b: readonly PlacedShape[]): number {
  const gaps = a.flatMap((s) => b.map((t) => shapeGap(s, t)))
  // Math.min of nothing is Infinity, which would pass every gap; an empty side is a caller's error, never a pass.
  if (gaps.length === 0) throw new Error("panel-check: a gap was asked of an item with no shapes on that side")
  return Math.min(...gaps)
}
const r3 = (v: number): number => Math.round(v * 1000) / 1000

/** The zone's rectangle on a panel `width` wide. */
export function zoneRect(zone: PanelZone, width: number, rules: PanelRules): { minX: number; maxX: number; minY: number; maxY: number } {
  const usable = width - 2 * rules.edgeMargin.value
  return {
    minX: rules.edgeMargin.value + zone.left.value * usable,
    maxX: rules.edgeMargin.value + zone.right.value * usable,
    minY: zone.top.value,
    maxY: zone.bottom.value,
  }
}

function inventoryFindings(arrangement: Arrangement, inventory: readonly PanelPosition[]): PanelFinding[] {
  const findings: PanelFinding[] = []
  const ids = inventory.map((p) => p.id)
  for (const id of ids.filter((id, i) => ids.indexOf(id) !== i)) findings.push({ rule: "inventory", positions: [id], detail: `position ${id} is in the inventory twice` })
  const refs = inventory.flatMap((p) => (p.kind === "fixed" ? [p.item] : Object.values(p.fits))).flatMap((i) => (i.kind === "direct" ? [i.ref] : [i.boardRef]))
  for (const ref of [...new Set(refs.filter((r, i) => refs.indexOf(r) !== i))]) findings.push({ rule: "inventory", positions: [], detail: `ref ${ref} is on two positions` })
  for (const p of inventory) {
    const a = arrangement.positions[p.id]
    if (a === undefined) findings.push({ rule: "inventory", positions: [p.id], detail: `position ${p.id} is not placed` })
    else if (a.kind !== p.kind) findings.push({ rule: "inventory", positions: [p.id], detail: `position ${p.id} is placed as ${a.kind}, the inventory says ${p.kind}` })
  }
  for (const id of Object.keys(arrangement.positions)) {
    if (!ids.includes(id)) findings.push({ rule: "inventory", positions: [id], detail: `position ${id} is placed but is not in the inventory` })
  }
  return findings
}

/** Every combination of a fit at each control position. */
function fitCombinations(controlIds: readonly string[]): Array<Readonly<Record<string, FitName>>> {
  return controlIds.reduce<Array<Record<string, FitName>>>((acc, id) => acc.flatMap((c) => FIT_NAMES.map((f) => ({ ...c, [id]: f }))), [{}])
}

/**
 * What a check says: the findings (empty is a pass) and the notices that hold on every run whatever the arrangement, so a
 * pass can never be read without them (CONSTITUTION: a fallback is loud). Today the notice is which parts are measured by
 * their drilled holes alone, their front hardware not modelled under G354.
 */
export interface PanelReport {
  readonly findings: readonly PanelFinding[]
  readonly notices: readonly string[]
}

export function checkPanel(
  arrangement: Arrangement,
  rules: PanelRules,
  intent: PanelIntent,
  inventory: readonly PanelPosition[],
  fronts: Readonly<Record<string, PartFront>>,
  panelCase: Case,
  courtyards: Courtyards,
): PanelReport {
  const notices = holeOnlyParts(fronts).map((p) => `measured by its drilled hole alone (G354): ${p}`)
  return { findings: findingsOf(arrangement, rules, intent, inventory, fronts, panelCase, courtyards), notices }
}

function findingsOf(
  arrangement: Arrangement,
  rules: PanelRules,
  intent: PanelIntent,
  inventory: readonly PanelPosition[],
  fronts: Readonly<Record<string, PartFront>>,
  panelCase: Case,
  courtyards: Courtyards,
): readonly PanelFinding[] {
  const findings = inventoryFindings(arrangement, inventory)
  if (findings.length > 0) return findings
  for (const p of inventory) {
    const items = p.kind === "fixed" ? [p.item] : Object.values(p.fits)
    for (const i of items) {
      const part = fronts[i.mpn]
      if (part === undefined || part.missing.length > 0) findings.push({ rule: "part-fronts", positions: [p.id], detail: `${i.mpn} has no complete part front` })
    }
  }
  if (findings.length > 0) return findings

  if (arrangement.widthHp > rules.maxWidthHp.value) {
    findings.push({ rule: "maxWidthHp", positions: [], measured: arrangement.widthHp, required: rules.maxWidthHp.value, detail: "the panel is wider than the approved maximum" })
  }
  const width = panelCase.widthForHp(arrangement.widthHp)
  const height = panelCase.height.value

  const fixed: Fitted[] = []
  const alternatives = new Map<string, Record<FitName, Fitted>>()
  for (const p of inventory) {
    const a = arrangement.positions[p.id]
    if (a === undefined) continue
    if (p.kind === "fixed" && a.kind === "fixed") fixed.push(fitted(p.id, p.item, a.place, fronts, courtyards))
    if (p.kind === "fits" && a.kind === "fits") {
      alternatives.set(p.id, { pot: fitted(p.id, p.fits.pot, a.fits.pot, fronts, courtyards, "pot"), button: fitted(p.id, p.fits.button, a.fits.button, fronts, courtyards, "button") })
      const off = Math.hypot(a.fits.pot.at.x - a.fits.button.at.x, a.fits.pot.at.y - a.fits.button.at.y)
      if (off > rules.concentricTolerance.value) {
        findings.push({ rule: "concentricTolerance", positions: [p.id], measured: r3(off), required: rules.concentricTolerance.value, detail: `the pot and button fits at ${p.id} are not on one centre` })
      }
    }
  }

  // Checks on one item alone hold in every fit it appears in; each is made once per item.
  const top = panelCase.railKeepout.value.top
  const bottom = height - panelCase.railKeepout.value.bottom
  const apTop = (height - panelCase.railAperture.value) / 2 + rules.apertureMargin.value
  const apBottom = (height + panelCase.railAperture.value) / 2 - rules.apertureMargin.value
  const singles = [...fixed, ...[...alternatives.values()].flatMap((v) => [v.pot, v.button])]
  for (const f of singles) {
    const where = { positions: [f.id], ...(f.fit === undefined ? {} : { fits: `${f.id}=${f.fit}` }) }
    for (const e of f.front.map(extent)) {
      if (e.minX < rules.edgeMargin.value || e.maxX > width - rules.edgeMargin.value) {
        findings.push({ rule: "edgeMargin", ...where, measured: r3(Math.min(e.minX, width - e.maxX)), required: rules.edgeMargin.value, detail: `${f.id} is too near the panel's side edge` })
      }
      if (e.minY < top || e.maxY > bottom) findings.push({ rule: "railKeepout", ...where, detail: `${f.id}'s front reaches into the rail keep-out band` })
    }
    for (const e of [...f.back, ...(f.courtyard === undefined ? [] : [f.courtyard])].map(extent)) {
      if (e.minY < apTop || e.maxY > apBottom) {
        findings.push({ rule: "apertureMargin", ...where, measured: r3(Math.min(e.minY - (apTop - rules.apertureMargin.value), apBottom + rules.apertureMargin.value - e.maxY)), required: rules.apertureMargin.value, detail: `${f.id}'s body or footprint crosses the rail aperture's margin` })
      }
      if (e.minX < rules.backEdgeMargin.value || e.maxX > width - rules.backEdgeMargin.value) {
        findings.push({ rule: "backEdgeMargin", ...where, measured: r3(Math.min(e.minX, width - e.maxX)), required: rules.backEdgeMargin.value, detail: `${f.id}'s body or footprint is too near the panel's side edge behind it` })
      }
    }
  }

  // Zones bound each fitted item's whole front envelope, both fits at a control position, not only its centre: the
  // criteria author's reading (drafted/h7-seed-stack/panel/CRITERIA-NOTES.md, section 2).
  for (const f of singles) {
    const zone = intent.zones.find((z) => z.positions.includes(f.id))
    if (zone === undefined) {
      findings.push({ rule: "zone", positions: [f.id], detail: `${f.id} is in no zone of the intent` })
      continue
    }
    const rect = zoneRect(zone, width, rules)
    const out = f.front.map(extent).some((e) => e.minX < rect.minX - 1e-9 || e.maxX > rect.maxX + 1e-9 || e.minY < rect.minY - 1e-9 || e.maxY > rect.maxY + 1e-9)
    if (out) {
      findings.push({ rule: "zone", positions: [f.id], ...(f.fit === undefined ? {} : { fits: `${f.id}=${f.fit}` }), detail: `${f.id}'s front reaches outside zone ${zone.id} (${r3(rect.minX)}..${r3(rect.maxX)} by ${rect.minY}..${rect.maxY})` })
    }
  }
  for (const [led, fsw] of [["led1", "fsw1"], ["led2", "fsw2"]] as const) {
    const a = arrangement.positions[led]
    const b = arrangement.positions[fsw]
    if (a?.kind === "fixed" && b?.kind === "fixed") {
      const d = Math.hypot(a.place.at.x - b.place.at.x, a.place.at.y - b.place.at.y)
      if (d > rules.ledToFootswitch.max.value) findings.push({ rule: "ledToFootswitch", positions: [led, fsw], measured: r3(d), required: rules.ledToFootswitch.max.value, detail: `${led} is too far from ${fsw}` })
    }
  }

  if (rules.ledNearerOwnFootswitch.value === 1) {
    const at = (id: string): Point | undefined => {
      const a = arrangement.positions[id]
      return a?.kind === "fixed" ? a.place.at : undefined
    }
    for (const [led, own, other] of [["led1", "fsw1", "fsw2"], ["led2", "fsw2", "fsw1"]] as const) {
      const [l, o, x] = [at(led), at(own), at(other)]
      if (l === undefined || o === undefined || x === undefined) continue
      if (Math.hypot(l.x - o.x, l.y - o.y) >= Math.hypot(l.x - x.x, l.y - x.y)) {
        findings.push({ rule: "ledNearerOwnFootswitch", positions: [led, own, other], detail: `${led} is not nearer ${own} than ${other}` })
      }
    }
  }
  findings.push(...orderFindings(arrangement, intent, rules))

  // Pairs, in every fit combination; a finding is kept once per pair and the fits of the two positions it involves.
  const seen = new Set<string>()
  for (const combo of fitCombinations([...alternatives.keys()])) {
    const items = [...fixed, ...[...alternatives.entries()].map(([id, v]) => {
      const fit = combo[id]
      if (fit === undefined) throw new Error(`panel-check: fit combination has no fit for ${id}`)
      return v[fit]
    })]
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const [a, b] = [items[i], items[j]]
        if (a === undefined || b === undefined) continue
        const fits = [a, b].filter((x) => x.fit !== undefined).map((x) => `${x.id}=${x.fit}`).join(" ")
        const key = `${a.id}|${b.id}|${fits}`
        if (seen.has(key)) continue
        seen.add(key)
        const where = { positions: [a.id, b.id], ...(fits === "" ? {} : { fits }) }
        const least = frontGapFor(rules, a.cls, b.cls)
        const front = gapOf(a.front, b.front)
        if (least === undefined) findings.push({ rule: "frontGaps", ...where, detail: `no front gap is stated between ${a.cls} and ${b.cls}` })
        else if (front < least.value) findings.push({ rule: "frontGaps", ...where, measured: r3(front), required: least.value, detail: `${a.id} (${a.cls}) and ${b.id} (${b.cls}) are too close in front` })
        const back = gapOf(a.back, b.back)
        if (back < rules.backGap.value) {
          findings.push({ rule: "backGap", ...where, measured: r3(back), required: rules.backGap.value, detail: `${a.id} and ${b.id} collide or crowd behind the panel` })
        }
      }
    }
  }
  return findings
}

/** A position's centre: a control position's pot fit, which concentricTolerance holds on the button's. */
function centreOf(a: ArrangedPosition): Point {
  return a.kind === "fixed" ? a.place.at : a.fits.pot.at
}

/**
 * The intent's order: a row zone runs left to right in its order on one line; a grid zone is row-major (rows top to
 * bottom, each left to right) with its rows level and its columns plumb, and its spacings even where the zone says so,
 * all within alignTolerance.
 */
export function orderFindings(arrangement: Arrangement, intent: PanelIntent, rules: PanelRules): PanelFinding[] {
  const tol = rules.alignTolerance.value
  const findings: PanelFinding[] = []
  const flag = (zone: PanelZone, ids: string[], detail: string): void => {
    findings.push({ rule: "order", positions: ids, detail: `zone ${zone.id}: ${detail}` })
  }
  for (const zone of intent.zones) {
    const placed = zone.positions.flatMap((id) => {
      const a = arrangement.positions[id]
      return a === undefined ? [] : [{ id, c: centreOf(a) }]
    })
    const columns = zone.layout === "row" ? placed.length : (zone.columns ?? placed.length)
    const rows: Array<typeof placed> = []
    placed.forEach((p, k) => {
      const r = Math.floor(k / columns)
      const row = rows[r] ?? []
      row.push(p)
      rows[r] = row
    })
    for (const row of rows) {
      for (let k = 1; k < row.length; k++) {
        const [a, b] = [row[k - 1], row[k]]
        if (a === undefined || b === undefined) continue
        if (b.c.x <= a.c.x) flag(zone, [a.id, b.id], `${b.id} is not to the right of ${a.id}`)
        if (Math.abs(b.c.y - a.c.y) > tol) flag(zone, [a.id, b.id], `${a.id} and ${b.id} are not level (${r3(Math.abs(b.c.y - a.c.y))} apart, ${tol} allowed)`)
      }
      if (zone.layout === "grid" && zone.even === true) {
        const steps = row.slice(1).map((b, k) => b.c.x - (row[k]?.c.x ?? b.c.x))
        if (steps.length > 1 && Math.max(...steps) - Math.min(...steps) > tol) flag(zone, row.map((p) => p.id), "the spacing along the row is not even")
      }
    }
    if (zone.layout === "grid") {
      for (let col = 0; col < columns; col++) {
        const column = rows.flatMap((r) => (r[col] === undefined ? [] : [r[col]]))
        for (let k = 1; k < column.length; k++) {
          const [a, b] = [column[k - 1], column[k]]
          if (a === undefined || b === undefined) continue
          if (b.c.y <= a.c.y) flag(zone, [a.id, b.id], `${b.id} is not below ${a.id}`)
          if (Math.abs(b.c.x - a.c.x) > tol) flag(zone, [a.id, b.id], `${a.id} and ${b.id} are not in one column (${r3(Math.abs(b.c.x - a.c.x))} apart, ${tol} allowed)`)
        }
        const steps = column.slice(1).map((b, k) => b.c.y - (column[k]?.c.y ?? b.c.y))
        if (zone.even === true && steps.length > 1 && Math.max(...steps) - Math.min(...steps) > tol) flag(zone, column.map((p) => p.id), "the spacing down the column is not even")
      }
    }
  }
  return findings
}

/** The items measured by their drilled holes alone, because their front hardware is not modelled (G354): said aloud. */
export function holeOnlyParts(fronts: Readonly<Record<string, PartFront>>): readonly string[] {
  return Object.values(fronts).filter((f) => f.front.length === 0).map((f) => `${f.mpn} (${f.notModelled.map((m) => m.what).join("; ") || "no front shape"})`)
}

/** The top-level forms of an s-expression's body, as text. */
function children(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = -1
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === "(") {
      depth++
      if (depth === 2) start = i
    } else if (ch === ")") {
      if (depth === 2 && start >= 0) out.push(text.slice(start, i + 1))
      depth--
    }
  }
  return out
}

/** The bounding rectangle of a `.kicad_mod`'s F.CrtYd graphics, in the footprint's frame. */
export function courtyardOf(text: string): readonly Point[] {
  const pts = children(text)
    .filter((c) => c.startsWith("(fp_") && c.includes('(layer "F.CrtYd")'))
    .flatMap((c) => [...c.matchAll(/\((?:start|end|xy|center|mid) (-?[\d.]+) (-?[\d.]+)\)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) })))
  if (pts.length === 0) throw new Error("panel-check: the footprint has no F.CrtYd graphics, so its courtyard cannot be held inside the rail aperture")
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]
}

/** The courtyards of every direct item's footprint, read from disk through `resolve` (fpid to `.kicad_mod` path). */
export function footprintCourtyards(inventory: readonly PanelPosition[], resolve: (fpid: string) => string): Courtyards {
  const fpids = new Set(inventory.flatMap((p) => (p.kind === "fixed" ? [p.item] : Object.values(p.fits))).flatMap((i) => (i.kind === "direct" ? [i.footprint] : [])))
  return Object.fromEntries([...fpids].map((fpid) => [fpid, courtyardOf(fs.readFileSync(resolve(fpid), "utf8"))]))
}
