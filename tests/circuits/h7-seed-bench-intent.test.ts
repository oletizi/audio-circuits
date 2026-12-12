/**
 * THE h7 SEED BENCH BOARD'S DRAFT PLACEMENT INTENT AGAINST THE MODEL AND THE GEOMETRY IT WAS DRAWN FROM (h7 Seed bench
 * board plan, Task 9).
 *
 * drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json lists its blocks' parts by designator and its zones as
 * fractions and edge distances, which are transcriptions; this re-derives what can be derived and fails when the file
 * and the model or the geometry drift apart:
 *  - the blocks: every model part in exactly one block, each block by the cut its note states;
 *  - the envelope: the Eurorack bounds of outline-size.ts and the west panel edge (R2);
 *  - at every candidate depth the size search can stage (80 to 406.4 in 5 mm steps, and the maximum) at which the zones
 *    have area (140 up since G341; below it the resolver refuses by name): every zone resolves, no two zones on one face overlap, the seed zone holds the Seed's plan and its sockets' courtyards at
 *    that size's pose, and the four ground loops are in four different quadrants;
 *  - every junction group and J19 is declared on an edge its zone touches;
 *  - the decap rule: the bound caps are the rail-test caps plus R29's three, less C1 and C2 (the intent's stated cut).
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { h7SeedBench, PAGE_GROUPS } from "../../circuits/h7-seed-bench/board.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-bench/designators.ts"
import { POWER_NETS } from "../../circuits/h7-seed-bench/layout/net-classes.ts"
import { DEPTH_STEP_MM, EURORACK_MAX_DEPTH_MM, EURORACK_PANEL_SIDE_MM } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { seedPose } from "../../circuits/h7-seed-bench/layout/seed-pose.ts"
import { benchSocketPoses, socketPad } from "../../circuits/h7-seed-bench/layout/seed.ts"
import { benchSeedOutline } from "../../circuits/h7-seed-bench/layout/volumes.ts"
import { resolveIntentZones, type Bounds } from "../../tools/pcb/resolve-intent-zones.ts"
import { declaredSizeBounds, requireDeclaredSizeBounds } from "../../tools/pcb/zone-bounds.ts"
import { withRequiredRotations, zoneFindings } from "../../circuits/h7-seed-bench/layout/zone-fit.ts"
import { readBoardBodies } from "../../tools/pcb/board-bodies.ts"
import { partGapMm } from "../../circuits/h7-seed-bench/layout/part-gap.ts"

const FILE = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json")
const RAW: unknown = JSON.parse(fs.readFileSync(FILE, "utf8"))
const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)
if (!isRecord(RAW)) throw new Error(`${FILE} is not an object`)

interface Block { readonly name: string; readonly refs: readonly string[]; readonly side: string | undefined; readonly zone?: readonly number[] }
const blocksOf = (raw: unknown): readonly Block[] => {
  const list = isRecord(raw) ? raw["blocks"] : undefined
  if (!Array.isArray(list)) throw new Error("no blocks")
  return list.map((b: unknown): Block => {
    if (!isRecord(b) || typeof b["name"] !== "string" || !Array.isArray(b["refs"])) throw new Error("a block with no name or refs")
    const zone = b["zone"]
    return { name: b["name"], refs: b["refs"].map(String), side: typeof b["side"] === "string" ? b["side"] : undefined, ...(Array.isArray(zone) ? { zone: zone.map(Number) } : {}) }
  })
}
const BLOCKS = blocksOf(RAW)

// ---- the model ----
const NETWORK = h7SeedBench()
const PREFIXES = Object.keys(PAGE_GROUPS)
const pageOf = (id: string): string => PREFIXES.filter((p) => id.startsWith(`${p}_`)).sort((a, b) => b.length - a.length)[0] ?? `<no page: ${id}>`
const refOf = (id: string): string => DESIGNATORS[id] ?? `<no designator: ${id}>`
const EXPRESSION = ["io_jn_exp", "io_u_exp", "io_r_ref", "io_r_tip", "io_r_tip_pd", "io_r_expin", "io_r_exp_out", "io_r_det", "io_r_det_pd", "io_c_ring", "io_c_tip", "io_c_exp", "io_c_exp_out", "io_d_refblk", "io_d_rclamp"]
const RELAY_DRIVER = ["bypass_q_byp", "bypass_r_relay_en", "bypass_r_bpd"]
const SEED_SIDE = ["io_r_hwrev_top", "io_r_hwrev_bottom", "io_c_hwrev", "io_j_spare", "seed_tp_3v3_d", "seed_tp_vref_a"]
const LOOPS: Readonly<Record<string, string>> = { power_tp_gnd1: "input_path", power_tp_gnd2: "power", power_tp_gnd3: "output_path", power_tp_gnd4: "rear_io" }

/** The block each part belongs to, by the cuts the intent's block notes state. */
function expectedBlock(id: string): string {
  const page = pageOf(id)
  const loop = LOOPS[id]
  if (loop !== undefined) return loop
  if (EXPRESSION.includes(id) || RELAY_DRIVER.includes(id)) return "centre_west"
  if (SEED_SIDE.includes(id)) return "seed_side"
  if (id === "io_j_usb") return "usb_receptacle"
  if (page === "seed") return "seed"
  if (page === "audio_in" || /^bypass_(k_byp_in|d_bf_in|d_bz_in|jn_in_[lr])$/.test(id)) return "input_path"
  if (page === "audio_out" || /^bypass_(k_byp_out|d_bf_out|d_bz_out|jn_out_[lr])$/.test(id)) return "output_path"
  if (page === "power") return "power"
  if (page === "panel") {
    const digit = Number(/(\d)\D*$/.exec(id)?.[1])
    const north = /fsw|led/.test(id) ? digit === 1 : digit <= 3
    return north ? "controls_north" : "controls_south"
  }
  if (page === "io") return "rear_io"
  return `<no rule for ${id} on page ${page}>`
}

