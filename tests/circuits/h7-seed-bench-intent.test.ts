/**
 * THE h7 SEED BENCH BOARD'S DRAFT PLACEMENT INTENT AGAINST THE MODEL AND THE GEOMETRY IT WAS DRAWN FROM (h7 Seed bench
 * board plan, Task 9).
 *
 * drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json lists its blocks' parts by designator and its zones as
 * fractions and edge distances, which are transcriptions; this re-derives what can be derived and fails when the file
 * and the model or the geometry drift apart:
 *  - the blocks: every model part in exactly one block, each block by the cut its note states;
 *  - the envelope: the Eurorack bounds of outline-size.ts and the west panel edge (R2);
 *  - at every candidate depth the size search can stage (80 to 406.4 in 5 mm steps, and the maximum): every zone
 *    resolves, no two zones on one face overlap, the seed zone holds the Seed's plan and its sockets' courtyards at
 *    that size's pose, and the four ground loops are in four different quadrants;
 *  - every junction group and J19 is declared on an edge its zone touches;
 *  - the decap rule: the bound caps are the rail-test caps plus R29's three, less C1 and C2 (the intent's stated cut).
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { h7SeedBench, PAGE_GROUPS } from "../../circuits/h7-seed-bench/board.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-bench/designators.ts"
import { CODEC_PATH_IDS } from "../../circuits/h7-seed-bench/manifest.ts"
import { POWER_NETS } from "../../circuits/h7-seed-bench/layout/net-classes.ts"
import { DEPTH_STEP_MM, EURORACK_MAX_DEPTH_MM, EURORACK_PANEL_SIDE_MM } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { seedPose } from "../../circuits/h7-seed-bench/layout/seed-pose.ts"
import { benchSocketPoses, socketPad } from "../../circuits/h7-seed-bench/layout/seed.ts"
import { benchSeedOutline } from "../../circuits/h7-seed-bench/layout/volumes.ts"
import { resolveIntentZones, type Bounds } from "../../tools/pcb/resolve-intent-zones.ts"
import { declaredSizeBounds, requireDeclaredSizeBounds } from "../../tools/pcb/zone-bounds.ts"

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
const CODEC = new Set(CODEC_PATH_IDS)
const EXPRESSION = ["io_jn_exp", "io_u_exp", "io_r_ref", "io_r_tip", "io_r_tip_pd", "io_r_expin", "io_r_exp_out", "io_r_det", "io_r_det_pd", "io_c_ring", "io_c_tip", "io_c_exp", "io_c_exp_out", "io_d_refblk", "io_d_rclamp"]
const RELAY_DRIVER = ["bypass_q_byp", "bypass_r_relay_en", "bypass_r_bpd"]
const SEED_SIDE = ["io_r_hwrev_top", "io_r_hwrev_bottom", "io_c_hwrev", "io_j_spare", "seed_tp_3v3_d", "seed_tp_vref_a"]
const LOOPS: Readonly<Record<string, string>> = { power_tp_gnd1: "input_path", power_tp_gnd2: "power", power_tp_gnd3: "output_path", power_tp_gnd4: "rear_io" }

/** The block each part belongs to, by the cuts the intent's block notes state. */
function expectedBlock(id: string): string {
  const page = pageOf(id)
  const loop = LOOPS[id]
  if (loop !== undefined) return loop
  if (CODEC.has(id)) return /_tp_/.test(id) ? "codec_pads" : "codec_path"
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
  expect(placed.size).toBe(319)
  expect(Object.fromEntries([...placed].sort())).toEqual(Object.fromEntries([...expected].sort()))
})

test("the codec path's surface-mount footprints are the only underside block; every other block is on the top face", () => {
  expect(BLOCKS.filter((b) => b.side === "B").map((b) => b.name)).toEqual(["codec_path"])
  expect(BLOCKS.filter((b) => b.side !== "F" && b.side !== "B")).toEqual([])
})

const BOUNDS = declaredSizeBounds(RAW, FILE)
const MIN = BOUNDS?.width.min ?? NaN

test("the envelope is the Eurorack bounds the size search steps through, with the panel on the west edge (R2) and the zones' floor", () => {
  expect(BOUNDS).toEqual({ width: { min: 236.9, max: EURORACK_MAX_DEPTH_MM }, height: { min: EURORACK_PANEL_SIDE_MM, max: EURORACK_PANEL_SIDE_MM }, panelEdge: "west" })
})

/** Every depth the size search can stage: 80 (its area bound) up in 5 mm steps, and the maximum. */
const ALL_DEPTHS: readonly number[] = [...Array.from({ length: Math.floor((EURORACK_MAX_DEPTH_MM - 80) / DEPTH_STEP_MM) + 1 }, (_, i) => 80 + i * DEPTH_STEP_MM), EURORACK_MAX_DEPTH_MM]
/** The depths the intent resolves at: at or above its declared width.min (R13). */
const DEPTHS: readonly number[] = ALL_DEPTHS.filter((w) => w >= MIN)
const H = EURORACK_PANEL_SIDE_MM

