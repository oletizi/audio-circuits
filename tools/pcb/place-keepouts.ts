/**
 * BOARD KEEP-OUTS AS RULE AREAS, AND THE NON-PLATED HOLES, written onto a board as text forms.
 *
 * Each `KeepoutSpec` (`./board-geometry.ts`) becomes a KiCad rule area (a `zone` with a `keepout` block) that forbids
 * exactly what the spec names, on exactly its layers:
 * - "copper" forbids tracks, pads and copper pour on the spec's copper layers (F.Cu, B.Cu);
 * - "vias" forbids vias there;
 * - "footprints" forbids footprints on the sides whose courtyard layers the spec lists (F.Courtyard -> F.Cu,
 *   B.Courtyard -> B.Cu, since a rule area lives on copper layers and KiCad applies its footprint rule to the
 *   footprints on that side).
 * When the copper layers and the courtyard sides are the same set, one rule area carries all of it; otherwise the
 * copper half and the footprint half are written as two, each named for what it forbids. Nothing else is ever a rule
 * area here: a mechanical volume (`MechanicalVolume` in the h7 Seed prototype's `clearances.ts`) limits part bodies in
 * three dimensions, which a flat rule area cannot say, and is checked elsewhere.
 *
 * Each hole is a circle on Edge.Cuts: an internal cut-out that fabrication ROUTES (mills) and DRC treats as the
 * board's edge. That suits a hole with no fit to hold, like the h7 Seed prototype's Ø7.0 footswitch-axis holes. A
 * hole a screw passes through is a drilled NPTH footprint instead (`./place-board-only.ts`), because the adopted fab
 * standard holds a drilled hole to its NPTH tolerance and a milled one only to the routing tolerance
 * (docs/standards/pcbway-fab-rules.md:36).
 *
 * Each cut-out is a closed polygon on Edge.Cuts inside the outline: a panel's slot between two tabs.
 *
 * Both are written with uuids derived from their names, and a re-run removes its own forms (rule areas by the
 * `keepout: ` prefix of their name, circles by uuid) before writing, so the same input writes the same bytes.
 */
import { assertStillParses, withoutTopLevelForms, withTopLevelForms } from "./board-forms.ts"
import { derivedUuid, type CutoutSpec, type HoleSpec, type KeepoutLayer, type KeepoutSpec } from "./board-geometry.ts"

export const RULE_AREA_PREFIX = "keepout: "
const n = (v: number): string => String(Number(v.toFixed(4)))

interface RuleArea {
  readonly name: string
  readonly layers: readonly ("F.Cu" | "B.Cu")[]
  readonly copper: boolean
  /** Pads are forbidden with copper, except round a drilled-hole footprint (`KeepoutSpec.aroundHoleOn`). */
  readonly pads: boolean
  readonly vias: boolean
  readonly footprints: boolean
}

const SIDE_OF: Readonly<Record<KeepoutLayer, "F.Cu" | "B.Cu">> = { "F.Cu": "F.Cu", "B.Cu": "B.Cu", "F.Courtyard": "F.Cu", "B.Courtyard": "B.Cu" }

/** The rule areas one keep-out becomes: one when its copper layers and its courtyard sides agree, two when not. */
export function ruleAreasOf(k: KeepoutSpec): readonly RuleArea[] {
  const order = (s: ReadonlySet<"F.Cu" | "B.Cu">): ("F.Cu" | "B.Cu")[] => (["F.Cu", "B.Cu"] as const).filter((l) => s.has(l))
  const copperLayers = new Set(k.layers.filter((l) => l === "F.Cu" || l === "B.Cu").map((l) => SIDE_OF[l]))
  const holeSide = k.aroundHoleOn === undefined ? undefined : k.aroundHoleOn === "top" ? "F.Cu" : "B.Cu"
  const sides = new Set(k.layers.filter((l) => l === "F.Courtyard" || l === "B.Courtyard").map((l) => SIDE_OF[l]).filter((s) => s !== holeSide))
  const pads = holeSide === undefined
  const copper = k.forbids.includes("copper")
  const vias = k.forbids.includes("vias")
  const footprints = k.forbids.includes("footprints")
  const copperHalf = (copper || vias) && copperLayers.size > 0
  const footprintHalf = footprints && sides.size > 0
  if ((copper || vias) && copperLayers.size === 0) throw new Error(`keep-out "${k.name}" forbids copper or vias but names no copper layer`)
  if (footprints && sides.size === 0 && holeSide === undefined) throw new Error(`keep-out "${k.name}" forbids footprints but names no courtyard layer`)
  const same = copperLayers.size === sides.size && [...sides].every((s) => copperLayers.has(s))
  if (copperHalf && footprintHalf && same) return [{ name: k.name, layers: order(copperLayers), copper, pads: copper && pads, vias, footprints: true }]
  const out: RuleArea[] = []
  if (copperHalf) out.push({ name: footprintHalf ? `${k.name} (copper)` : k.name, layers: order(copperLayers), copper, pads: copper && pads, vias, footprints: false })
  if (footprintHalf) out.push({ name: copperHalf ? `${k.name} (footprints)` : k.name, layers: order(sides), copper: false, pads: false, vias: false, footprints: true })
  return out
}