test("every model part is in exactly one block, the block its note's cut gives", () => {
  const placed = new Map<string, string>()
  for (const b of BLOCKS) for (const r of b.refs) {
    expect(placed.has(r) ? `${r} in ${placed.get(r)} and ${b.name}` : r).toBe(r)
    placed.set(r, b.name)
  }
  const expected = new Map(NETWORK.components.map((c) => [refOf(c.id), expectedBlock(c.id)]))
  expect(placed.size).toBe(229)
  expect(Object.fromEntries([...placed].sort())).toEqual(Object.fromEntries([...expected].sort()))
})

test("every block is on the top face: the codec path's underside block went with G343, and its test pads' block too", () => {
  expect(BLOCKS.filter((b) => b.side !== "F").map((b) => b.name)).toEqual([])
  expect(BLOCKS.map((b) => b.name).filter((n) => n.startsWith("codec"))).toEqual([])
})

const BOUNDS = declaredSizeBounds(RAW, FILE)
const MIN = BOUNDS?.width.min ?? NaN

test("the envelope is the Eurorack bounds the size search steps through, with the panel on the west edge (R2) and the parts' floor (R18; h7-seed-bench-zone-fit.test.ts re-derives it)", () => {
  expect(BOUNDS).toEqual({ width: { min: 80.48, max: EURORACK_MAX_DEPTH_MM }, height: { min: EURORACK_PANEL_SIDE_MM, max: EURORACK_PANEL_SIDE_MM }, panelEdge: "west" })
})

/** Every depth the size search can stage: 80 (its area bound) up in 5 mm steps, and the maximum. */
const ALL_DEPTHS: readonly number[] = [...Array.from({ length: Math.floor((EURORACK_MAX_DEPTH_MM - 80) / DEPTH_STEP_MM) + 1 }, (_, i) => 80 + i * DEPTH_STEP_MM), EURORACK_MAX_DEPTH_MM]
const H = EURORACK_PANEL_SIDE_MM
/**
 * Whether the intent's zones resolve at depth `w`: undefined when they do, the resolver's refusal when they do not.
 * At G315's 2 mm the declared width.min (the parts' floor, R18) was above the depth the zones first resolve at, so every
 * depth at or above it resolved. G341 lowered the parts' floor to 80.94, below the zones' own: the codec_pads zone was
 * empty or inverted below 137.3, so those depths were refused by the resolver, by name. G343 took codec_pads away (and
 * the floor to 80.48): every depth at or above the floor now resolves, and below 137.2 centre_west and seed_side overlap,
 * which zone-fit.ts's zoneFindings reports (the engine's intent_zone_overlap) rather than the resolver.
 */