test("every candidate depth below the zones' floor is refused by name; every one at or above it resolves", () => {
  for (const w of ALL_DEPTHS) {
    const bounds = { x0: 0, y0: 0, x1: w, y1: H }
    if (w < MIN) expect(() => requireDeclaredSizeBounds(RAW, bounds, FILE, "candidate")).toThrow(/width/)
    else expect(requireDeclaredSizeBounds(RAW, bounds, FILE, "candidate")?.width.min).toBe(MIN)
  }
  expect(DEPTHS[0]).toBe(240)
})

/** A junction footprint's courtyard height (its extent along its pads, local y): the length it takes along an edge at rotation 270. */
function alongEdge(ref: string): number {
  const fp = NETWORK.components.find((c) => refOf(c.id) === ref)?.part?.footprint ?? ""
  const file = path.resolve(import.meta.dir, `../../circuits/h7-seed-bench/footprints.pretty/${fp.replace("h7_seed_bench:", "")}.kicad_mod`)
  const text = fs.readFileSync(file, "utf8")
  const m = /\(fp_rect\s*\(start (-?[\d.]+) (-?[\d.]+)\)\s*\(end (-?[\d.]+) (-?[\d.]+)\)[\s\S]*?\(layer "F\.CrtYd"\)/.exec(text)
  if (m === null) throw new Error(`${file} has no F.CrtYd rectangle`)
  return Math.abs(Number(m[4]) - Number(m[2]))
}

test("the width floor is where the controls zones first hold their four junctions along their edge at 2 mm (R13)", () => {
  const need = (refs: readonly string[]): number => refs.reduce((sum, r) => sum + alongEdge(r), 0) + 2.0 * (refs.length - 1)
  const north = need(["J27", "J28", "J29", "J33"])
  const south = need(["J30", "J31", "J32", "J34"])
  const width = (w: number, name: string): number => { const z = zoneOf(resolvedAt(w), name); return (z[2] ?? 0) - (z[0] ?? 0) }
  expect(south).toBeCloseTo(50.88, 2)
  expect(width(MIN, "controls_south")).toBeGreaterThanOrEqual(south - 0.05)
  expect(width(MIN, "controls_north")).toBeGreaterThanOrEqual(north)
  expect(width(MIN - 0.2, "controls_south")).toBeLessThan(south)
})

test("beside means within reach: seed_side within 30 of the Seed, codec_pads wholly over the codec path, the relay driver in the relays' column", () => {
  for (const w of DEPTHS) {
    const b = resolvedAt(w)
    const side = zoneOf(b, "seed_side")
    const seed = zoneOf(b, "seed")
    expect(((seed[0] ?? 0) - (side[0] ?? 0))).toBeCloseTo(30, 6)
    expect(side[2]).toBe(seed[0])
    const pads = zoneOf(b, "codec_pads")
    const codec = zoneOf(b, "codec_path")
    expect([(pads[0] ?? 0) >= (codec[0] ?? 0), (pads[2] ?? 0) <= (codec[2] ?? 0), (pads[1] ?? 0) >= (codec[1] ?? 0), (pads[3] ?? 0) <= (codec[3] ?? 0)]).toEqual([true, true, true, true])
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

test("at every candidate depth every zone resolves inside the outline and no two zones on one face overlap", () => {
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
      if (a.side !== b.side) continue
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
  const junctions = NETWORK.components.filter((c) => (c.part?.footprint ?? "").startsWith("h7_seed_bench:Junction_")).map((c) => refOf(c.id))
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

test("the decap rule binds the rail-test caps and R29's three reference bypasses, less the stated C1 and C2", () => {
  const decaps = isRecord(RAW) ? RAW["decaps"] : undefined
  const exempt = isRecord(decaps) && Array.isArray(decaps["exempt"]) ? decaps["exempt"].map(String) : []
  const rails = new Set(POWER_NETS.filter((n) => n !== "GND"))
  const R29 = ["C40", "C41", "C60"]
  const caps = NETWORK.components.filter((c) => c.kind === "capacitor")
  const bound = caps.filter((c) => {
    const nets = c.units.flatMap((u) => Object.values(u.pins)).map((p) => (p.kind === "net" ? p.net : "NC"))
    return nets.includes("GND") && nets.some((n) => rails.has(n))
  }).map((c) => refOf(c.id))
  const expectedExempt = caps.map((c) => refOf(c.id)).filter((r) => !bound.includes(r) && !R29.includes(r))
  expect([...exempt].sort()).toEqual([...expectedExempt, "C1", "C2"].sort())
})