function zoneForm(area: RuleArea, polygon: KeepoutSpec["polygon"]): string {
  const allowed = (forbidden: boolean): string => (forbidden ? "not_allowed" : "allowed")
  const pts = polygon.slice(0, -1).map((p) => `\t\t\t\t(xy ${n(p.x)} ${n(p.y)})`)
  return [
    "(zone",
    "\t\t(net 0)",
    '\t\t(net_name "")',
    `\t\t(layers ${area.layers.map((l) => `"${l}"`).join(" ")})`,
    `\t\t(uuid "${derivedUuid(`keepout:${area.name}`)}")`,
    `\t\t(name "${RULE_AREA_PREFIX}${area.name}")`,
    "\t\t(hatch edge 0.5)",
    "\t\t(connect_pads",
    "\t\t\t(clearance 0)",
    "\t\t)",
    "\t\t(min_thickness 0.25)",
    "\t\t(filled_areas_thickness no)",
    "\t\t(keepout",
    `\t\t\t(tracks ${allowed(area.copper)})`,
    `\t\t\t(vias ${allowed(area.vias)})`,
    `\t\t\t(pads ${allowed(area.pads)})`,
    `\t\t\t(copperpour ${allowed(area.copper)})`,
    `\t\t\t(footprints ${allowed(area.footprints)})`,
    "\t\t)",
    "\t\t(placement",
    "\t\t\t(enabled no)",
    '\t\t\t(sheetname "")',
    "\t\t)",
    "\t\t(polygon",
    "\t\t\t(pts",
    ...pts,
    "\t\t\t)",
    "\t\t)",
    "\t)",
  ].join("\n")
}

function holeForm(h: HoleSpec): string {
  return [
    "(gr_circle",
    `\t\t(center ${n(h.x)} ${n(h.y)})`,
    `\t\t(end ${n(h.x + h.diameter / 2)} ${n(h.y)})`,
    "\t\t(stroke",
    "\t\t\t(width 0.05)",
    "\t\t\t(type solid)",
    "\t\t)",
    "\t\t(fill no)",
    '\t\t(layer "Edge.Cuts")',
    `\t\t(uuid "${derivedUuid(`hole:${h.name}`)}")`,
    "\t)",
  ].join("\n")
}

function cutoutForm(c: CutoutSpec): string {
  const pts = c.polygon.slice(0, -1).map((p) => `\t\t\t\t(xy ${n(p.x)} ${n(p.y)})`)
  return [
    "(gr_poly",
    "\t\t(pts",
    ...pts,
    "\t\t)",
    "\t\t(stroke",
    "\t\t\t(width 0.05)",
    "\t\t\t(type solid)",
    "\t\t)",
    "\t\t(fill no)",
    '\t\t(layer "Edge.Cuts")',
    `\t\t(uuid "${derivedUuid(`cutout:${c.name}`)}")`,
    "\t)",
  ].join("\n")
}

/**
 * `boardText` with its keep-out rule areas, holes and cut-outs replaced by `keepouts`, `holes` and `cutouts`, and how
 * many of each it removed and wrote.
 */
export function withKeepouts(
  boardText: string,
  where: string,
  keepouts: readonly KeepoutSpec[],
  holes: readonly HoleSpec[],
  cutouts: readonly CutoutSpec[],
): { readonly text: string; readonly removed: number; readonly ruleAreas: number; readonly holes: number; readonly cutouts: number } {
  const names = new Set<string>()
  for (const name of [...keepouts.map((k) => `keepout:${k.name}`), ...holes.map((h) => `hole:${h.name}`), ...cutouts.map((c) => `cutout:${c.name}`)]) {
    if (names.has(name)) throw new Error(`${where}: two keep-outs or two holes are both named "${name.split(":")[1] ?? name}"; a name is how a re-run finds its own form`)
    names.add(name)
  }
  const holeUuids = new Set(holes.map((h) => derivedUuid(`hole:${h.name}`)))
  const cutoutUuids = new Set(cutouts.map((c) => derivedUuid(`cutout:${c.name}`)))
  const stripped = withoutTopLevelForms(boardText, where, (form, body) => {
    if (form.name === "zone") return body.includes(`(name "${RULE_AREA_PREFIX}`)
    if (form.name === "gr_circle") return [...holeUuids].some((u) => body.includes(`(uuid "${u}")`))
    if (form.name === "gr_poly") return [...cutoutUuids].some((u) => body.includes(`(uuid "${u}")`))
    return false
  })
  const areas = keepouts.flatMap((k) => ruleAreasOf(k).map((a) => zoneForm(a, k.polygon)))
  const forms = [...areas, ...holes.map(holeForm), ...cutouts.map(cutoutForm)]
  if (forms.length === 0) return { text: stripped.text, removed: stripped.removed, ruleAreas: 0, holes: 0, cutouts: 0 }
  const text = withTopLevelForms(stripped.text, where, forms)
  assertStillParses(text, where)
  return { text, removed: stripped.removed, ruleAreas: areas.length, holes: holes.length, cutouts: cutouts.length }
}
