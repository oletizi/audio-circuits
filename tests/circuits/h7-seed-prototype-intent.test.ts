/**
 * THE h7 SEED PROTOTYPE'S OWNER-APPROVED PLACEMENT INTENT AGAINST THE MODEL IT WAS DRAWN FROM (plan 2 Task 7).
 *
 * drafted/h7-seed-prototype/h7-seed-prototype/floorplan-intent.json lists its blocks' parts by designator and its
 * zones as fractions, which are transcriptions; this re-derives each from the circuit model and the layout data and
 * fails when the file and the model drift apart:
 *  - the blocks: each page of the model (board.ts PAGE_GROUPS), less the anchored and owner-placed parts
 *    (enclosure_anchors, seed), the parts too tall for the top face (underside_tall), the six codec pages folded
 *    into codec_path, and the hung-board parts left out;
 *  - the seed zone: the Seed's own volumes at the owner's pose, which it must contain (R23, as amended by G325: no
 *    USB plug space) and exceed by no more than the engine's 0.5 zone tolerance;
 *  - no two zones on one face overlap, which the engine would report as an intent that cannot be satisfied;
 *  - the decap rule's bound caps: the supply decoupling caps, plus ruling R29's three reference-pin bypasses, whose
 *    pin and net facts are read from the board's own netlist;
 *  - the fit figures the intent and the rules quote: docs/h7-seed-prototype/intent-area/measure.ts is run and the
 *    quoted figures must be its output at the policy's placer clearance (Task 7 re-review N1).
 */
import { test, expect } from "bun:test"
import { pausedBoxTest } from "../support/box-paused.ts"
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { DESIGNATORS, PAGE_GROUPS, h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { POWER_NETS } from "../../circuits/h7-seed-prototype/layout/net-classes.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { PART_HEIGHTS } from "../../circuits/h7-seed-prototype/layout/heights.ts"
import { MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { OWNER_SEED_VOLUMES } from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { HUNG_BOARD_ANCHORS } from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype")
const BOARD_TEXT = fs.readFileSync(path.join(DIR, "h7-seed-prototype.kicad_pcb"), "utf8")

interface Block { readonly name: string; readonly refs: readonly string[]; readonly side: string | undefined }
interface Intent { readonly blocks: readonly Block[]; readonly zones: Readonly<Record<string, readonly number[]>> }

function readIntent(): Intent {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(DIR, "floorplan-intent.json"), "utf8"))
  if (typeof raw !== "object" || raw === null || !("blocks" in raw) || !Array.isArray(raw.blocks) || !("context" in raw)) throw new Error("floorplan-intent.json: no blocks or context")
  const blocks = raw.blocks.map((b: unknown): Block => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("refs" in b) || typeof b.name !== "string" || !Array.isArray(b.refs)) throw new Error("a block with no name or refs")
    const side = "side" in b && typeof b.side === "string" ? b.side : undefined
    return { name: b.name, refs: b.refs.map(String), side }
  })
  const context = raw.context
  const derivation = typeof context === "object" && context !== null && "outline_derivation" in context ? context.outline_derivation : undefined
  const zones = typeof derivation === "object" && derivation !== null && "zones" in derivation ? derivation.zones : undefined
  if (typeof zones !== "object" || zones === null) throw new Error("floorplan-intent.json: no context.outline_derivation.zones")
  const out: Record<string, readonly number[]> = {}
  for (const [k, v] of Object.entries(zones)) {
    if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === "number")) throw new Error(`zone ${k} is not four numbers`)
    out[k] = v.map(Number)
  }
  return { blocks, zones: out }
}

const BOARD_FOOTPRINTS = parseSexpr(BOARD_TEXT).nodes.filter((n) => n.name === "footprint")
const refOf = (fp: (typeof BOARD_FOOTPRINTS)[number]): string | undefined => fp.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")?.atoms[1]
const footprintOf = (() => {
  const map = new Map<string, string>()
  for (const fp of BOARD_FOOTPRINTS) {
    const ref = refOf(fp)
    if (ref !== undefined) map.set(ref, fp.atoms[0] ?? "")
  }
  return map
})()
/** The board's own netlist: every net's pins as "REF.pad", read from the pads of the committed .kicad_pcb. */
const boardNetPins = (() => {
  const map = new Map<string, string[]>()
  for (const fp of BOARD_FOOTPRINTS) {
    const ref = refOf(fp)
    if (ref === undefined) continue
    for (const pad of fp.nodes.filter((n) => n.name === "pad")) {
      const net = pad.nodes.find((n) => n.name === "net")?.atoms.at(-1)
      if (net !== undefined) map.set(net, [...(map.get(net) ?? []), `${ref}.${pad.atoms[0] ?? ""}`])
    }
  }
  return map
})()
const boardNetsOf = (ref: string): readonly string[] => [...boardNetPins].filter(([, pins]) => pins.some((p) => p.startsWith(`${ref}.`))).map(([net]) => net)
/**
 * Ruling R29 (decisions.md CR-SEED-REFERENCE-PIN-BYPASS): the caps bound to their IC under the decap rule although
 * they are on a reference pin and not a supply rail, each with the one IC pin its net reaches.
 */
