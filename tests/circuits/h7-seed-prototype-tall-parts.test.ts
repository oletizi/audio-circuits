/**
 * THE h7 SEED PROTOTYPE'S PARTS TOO TALL FOR THE TOP FACE, PLACED BY INDUSTRY STANDARD PRACTICE (the owner's G332).
 *
 * circuits/h7-seed-prototype/layout/tall-parts.ts states, for each part the board depth of 8.4 (CR-SEED-BOARD-DEPTH)
 * pushes off the top face, which face it goes on, how it stands, and the region near its own circuit it is meant to sit
 * in. This holds that data to the model and the layout data it was decided from:
 *  - the set of parts is derived, not listed: every part that is not anchored, owner-placed, on a hung board or in an
 *    approved underside block, whose recorded height is above the top room or whose nominal case is (the 5 x 11
 *    electrolytics, an OPEN height);
 *  - each part's footprint is the model's, and the face is the one its height allows;
 *  - each part's region is the underside under its own page's approved zone (or with the part it serves);
 *  - the height check judges each against the underside room net of the tolerance, and REFUSES by name where the
 *    height is not on record rather than passing it.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { DESIGNATORS, PAGE_GROUPS, h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { HUNG_BOARD_ANCHORS } from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { OPEN_HEIGHTS, PART_HEIGHTS } from "../../circuits/h7-seed-prototype/layout/heights.ts"
import { MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { NOMINAL_OVER_TOP, TALL_PARTS, UNDERSIDE_REGIONS, undersideFit } from "../../circuits/h7-seed-prototype/layout/tall-parts.ts"

const TOP_ROOM = BOX.z.panelInnerFace.value - BOX.tolerance.value
const INTENT = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype/floorplan-intent.json")
const CODEC_PAGES = ["codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff"]

const model = h7SeedPrototype()
const footprintOf = (ref: string): string => {
  const c = model.components.find((k) => DESIGNATORS[k.id] === ref)
  const fp = c?.part?.footprint
  if (fp === undefined) throw new Error(`${ref} has no footprint in the model`)
  return fp
}
const pageOf = (ref: string): string => {
  const id = Object.entries(DESIGNATORS).find(([, r]) => r === ref)?.[0]
  if (id === undefined) throw new Error(`${ref} is not in DESIGNATORS`)
  const page = Object.keys(PAGE_GROUPS).filter((p) => id.startsWith(`${p}_`)).sort((a, b) => b.length - a.length)[0]
  if (page === undefined) throw new Error(`${ref} is on no page`)
  return page
}
function approvedUndersideRefs(): ReadonlySet<string> {
  const raw: unknown = JSON.parse(fs.readFileSync(INTENT, "utf8"))
  const blocks = typeof raw === "object" && raw !== null && "blocks" in raw && Array.isArray(raw.blocks) ? raw.blocks : []
  const out = new Set<string>()
  for (const b of blocks) {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || !Array.isArray(b.refs)) throw new Error("a block with no name or refs")
    if (b.name === "underside_tall" || b.name === "underside_jumpers") for (const r of b.refs) out.add(String(r))
  }
  return out
}

/** The parts G332 has to place: off the top face by their height, and not already placed by an approved rule. */
function derivedTallParts(): readonly string[] {
  const g = BOARD_GEOMETRY_SOURCE.panel
  const fixed = new Set([...g.anchors.map((a) => a.ref), ...(g.ownerPlaced ?? []).map((a) => a.ref)])
  const hung = new Set([...Object.values(HUNG_BOARD_ANCHORS).flatMap((as) => as.map((a) => a.ref)), "J13", "J15"])
  const already = approvedUndersideRefs()
  const out: string[] = []
  for (const ref of Object.values(DESIGNATORS)) {
    if (fixed.has(ref) || hung.has(ref) || already.has(ref) || CODEC_PAGES.includes(pageOf(ref)) || pageOf(ref) === "seed") continue
    const fp = footprintOf(ref)
    const recorded = PART_HEIGHTS[fp]?.above
    const nominal = NOMINAL_OVER_TOP[fp]?.nominal
    if ((recorded !== undefined && recorded > TOP_ROOM) || (recorded === undefined && nominal !== undefined && nominal > TOP_ROOM)) out.push(ref)
  }
  return out.sort()
}

test("the parts placed are exactly the ones the 8.4 board depth pushes off the top face, and they are the seventeen", () => {
  const derived = derivedTallParts()
  expect(TALL_PARTS.map((p) => p.ref).sort()).toEqual([...derived])
  expect(derived).toEqual(["C1", "C20", "C22", "C26", "C30", "C32", "C34", "C35", "C4", "C6", "C8", "J10", "J11", "J12", "J14", "J8", "J9"])
})