function refusal(w: number): string | undefined {
  try {
    resolveIntentZones(RAW, { x0: 0, y0: 0, x1: w, y1: H }, FILE)
    return undefined
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}
/** The depths the intent resolves at: at or above its declared width.min (R18) and where its zones have area. */
const DEPTHS: readonly number[] = ALL_DEPTHS.filter((w) => w >= MIN && refusal(w) === undefined)

test("every candidate depth below the zones' floor is refused by name; every one at or above it resolves", () => {
  for (const w of ALL_DEPTHS) {
    const bounds = { x0: 0, y0: 0, x1: w, y1: H }
    if (w < MIN) expect(() => requireDeclaredSizeBounds(RAW, bounds, FILE, "candidate")).toThrow(/width/)
    else expect(requireDeclaredSizeBounds(RAW, bounds, FILE, "candidate")?.width.min).toBe(MIN)
  }
  expect(DEPTHS[0]).toBe(85)
})

const RULES_PATH = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench/placement-rules.json")
const BODIES = withRequiredRotations(readBoardBodies(path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb")), JSON.parse(fs.readFileSync(RULES_PATH, "utf8")), RULES_PATH)
const GAP = partGapMm(JSON.parse(fs.readFileSync(RULES_PATH, "utf8")), RULES_PATH)
const overlapsAt = (w: number): readonly string[] => zoneFindings(RAW, BODIES, w, GAP).filter((f) => f.includes("intent_zone_overlap"))
/** The candidate depths at which no two zones on one face overlap (the engine grades an overlap intent_zone_overlap). */
const CLEAR_DEPTHS: readonly number[] = DEPTHS.filter((w) => overlapsAt(w).length === 0)

/**
 * centre_west's east bound, a fraction of the depth, read from the committed intent (context.outline_derivation.zones):
 * 0.406 as approved under G343, 0.441 since the compact revision was promoted (G345), so not typed here.
 */
const CENTRE_WEST_X1 = ((): number => {
  const context = RAW["context"]
  const derivation = isRecord(context) ? context["outline_derivation"] : undefined
  const zones = isRecord(derivation) ? derivation["zones"] : undefined
  const zone = isRecord(zones) ? zones["centre_west"] : undefined
  const x1 = isRecord(zone) ? zone["x1"] : undefined
  if (typeof x1 !== "number") throw new Error(`${FILE}: context.outline_derivation.zones.centre_west.x1 is not a number`)
  return x1
})()
/** The depth below which centre_west (to CENTRE_WEST_X1 of the depth) runs into seed_side (from 81.5 off the east edge). */
const OVERLAP_BELOW = 81.5 / (1 - CENTRE_WEST_X1)

test("below the depth where centre_west's column meets seed_side every overlap is centre_west's, into seed_side (and at 85 the seed zone), the area codec_pads held having no width; from the next 5 mm step there is none", () => {
  for (const w of DEPTHS) {
    const found = overlapsAt(w)
    // at 85 centre_west reaches the seed zone too (0.406 x 85 = 34.5, 0.441 x 85 = 37.5, either > 85 - 51.5 = 33.5)
    if (w < OVERLAP_BELOW) expect([w, found.some((f) => f.startsWith("centre_west and seed_side overlap")), found.every((f) => f.includes("centre_west"))]).toEqual([w, true, true])
    else expect([w, found]).toEqual([w, []])
  }
  expect(CLEAR_DEPTHS[0]).toBe(Math.ceil(OVERLAP_BELOW / DEPTH_STEP_MM) * DEPTH_STEP_MM)
}, 60000)

test("beside means within reach: seed_side within 30 of the Seed, the relay driver in the relays' column", () => {
  for (const w of DEPTHS) {
    const b = resolvedAt(w)
    const side = zoneOf(b, "seed_side")
    const seed = zoneOf(b, "seed")
    expect(((seed[0] ?? 0) - (side[0] ?? 0))).toBeCloseTo(30, 6)
    expect(side[2]).toBe(seed[0])
    const west = zoneOf(b, "centre_west")
    expect([west[0], west[2]]).toEqual([zoneOf(b, "input_path")[0], zoneOf(b, "input_path")[2]])
    expect([west[0], west[2]]).toEqual([zoneOf(b, "output_path")[0], zoneOf(b, "output_path")[2]])
  }
})
const resolvedAt = (w: number): readonly Block[] => blocksOf(resolveIntentZones(RAW, { x0: 0, y0: 0, x1: w, y1: H }, FILE))
const zoneOf = (blocks: readonly Block[], name: string): readonly number[] => {
  const z = blocks.find((b) => b.name === name)?.zone
  if (z === undefined || z.length !== 4) throw new Error(`block ${name} has no resolved zone`)
  return z
}
const overlap = (a: readonly number[], b: readonly number[]): number =>
  Math.max(0, Math.min(a[2] ?? 0, b[2] ?? 0) - Math.max(a[0] ?? 0, b[0] ?? 0)) * Math.max(0, Math.min(a[3] ?? 0, b[3] ?? 0) - Math.max(a[1] ?? 0, b[1] ?? 0))

test("at every candidate depth every zone resolves inside the outline, and from 140 no two zones on one face overlap", () => {
  for (const w of DEPTHS) {
    const all = resolvedAt(w)
    // every block has a zone but J19's anchor block, whose courtyard stands past the outline by design
    expect(all.filter((b) => b.zone === undefined).map((b) => b.name)).toEqual(["usb_receptacle"])
    const blocks = all.filter((b) => b.zone !== undefined)
    for (const b of blocks) {
      const z = zoneOf(blocks, b.name)
      const inside = (z[0] ?? -1) >= 0 && (z[2] ?? Infinity) <= w + 1e-9 && (z[1] ?? -1) >= 0 && (z[3] ?? Infinity) <= H + 1e-9
      expect([w, b.name, inside]).toEqual([w, b.name, true])
    }
    for (const [i, a] of blocks.entries()) for (const b of blocks.slice(i + 1)) {
      if (a.side !== b.side || !CLEAR_DEPTHS.includes(w)) continue
      expect([w, a.name, b.name, overlap(zoneOf(blocks, a.name), zoneOf(blocks, b.name))]).toEqual([w, a.name, b.name, 0])
    }
  }
})

test("at every candidate depth the seed zone holds the Seed's plan and its sockets' courtyards (1.77 round the pins)", () => {
  for (const w of DEPTHS) {
    const z = zoneOf(resolvedAt(w), "seed")
    const pair = benchSocketPoses(seedPose(w, H))
    const pts = [1, 20].flatMap((n) => [socketPad(pair.J1, n), socketPad(pair.J2, n)])
    const yard = 1.77
    const box = { x0: Math.min(...pts.map((p) => p.x - yard)), y0: Math.min(...pts.map((p) => p.y - yard)), x1: Math.max(...pts.map((p) => p.x + yard)), y1: Math.max(...pts.map((p) => p.y + yard)) }
    const seed = benchSeedOutline(pair.J1).polygon
    // the Seed's own plan is inside the zone; the socket courtyards are inside it but for the engine's 0.5 zone tolerance
    expect(seed.every((p) => p.x >= (z[0] ?? 0) && p.x <= (z[2] ?? 0) && p.y >= (z[1] ?? 0) && p.y <= (z[3] ?? 0))).toBe(true)
    expect([box.x0 - (z[0] ?? 0) >= -0.5, (z[2] ?? 0) - box.x1 >= -0.5, box.y0 - (z[1] ?? 0) >= -0.5, (z[3] ?? 0) - box.y1 >= -0.5]).toEqual([true, true, true, true])
    // and exceeds them by less than a millimetre on every side, so it reserves the Seed and no more
    expect([(box.x0 - (z[0] ?? 0)) < 1, (box.y0 - (z[1] ?? 0)) < 1, ((z[3] ?? 0) - box.y1) < 1]).toEqual([true, true, true])
  }
})

test("at every candidate depth the four ground loops are in four different quadrants", () => {
  for (const w of DEPTHS) {
    const blocks = resolvedAt(w)
    const quadrants = Object.values(LOOPS).map((name) => {
      const z = zoneOf(blocks, name)
      const west = (z[2] ?? Infinity) <= w / 2
      const east = (z[0] ?? -1) >= w / 2
      const north = (z[3] ?? Infinity) <= H / 2
      const south = (z[1] ?? -1) >= H / 2
      return (west || east) && (north || south) ? `${north ? "n" : "s"}${west ? "w" : "e"}` : `<${name} spans a midline at ${w}>`
    })
    expect(quadrants.sort()).toEqual(["ne", "nw", "se", "sw"])
  }
})

test("every junction group and J19 is declared on an edge that its block's zone touches, at every candidate depth", () => {
  const connectors = isRecord(RAW) && Array.isArray(RAW["edge_connectors"]) ? RAW["edge_connectors"] : []
  const declared = new Map(connectors.map((c: unknown): [string, string] => (isRecord(c) ? [String(c["ref"]), String(c["edge"])] : ["", ""])))
  // The library and name halves are compared apart: a `<Library>:<Name>` literal of a part prefix would be read as a
  // footprint name by tests/kicad/footprint-names.test.ts's sweep, and a prefix resolves to no footprint.
  const isJunction = (footprint: string): boolean => {
    const [library, name] = footprint.split(":")
    return library === "h7_seed_bench" && (name ?? "").startsWith("Junction_")
  }
  const junctions = NETWORK.components.filter((c) => isJunction(c.part?.footprint ?? "")).map((c) => refOf(c.id))
  expect([...declared.keys()].sort()).toEqual([...junctions, "J19"].sort())
  for (const w of DEPTHS) {
    const blocks = resolvedAt(w)
    for (const [ref, edge] of declared) {
      if (ref === "J19") continue // the anchor in its zone-less block; tests/circuits/h7-seed-bench-usb.test.ts holds its pose
      const block = blocks.find((b) => b.refs.includes(ref))
      const z = zoneOf(blocks, block?.name ?? `<${ref} in no block>`)
      const touches = { west: z[0] === 0, north: z[1] === 0, east: Math.abs((z[2] ?? 0) - w) < 1e-9, south: Math.abs((z[3] ?? 0) - H) < 1e-9 }[edge]
      expect([w, ref, edge, touches]).toEqual([w, ref, edge, true])
    }
  }
})

test("the decap rule binds every rail-test cap and exempts every other: C1 and C2 bound since G343 (R37g), R29's bypasses gone with the codec", () => {
  const decaps = isRecord(RAW) ? RAW["decaps"] : undefined
  const exempt = isRecord(decaps) && Array.isArray(decaps["exempt"]) ? decaps["exempt"].map(String) : []
  const rails = new Set(POWER_NETS.filter((n) => n !== "GND"))
  const caps = NETWORK.components.filter((c) => c.kind === "capacitor")
  const bound = caps.filter((c) => {
    const nets = c.units.flatMap((u) => Object.values(u.pins)).map((p) => (p.kind === "net" ? p.net : "NC"))
    return nets.includes("GND") && nets.some((n) => rails.has(n))
  }).map((c) => refOf(c.id))
  const expectedExempt = caps.map((c) => refOf(c.id)).filter((r) => !bound.includes(r))
  expect([...exempt].sort()).toEqual([...expectedExempt].sort())
  expect([...bound].sort()).toEqual(["C1", "C19", "C2", "C20", "C21", "C22", "C3", "C31", "C32", "C33", "C34", "C4", "C5", "C7", "C8", "C85", "C86"])
})