const REFERENCE_PIN_BYPASSES: Readonly<Record<string, string>> = { C40: "U8.21", C41: "U8.21", C60: "U15.6" }
/** Ruling R29: the reference bypasses that stay exempt, their nodes touching resistors only. */
const RESISTOR_NODE_BYPASSES = ["C6", "C35"]

/** The top face's room for a part body: the panel's inner face less the 1 mm tolerance (placement-rules.json faces). */
const TOP_ROOM = BOX.z.panelInnerFace.value - BOX.tolerance.value
const CODEC_PAGES = ["codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff"]
/** Ruling R28: the hand-set jumper headers go on the underside, which the removable back plate exposes. */
const UNDERSIDE_JUMPERS = ["J20", "J21"]

/**
 * A part's recorded height above its face, or undefined when heights.ts has none for its footprint (open or absent).
 * An undefined height is NEVER read as fitting the top face: derivedBlocks files such a part under NOT_ON_RECORD
 * (unless its block is underside-only, codec_path or underside_jumpers, where the top room does not apply), so the block
 * comparison fails naming it, and the test below lists every such part by name.
 */
const heightOf = (ref: string): number | undefined => PART_HEIGHTS[footprintOf.get(ref) ?? ""]?.above
const NOT_ON_RECORD = "(height not on record)"

function derivedBlocks(): ReadonlyMap<string, readonly string[]> {
  const g = BOARD_GEOMETRY_SOURCE.panel
  const fixed = new Set([...g.anchors.map((a) => a.ref), ...(g.ownerPlaced ?? []).map((a) => a.ref)])
  const hung = new Set([...Object.values(HUNG_BOARD_ANCHORS).flatMap((as) => as.map((a) => a.ref)), "J13", "J15"])
  const out = new Map<string, string[]>()
  const add = (b: string, r: string) => out.set(b, [...(out.get(b) ?? []), r])
  for (const [id, ref] of Object.entries(DESIGNATORS)) {
    const page = Object.keys(PAGE_GROUPS).filter((p) => id.startsWith(`${p}_`)).sort((a, b) => b.length - a.length)[0]
    if (page === undefined) throw new Error(`${id} is on no page`)
    if (hung.has(ref)) continue
    if (page === "seed") add("seed", ref)
    else if (fixed.has(ref)) add("enclosure_anchors", ref)
    else if ((heightOf(ref) ?? NaN) > TOP_ROOM) add("underside_tall", ref)
    else if (CODEC_PAGES.includes(page)) add("codec_path", ref)
    else if (UNDERSIDE_JUMPERS.includes(ref)) add("underside_jumpers", ref)
    // a part that could go on the top face with no recorded height is not assumed to fit it
    else if (heightOf(ref) === undefined) add(NOT_ON_RECORD, ref)
    else add(page, ref)
  }
  return out
}

pausedBoxTest("every block of the intent is the model's page less the stated cuts, part for part", () => {
  const intent = readIntent()
  const derived = derivedBlocks()
  expect(new Set(intent.blocks.map((b) => b.name))).toEqual(new Set(derived.keys()))
  for (const b of intent.blocks) expect([...b.refs].sort()).toEqual([...(derived.get(b.name) ?? [])].sort())
  const all = intent.blocks.flatMap((b) => b.refs)
  expect(new Set(all).size).toBe(all.length)
})

test("J13 and J15 are on the hung boards and in no main-board block", () => {
  const all = readIntent().blocks.flatMap((b) => b.refs)
  for (const ref of ["J13", "J15", "SW7", "SW8"]) expect(all).not.toContain(ref)
})

test("the jumper headers J20 and J21 are on the underside (R28)", () => {
  const b = readIntent().blocks.find((x) => x.refs.includes("J20"))
  expect(b?.name).toBe("underside_jumpers")
  expect(b?.side).toBe("B")
  expect(b?.refs).toContain("J21")
})

pausedBoxTest("every part too tall for the top face is in an underside block", () => {
  const intent = readIntent()
  for (const b of intent.blocks) {
    for (const ref of b.refs) {
      const h = heightOf(ref)
      if (h !== undefined && h > TOP_ROOM && b.name !== "enclosure_anchors") expect(`${ref} ${b.side}`).toBe(`${ref} B`)
    }
  }
})