test("a nominal case that is over the top room is cited and its footprint's height is still OPEN (no figure is taken from it)", () => {
  for (const [fp, n] of Object.entries(NOMINAL_OVER_TOP)) {
    expect(OPEN_HEIGHTS[fp]).toBeDefined()
    expect(n.nominal).toBeGreaterThan(TOP_ROOM)
    expect(n.source).toContain("parts/")
  }
})

test("each placement carries the model's footprint, the underside, and the region of its own page or of the part it serves", () => {
  const regionOfPage: Readonly<Record<string, readonly string[]>> = {
    audio_in: ["under_audio_in"], audio_out: ["under_audio_out"], power: ["under_power", "underside_tall"], panel: ["front_left", "front_right"],
  }
  for (const p of TALL_PARTS) {
    expect(`${p.ref} ${p.footprint}`).toBe(`${p.ref} ${footprintOf(p.ref)}`)
    expect(`${p.ref} ${p.face}`).toBe(`${p.ref} bottom`)
    expect(regionOfPage[pageOf(p.ref)] ?? []).toContain(p.region)
    expect(p.practice.length).toBeGreaterThan(0)
  }
})

test("every region lies on the main board and names where it comes from", () => {
  const xs = MAIN_OUTLINE.map((q) => q.x)
  const ys = MAIN_OUTLINE.map((q) => q.y)
  for (const [name, r] of Object.entries(UNDERSIDE_REGIONS)) {
    expect(`${name} ${r.rect.xMin >= Math.min(...xs) - 1e-9 && r.rect.xMax <= Math.max(...xs) + 1e-9}`).toBe(`${name} true`)
    expect(`${name} ${r.rect.yMin >= Math.min(...ys) - 1e-9 && r.rect.yMax <= Math.max(...ys) + 1e-9}`).toBe(`${name} true`)
    expect(r.source.length).toBeGreaterThan(0)
  }
})

test("the headers fit the underside's lip-band room net of the tolerance; the electrolytics are REFUSED by name, their height not on record", () => {
  for (const p of TALL_PARTS) {
    if (p.ref.startsWith("J")) {
      const f = undersideFit(p)
      expect(f.room).toBe(BOX.rooms.lipBand.room.value - BOX.tolerance.value)
      expect(`${p.ref} fits ${f.height <= f.room}`).toBe(`${p.ref} fits true`)
    } else {
      expect(() => undersideFit(p)).toThrow(/OPEN ITEM: Capacitor_THT:CP_Radial_D5\.0mm_P2\.00mm/)
    }
  }
})

test("G332's fit, measured from the layout data: each face holds its need, and each region's overflow into a zone is stated", () => {
  const root = path.resolve(import.meta.dir, "../..")
  const run = spawnSync("bun", [path.join(root, "docs/h7-seed-prototype/g332-placement/measure.ts")], { encoding: "utf8", cwd: root })
  if (run.status !== 0) throw new Error(`the G332 measure did not run (exit ${String(run.status)}): ${run.stderr}. The fit is unchecked; this is a failure, not a skip.`)
  const out: unknown = JSON.parse(run.stdout)
  const get = (v: unknown, ...keys: readonly string[]): unknown => keys.reduce<unknown>((o, k) => {
    if (typeof o !== "object" || o === null || !(k in o)) throw new Error(`the G332 measure's output has no ${keys.join(".")}`)
    return Object.entries(o).find(([key]) => key === k)?.[1]
  }, v)
  const n = (v: unknown): number => {
    if (typeof v !== "number") throw new Error("not a number")
    return v
  }
  expect(n(get(out, "faces", "fill_percent"))).toBeLessThan(100)
  const regions = get(out, "regions")
  const zones = get(out, "zones")
  if (!Array.isArray(regions) || !Array.isArray(zones)) throw new Error("no regions or zones")
  const zoneNames = new Set(zones.map((z) => String(get(z, "zone"))))
  for (const r of regions) {
    const name = String(get(r, "region"))
    const overflow = n(get(r, "overflow"))
    // a region that IS a zone (underside_tall) holds its parts as zone members: they are counted in that zone's fill
    const want = zoneNames.has(name) ? 0 : Math.max(0, Math.round((n(get(r, "need")) - n(get(r, "free_outside_underside_zones"))) * 10) / 10)
    expect(`${name} ${overflow}`).toBe(`${name} ${want}`)
    expect(`${name} ${overflow <= n(get(r, "free"))}`).toBe(`${name} true`)
  }
  for (const z of zones) expect(`${String(get(z, "zone"))} ${n(get(z, "fill_percent")) < 100}`).toBe(`${String(get(z, "zone"))} true`)
}, 60_000)