pausedBoxTest("no placed part is judged on a height that is not on record: each one is named (heights.ts OPEN_HEIGHTS)", () => {
  // A part whose footprint has no PART_HEIGHTS entry cannot be said to fit the top face's room; it is reported here by
  // name and footprint, and the check stays failing until its data sheet is read (CR-SEED-BOARD-DEPTH, R38).
  const unrecorded = readIntent().blocks.filter((b) => b.name !== "enclosure_anchors" && b.name !== "seed" && b.side !== "B")
    .flatMap((b) => b.refs.filter((r) => heightOf(r) === undefined).map((r) => `${r} (${footprintOf.get(r) ?? "no footprint on the board"}, block ${b.name})`))
  expect(unrecorded).toEqual([])
})

const X0 = Math.min(...MAIN_OUTLINE.map((p) => p.x))
const X1 = Math.max(...MAIN_OUTLINE.map((p) => p.x))
const Y0 = Math.min(...MAIN_OUTLINE.map((p) => p.y))
const Y1 = Math.max(...MAIN_OUTLINE.map((p) => p.y))
const resolve = (f: readonly number[]): readonly [number, number, number, number] => [
  X0 + (f[0] ?? NaN) * (X1 - X0), Y0 + (f[1] ?? NaN) * (Y1 - Y0), X0 + (f[2] ?? NaN) * (X1 - X0), Y0 + (f[3] ?? NaN) * (Y1 - Y0),
]

pausedBoxTest("the seed zone holds the Seed's own volumes, and exceeds them by less than the zone tolerance (no USB plug space, G325)", () => {
  const seedPts = OWNER_SEED_VOLUMES.flatMap((v) => v.polygon)
  const want = [
    Math.min(...seedPts.map((p) => p.x)),
    Math.min(...seedPts.map((p) => p.y)),
    Math.max(...seedPts.map((p) => p.x)),
    Math.max(...seedPts.map((p) => p.y)),
  ]
  const zone = readIntent().zones["seed"]
  if (zone === undefined) throw new Error("no seed zone")
  const got = resolve(zone)
  expect(got[0]).toBeLessThanOrEqual(want[0] ?? NaN)
  expect(got[1]).toBeLessThanOrEqual(want[1] ?? NaN)
  expect(got[2]).toBeGreaterThanOrEqual(want[2] ?? NaN)
  expect(got[3]).toBeGreaterThanOrEqual(want[3] ?? NaN)
  for (let i = 0; i < 4; i++) expect(Math.abs((got[i] ?? NaN) - (want[i] ?? NaN))).toBeLessThan(0.5)
})

test("the decap rule binds exactly the caps between GND and a Power-class supply rail; every other placed cap is exempt", () => {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(DIR, "floorplan-intent.json"), "utf8"))
  const decaps = typeof raw === "object" && raw !== null && "decaps" in raw ? raw.decaps : undefined
  const exempt = typeof decaps === "object" && decaps !== null && "exempt" in decaps && Array.isArray(decaps.exempt) ? decaps.exempt.map(String) : undefined
  if (exempt === undefined) throw new Error("floorplan-intent.json: no decaps.exempt list")
  const placed = new Set(readIntent().blocks.filter((b) => b.name !== "seed" && b.name !== "enclosure_anchors").flatMap((b) => b.refs))
  const rails = new Set(POWER_NETS.filter((n) => n !== "GND"))
  const want: string[] = []
  for (const c of h7SeedPrototype().components.filter((k) => k.kind === "capacitor")) {
    const ref = DESIGNATORS[c.id]
    if (ref === undefined || !placed.has(ref)) continue
    const nets = c.units.flatMap((u) => Object.values(u.pins)).flatMap((p) => (p.kind === "net" ? [p.net] : []))
    const other = nets.filter((n) => n !== "GND")
    const decoupling = nets.includes("GND") && other.length === 1 && rails.has(other[0] ?? "")
    if (!decoupling && !(ref in REFERENCE_PIN_BYPASSES)) want.push(ref)
  }
  expect([...exempt].sort()).toEqual(want.sort())
  for (const ref of ["C26", "C30", "C78", "C79", "C80", "C87", ...RESISTOR_NODE_BYPASSES]) expect(exempt).toContain(ref)
  for (const ref of Object.keys(REFERENCE_PIN_BYPASSES)) expect(exempt).not.toContain(ref)
})

test("R29's facts on the board's own netlist: C40, C41 and C60 sit between GND and one pin of their IC; C6 and C35 touch only resistors", () => {
  const offGround = (ref: string): string => {
    const nets = boardNetsOf(ref)
    const other = nets.filter((n) => n !== "/GND")
    expect(`${ref}: ${nets.length} nets, ${other.length} off ground`).toBe(`${ref}: 2 nets, 1 off ground`)
    return other[0] ?? ""
  }
  const notCaps = (net: string): readonly string[] => (boardNetPins.get(net) ?? []).filter((p) => !/^C\d+\./.test(p))
  for (const [ref, pin] of Object.entries(REFERENCE_PIN_BYPASSES)) expect(`${ref}: ${notCaps(offGround(ref)).join(" ")}`).toBe(`${ref}: ${pin}`)
  for (const ref of RESISTOR_NODE_BYPASSES) {
    const pins = notCaps(offGround(ref))
    expect(pins.length).toBeGreaterThan(0)
    for (const p of pins) expect(`${ref}: ${p}`).toMatch(/^C\d+: R\d+\./)
  }
})

pausedBoxTest("the fit figures the intent and the rules quote are the area measure's output at the policy's placer clearance", () => {
  const root = path.resolve(import.meta.dir, "../..")
  const run = spawnSync("bun", [path.join(root, "docs/h7-seed-prototype/intent-area/measure.ts")], { encoding: "utf8", cwd: root })
  if (run.status !== 0) throw new Error(`the area measure did not run (exit ${String(run.status)}): ${run.stderr}. The quoted fit figures are unchecked; this is a failure, not a skip.`)
  const out: unknown = JSON.parse(run.stdout)
  const field = (v: unknown, key: string): unknown => {
    if (typeof v !== "object" || v === null || !(key in v)) throw new Error(`the area measure's output has no ${key}`)
    return Object.entries(v).find(([k]) => k === key)?.[1]
  }
  const num = (v: unknown, key: string): number => {
    const n = field(v, key)
    if (typeof n !== "number") throw new Error(`the area measure's ${key} is not a number`)
    return n
  }
  const text = (file: string, keys: readonly string[]): string => {
    let v: unknown = JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8"))
    for (const k of keys) v = field(v, k)
    if (typeof v !== "string") throw new Error(`${file} ${keys.join(".")} is not text`)
    return v
  }
  const fmt = (n: number): string => n.toLocaleString("en-US")
  const clearance = num(out, "placer_clearance")
  expect(clearance).toBeGreaterThan(0)
  const at = (s: number): unknown => field(field(field(out, "by_spacing"), String(s)), "summary")
  const placer = at(clearance)
  const touching = at(0)
  const fit = text("floorplan-intent.json", ["context", "fit"])
  const cost = text("placement-rules.json", ["separation", "part_to_part", "measured_cost"])
  for (const prose of [fit, cost]) {
    expect(prose).toContain(`--clearance ${String(clearance)}`)
    expect(prose).toContain(`${fmt(num(placer, "need"))} mm2`)
    expect(prose).toContain(`${fmt(num(placer, "free"))} free`)
    expect(prose).toContain(`${String(num(placer, "fill_percent"))}% fill`)
    expect(prose).toContain(`${String(num(placer, "fill_pot_room_open_percent"))}% with the room under the pots`)
    expect(prose).toContain(`${String(num(placer, "fill_pot_and_seed_room_open_percent"))}% with the under-Seed room too`)
    expect(prose).toContain(`${fmt(num(touching, "need"))} against ${fmt(num(touching, "free"))}, ${String(num(touching, "fill_percent"))}%`)
    expect(prose).toContain("usable by no known part")
  }
  expect(fit).toContain(`adds ${fmt(num(placer, "pot_room"))}`)
  expect(fit).toContain(`adds ${fmt(num(placer, "seed_room"))}`)
}, 120_000)

test("no two zones on one face overlap", () => {
  const intent = readIntent()
  const zoned = intent.blocks.flatMap((b) => {
    const z = intent.zones[b.name]
    return z === undefined ? [] : [{ name: b.name, side: b.side, rect: resolve(z) }]
  })
  for (const [i, a] of zoned.entries()) {
    for (const b of zoned.slice(i + 1)) {
      if (a.side !== undefined && b.side !== undefined && a.side !== b.side) continue
      const w = Math.min(a.rect[2], b.rect[2]) - Math.max(a.rect[0], b.rect[0])
      const h = Math.min(a.rect[3], b.rect[3]) - Math.max(a.rect[1], b.rect[1])
      expect(`${a.name}/${b.name} ${w > 1e-6 && h > 1e-6 ? "overlap" : "apart"}`).toBe(`${a.name}/${b.name} apart`)
    }
  }
})
