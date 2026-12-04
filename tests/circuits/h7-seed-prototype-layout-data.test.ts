/**
 * Plan 2, Task 3: layout B, the box and the Seed as checked data (`circuits/h7-seed-prototype/layout/`).
 *
 * The anchors carry footprint-origin poses; this test reads each footprint from disk, places its mating feature
 * (shaft axis, jack bushing face and axis, relay body, socket body) with the anchor's pose, and compares it with
 * layout B's figure as `docs/h7-platform/mechanical-and-controls.md` (MC) states it. The figures below are
 * transcribed here, independently of the anchor file, so a wrong pose cannot pass by agreeing with itself.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { componentNets } from "../../lib/model/topology.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-prototype/designators.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { HUNG_BOARDS } from "../../circuits/h7-seed-prototype/blocks/panel.ts"
import { BOX, cornerAllowances } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { ANCHORS, FOOTSWITCH_AXES, LAYOUT_B_ANCHORS, type Anchor } from "../../circuits/h7-seed-prototype/layout/anchors.ts"
import { placeLocal, placeRect, type Point, type Rect } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { readFootprintGeometry, type FootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import {
  SEED, SEED_SEATED, seatedDepthBelowUnderside, seedPinPosition, seedPlacement, seedToBox, socketPoses,
  type SocketPose,
} from "../../circuits/h7-seed-prototype/layout/seed.ts"
import { ownerSocketPose } from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE, REAR_EDGE_CLEARANCE, WALL_CLEARANCE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { REAR_EDGE_TABS } from "../../circuits/h7-seed-prototype/layout/rear-wall.ts"
import { RULE_MINIMUMS } from "../../tools/pcb/fab-standard.ts"

const TOL = 0.01
const near = (a: number, b: number, tol = TOL): boolean => Math.abs(a - b) <= tol + 1e-9

const network = h7SeedPrototype()
const idOf: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(DESIGNATORS).map(([id, ref]) => [ref, id]))
const FP_DIR = defaultFootprintDir(defaultKicadCli())

function footprintOf(ref: string): string {
  const id = idOf[ref]
  const c = network.components.find((x) => x.id === id)
  const fp = c?.part?.footprint
  if (fp === undefined) throw new Error(`${ref} (${id}) has no component or footprint in h7SeedPrototype()`)
  return fp
}

const geometryCache = new Map<string, FootprintGeometry>()
function geometryOf(ref: string): FootprintGeometry {
  const fpid = footprintOf(ref)
  const hit = geometryCache.get(fpid)
  if (hit !== undefined) return hit
  const g = readFootprintGeometry(footprintFilePath(fpid, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES))
  geometryCache.set(fpid, g)
  return g
}

function anchor(ref: string, anchors: readonly Anchor[] = ANCHORS): Anchor {
  const a = anchors.find((x) => x.ref === ref)
  if (a === undefined) throw new Error(`no anchor ${ref}`)
  return a
}

const isAxis = (ref: string): boolean => FOOTSWITCH_AXES.includes(ref)
const partAnchors = (): readonly Anchor[] => ANCHORS.filter((a) => !isAxis(a.ref))

// ---- the mating feature of each footprint, read off its F.Fab drawing ----
type Mating = "circle" | "jack" | "dc" | "centre"
const MATING: Readonly<Record<string, Mating>> = {
  "h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical": "circle",
  "Button_Switch_THT:SW_PUSH_6mm": "circle",
  "LED_THT:LED_D5.0mm": "circle",
  "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal": "jack",
  "h7_seed_prototype:BarrelJack_CUI_PJ-057AH_Horizontal": "dc",
  "Relay_THT:Relay_DPDT_Omron_G6K-2P-Y": "centre",
  "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical": "centre",
}

function localMatingPoint(ref: string): Point {
  const g = geometryOf(ref)
  const kind = MATING[footprintOf(ref)]
  const b = g.fabBounds
  const yMid = (b.yMin + b.yMax) / 2
  if (kind === "circle") {
    if (g.fabCircles.length !== 1) throw new Error(`${ref}: expected one F.Fab circle, found ${g.fabCircles.length}`)
    const c = g.fabCircles[0]
    if (c === undefined) throw new Error(`${ref}: no circle`)
    return { x: c.cx, y: c.cy }
  }
  if (kind === "jack") {
    // The body's front face: the furthest-forward vertical F.Fab edge that spans the body's full height; the
    // bushing (Ø11.4, the panel hole's size, MC:164) is the shorter rectangle ahead of it, centred on the axis.
    const full = g.fabSegments.filter((s) => near(s.x1, s.x2, 1e-6) && near(Math.min(s.y1, s.y2), b.yMin, 1e-6) && near(Math.max(s.y1, s.y2), b.yMax, 1e-6))
    return { x: Math.max(...full.map((s) => s.x1)), y: yMid }
  }
  if (kind === "dc") return { x: b.xMin, y: yMid }
  if (kind === "centre") return { x: (b.xMin + b.xMax) / 2, y: yMid }
  throw new Error(`${ref}: footprint ${footprintOf(ref)} has no mating rule in this test`)
}

const L = 0
const R = BOX.insideX.value
/** Layout B's figures (MC §4.1 lines 269-277, MC:253 for the socket bodies), and the face each part is on. */
const TABLE: Readonly<Record<string, { x: number; y: number; side: "top" | "bottom" }>> = {
  RV5: { x: 28.5, y: 22, side: "top" }, RV6: { x: 56.33, y: 22, side: "top" }, RV7: { x: 84.16, y: 22, side: "top" },
  RV8: { x: 28.5, y: 49, side: "top" }, RV9: { x: 56.33, y: 49, side: "top" }, RV10: { x: 84.16, y: 49, side: "top" },
  SW1: { x: 28.5, y: 22, side: "top" }, SW2: { x: 56.33, y: 22, side: "top" }, SW3: { x: 84.16, y: 22, side: "top" },
  SW4: { x: 28.5, y: 49, side: "top" }, SW5: { x: 56.33, y: 49, side: "top" }, SW6: { x: 84.16, y: 49, side: "top" },
  D8: { x: 42, y: 77, side: "top" }, D9: { x: 70.66, y: 77, side: "top" },
  J6: { x: L, y: 20.4, side: "bottom" }, J7: { x: L, y: 40.2, side: "bottom" }, J16: { x: L, y: 60.0, side: "bottom" },
  J4: { x: R, y: 20.4, side: "bottom" }, J5: { x: R, y: 40.2, side: "bottom" }, J3: { x: R, y: 57.0, side: "bottom" },
  K2: { x: (12.25 + 22.75) / 2, y: (1.5 + 8.5) / 2, side: "bottom" }, K1: { x: (89.91 + 100.41) / 2, y: (1.5 + 8.5) / 2, side: "bottom" },
  FSW1_AXIS: { x: 25.5, y: 77, side: "top" }, FSW2_AXIS: { x: 87.16, y: 77, side: "top" },
}

describe("layout B anchors", () => {
  test("anchors match MC §4.1", () => {
    expect(LAYOUT_B_ANCHORS.map((a) => a.ref).sort()).toEqual(Object.keys(TABLE).sort())
    for (const a of LAYOUT_B_ANCHORS) {
      const want = TABLE[a.ref]
      if (want === undefined) throw new Error(`no table row for ${a.ref}`)
      expect({ ref: a.ref, side: a.side }).toEqual({ ref: a.ref, side: want.side })
      expect(a.source.length).toBeGreaterThan(0)
      const got = isAxis(a.ref) ? { x: a.x, y: a.y } : placeLocal(a, localMatingPoint(a.ref))
      expect({ ref: a.ref, x: near(got.x, want.x), y: near(got.y, want.y), at: got }).toEqual({ ref: a.ref, x: true, y: true, at: got })
    }
  })

  test("each jack's bushing points through its wall, and the DC jack's body lies inboard", () => {
    for (const ref of ["J6", "J7", "J16", "J4", "J5"]) {
      const b = geometryOf(ref).fabBounds
      const tip = placeLocal(anchor(ref), { x: b.xMax, y: (b.yMin + b.yMax) / 2 })
      expect({ ref, outside: ref === "J4" || ref === "J5" ? tip.x > R : tip.x < L }).toEqual({ ref, outside: true })
    }
    const dc = geometryOf("J3").fabBounds
    expect(placeLocal(anchor("J3"), { x: dc.xMax, y: 0 }).x).toBeLessThan(R)
  })

  test("every anchored designator exists in DESIGNATORS and is on the physical board, or is a footswitch axis", () => {
    const hung = new Set(Object.values(HUNG_BOARDS).flat().map((id) => `panel_${id}`))
    const ids = new Set(network.components.map((c) => c.id))
    for (const a of ANCHORS) {
      if (isAxis(a.ref)) continue
      const id = idOf[a.ref]
      expect({ ref: a.ref, id: id !== undefined, onBoard: id !== undefined && ids.has(id), onMain: id !== undefined && !hung.has(id) })
        .toEqual({ ref: a.ref, id: true, onBoard: true, onMain: true })
    }
    expect([...FOOTSWITCH_AXES].sort()).toEqual(["FSW1_AXIS", "FSW2_AXIS"])
  })
})

// ---- plan-check rules, MC:283-290 ----
const sideParts = (side: "top" | "bottom"): readonly Anchor[] => partAnchors().filter((a) => a.side === side)
const bodyOf = (a: Anchor): Rect => placeRect(a, geometryOf(a.ref).fabBounds)
function gap(p: Rect, q: Rect): number {
  const dx = Math.max(0, p.xMin - q.xMax, q.xMin - p.xMax)
  const dy = Math.max(0, p.yMin - q.yMax, q.yMin - p.yMax)
  return Math.hypot(dx, dy)
}
/** Pot and button of one control position are one population Alternative (MC §4.2): only one is ever fitted. */
const POSITION_PAIRS: readonly (readonly [string, string])[] = [["RV5", "SW1"], ["RV6", "SW2"], ["RV7", "SW3"], ["RV8", "SW4"], ["RV9", "SW5"], ["RV10", "SW6"]]
const alternatives = (a: string, b: string): boolean => POSITION_PAIRS.some(([p, q]) => (p === a && q === b) || (p === b && q === a))
const KNOB_OD = 19 // MC:279, 19 mm knobs
const NUT_ACROSS_CORNERS = 13.65 / Math.cos(Math.PI / 6) // MC:393, the PBS-24-MP nut 13.65 across the flats
const centreOf = (ref: string): Point => placeLocal(anchor(ref), localMatingPoint(ref))

describe("plan-check rules hold (MC:283-290)", () => {
  test("clearance 1 between the bodies of parts on each face", () => {
    for (const side of ["top", "bottom"] as const) {
      const parts = sideParts(side)
      parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
        if (alternatives(a.ref, b.ref)) return
        const g = gap(bodyOf(a), bodyOf(b))
        expect({ pair: `${a.ref}/${b.ref}`, ok: g >= BOX.tolerance.value }).toEqual({ pair: `${a.ref}/${b.ref}`, ok: true })
      }))
    }
  })
  test("knobs at least 4 apart; knob to footswitch nut at least 10", () => {
    const knobs = ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"].map(centreOf)
    let minGap = Infinity
    knobs.forEach((p, i) => knobs.slice(i + 1).forEach((q) => { minGap = Math.min(minGap, Math.hypot(p.x - q.x, p.y - q.y) - KNOB_OD) }))
    expect(minGap).toBeGreaterThanOrEqual(4)
    let minNut = Infinity
    for (const k of knobs) for (const f of FOOTSWITCH_AXES.map((r) => anchor(r))) {
      minNut = Math.min(minNut, Math.hypot(k.x - f.x, k.y - f.y) - KNOB_OD / 2 - NUT_ACROSS_CORNERS / 2)
    }
    expect(minNut).toBeGreaterThanOrEqual(10)
    expect(near(minNut, 10.78)).toBe(true) // MC:279: "knobs 10.78 from the nearest footswitch nut"
  })
  test("relay to its jacks within 10, the jacks it switches read from the model", () => {
    for (const relay of ["K1", "K2"]) {
      const component = (ref: string) => {
        const c = network.components.find((x) => x.id === idOf[ref])
        if (c === undefined) throw new Error(`${ref} is not in the model`)
        return c
      }
      const nets = new Set(componentNets(component(relay)))
      const jacks = partAnchors().filter((a) => a.ref !== relay && /^J/.test(a.ref)).filter((a) =>
        componentNets(component(a.ref)).some((n) => nets.has(n) && !/GND/.test(n)))
      expect({ relay, switches: jacks.length > 0 }).toEqual({ relay, switches: true })
      const nearest = Math.min(...jacks.map((j) => gap(bodyOf(anchor(relay)), bodyOf(j))))
      expect({ relay, nearest: nearest <= 10 }).toEqual({ relay, nearest: true })
    }
  })
  test("LED to its footswitch within 20", () => {
    expect(Math.hypot(centreOf("D8").x - anchor("FSW1_AXIS").x, centreOf("D8").y - anchor("FSW1_AXIS").y)).toBeLessThanOrEqual(20)
    expect(Math.hypot(centreOf("D9").x - anchor("FSW2_AXIS").x, centreOf("D9").y - anchor("FSW2_AXIS").y)).toBeLessThanOrEqual(20)
  })
})

/**
 * THE POTS' TURN. The shafts are MC's (checked above); which way each pot's pin row points from its shaft is NOT MC's
 * for four of them. MC §4.1 puts the rear row's pins 16 forward of the shaft (rotation 0) and the front row's 16
 * rearward (rotation 180). docs/known-gaps.md G324, the owner's decision: RV5, RV6, RV9 and RV10 are each turned 90
 * degrees counter-clockwise seen from above (KiCad +90) about their own shaft, "so RV5's and RV6's legs lie 16 to the
 * right of their shafts and RV9's and RV10's 16 to the left; RV7 and RV8 keep layout B's poses". Transcribed here, not
 * read from the anchor file, so a turn that differs from G324 cannot pass by agreeing with itself.
 */
const LAYOUT_B_POT_ROTATION: Readonly<Record<string, 0 | 180>> = { RV5: 0, RV6: 0, RV7: 0, RV8: 180, RV9: 180, RV10: 180 }
const G324_TURNED: readonly string[] = ["RV5", "RV6", "RV9", "RV10"]
/** Each pot's pin row from its shaft after G324: every pad 16 off the shaft along this direction. */
const PIN_ROW_DIRECTION: Readonly<Record<string, Point>> = {
  RV5: { x: 1, y: 0 }, RV6: { x: 1, y: 0 }, RV7: { x: 0, y: 1 }, RV8: { x: 0, y: -1 }, RV9: { x: -1, y: 0 }, RV10: { x: -1, y: 0 },
}

describe("the pots' pin rows (MC §4.1, turned by G324)", () => {
  test("RV5, RV6, RV9 and RV10 are layout B's rotation plus a quarter turn counter-clockwise; RV7 and RV8 are layout B's", () => {
    for (const [ref, base] of Object.entries(LAYOUT_B_POT_ROTATION)) {
      const want = G324_TURNED.includes(ref) ? (base + 90) % 360 : base
      const got: number = anchor(ref).rotation
      expect({ ref, rotation: got }).toEqual({ ref, rotation: want })
    }
  })
  test("every pin lies 16 off its shaft in G324's direction, the three pins across it at 0 and 5 either side", () => {
    for (const [ref, dir] of Object.entries(PIN_ROW_DIRECTION)) {
      const shaft = centreOf(ref)
      const pads = geometryOf(ref).pads
      expect(pads.length).toBe(3)
      const across = pads.map((pad) => {
        const p = placeLocal(anchor(ref), pad)
        const along = (p.x - shaft.x) * dir.x + (p.y - shaft.y) * dir.y
        expect({ ref, pad: pad.number, along: near(along, 16) }).toEqual({ ref, pad: pad.number, along: true })
        return Math.round(((p.x - shaft.x) * dir.y - (p.y - shaft.y) * dir.x) * 100) / 100
      })
      expect({ ref, across: [...across].sort((a, b) => a - b) }).toEqual({ ref, across: [-5, 0, 5] })
    }
  })
  test("pad 2, the wiper, at the figures G324's turn gives: RV5 (44.5, 22), RV6 (72.33, 22), RV9 (40.33, 49), RV10 (68.16, 49)", () => {
    const want: Readonly<Record<string, Point>> = { RV5: { x: 44.5, y: 22 }, RV6: { x: 72.33, y: 22 }, RV9: { x: 40.33, y: 49 }, RV10: { x: 68.16, y: 49 } }
    for (const [ref, w] of Object.entries(want)) {
      const pad = geometryOf(ref).pads.find((p) => p.number === "2")
      if (pad === undefined) throw new Error(`${ref} has no pad 2`)
      const p = placeLocal(anchor(ref), pad)
      expect({ ref, x: near(p.x, w.x), y: near(p.y, w.y), at: p }).toEqual({ ref, x: true, y: true, at: p })
    }
  })
})

// ---- the Seed: handedness and seating ----
/**
 * LAYOUT B'S SOCKET POSE, A TEST FIXTURE ONLY. J1 at layout B's rear socket row (MC:253, J_MOD_A body centre
 * (56.18, 13.22), pad 1 24.13 left of it), where the Seed sat until plan 2's amendment gave its placement to the owner.
 * It is here to test the geometry on a pose whose answer MC states; production code takes `ownerSocketPose()`, and
 * nothing outside tests/ may carry this pose.
 */
const LAYOUT_B_J1_FIXTURE: SocketPose = { x: 32.05, y: 13.22, rotation: 270, side: "bottom" }
/** MC:253's two socket bodies' centres, for the fixture above: J_MOD_A rear (pins 1-20), J_MOD_B front (21-40). */
const LAYOUT_B_SOCKET_CENTRES = { J1: { x: (30.53 + 81.83) / 2, y: (11.7 + 14.74) / 2 }, J2: { x: (30.53 + 81.83) / 2, y: (26.94 + 29.98) / 2 } }
/** Every quarter turn at an arbitrary place on the underside: the geometry must not depend on layout B's. */
const OTHER_FIXTURES: readonly SocketPose[] = ([0, 90, 180, 270] as const).map((rotation) => ({ x: 61.3, y: 42.7, rotation, side: "bottom" }))

type SocketAnchors = Readonly<Record<"J1" | "J2", SocketPose>>
const socketAnchors = (j1: SocketPose): SocketAnchors => {
  const p = socketPoses(j1)
  return { J1: p.J1, J2: p.J2 }
}
/** Contract pin n's pad on the sockets: J1 pad n is pin n, J2 pad n is pin n + 20 (blocks/seed.ts). Pads from the file. */
function contractPinOnSockets(n: number, sockets: SocketAnchors): Point {
  const ref = n <= 20 ? "J1" : "J2"
  const padNumber = String(n <= 20 ? n : n - 20)
  const pad = geometryOf(ref).pads.find((p) => p.number === padNumber)
  if (pad === undefined) throw new Error(`${ref} has no pad ${padNumber}`)
  return placeLocal(sockets[ref], pad)
}
const mismatches = (sockets: SocketAnchors, j1: SocketPose): number[] => Array.from({ length: 40 }, (_, i) => i + 1).filter((n) => {
  const a = contractPinOnSockets(n, sockets)
  const b = seedPinPosition(j1, n)
  return !(near(a.x, b.x) && near(a.y, b.y))
})

describe("the Seed in its sockets", () => {
  test("J1 and J2 are not anchors: the owner placed them, and their pose is the one plan 2 Task 6b read back", () => {
    expect(ANCHORS.filter((a) => a.ref === "J1" || a.ref === "J2")).toEqual([])
    expect(ownerSocketPose()).toEqual({ x: 80.137, y: 71.983054, rotation: 90, side: "bottom" })
  })
  test("no production module carries a layout-B Seed pose: nothing under circuits/ or tools/ imports the study pose", () => {
    const root = path.resolve(import.meta.dir, "../..")
    const offenders: string[] = []
    for (const dir of ["circuits", "tools"]) {
      for (const file of fs.readdirSync(path.join(root, dir), { recursive: true, encoding: "utf8" })) {
        if (!file.endsWith(".ts")) continue
        if (fs.readFileSync(path.join(root, dir, file), "utf8").includes("layout-b-study-pose")) offenders.push(`${dir}/${file}`)
      }
    }
    expect(offenders).toEqual([])
  })
  test("contract pin 1 and pin 39 land where the Seed's own pins 1 and 39 do, plugged face-down (layout B fixture)", () => {
    const sockets = socketAnchors(LAYOUT_B_J1_FIXTURE)
    for (const n of [1, 39]) {
      const socket = contractPinOnSockets(n, sockets)
      const seed = seedPinPosition(LAYOUT_B_J1_FIXTURE, n)
      expect({ n, x: near(socket.x, seed.x), y: near(socket.y, seed.y) }).toEqual({ n, x: true, y: true })
    }
    expect(mismatches(sockets, LAYOUT_B_J1_FIXTURE)).toEqual([])
    // the derived J2 is MC:253's front row, and both sockets' bodies sit on MC's figures
    for (const ref of ["J1", "J2"] as const) {
      const got = placeLocal(sockets[ref], localMatingPoint(ref))
      const want = LAYOUT_B_SOCKET_CENTRES[ref]
      expect({ ref, x: near(got.x, want.x), y: near(got.y, want.y) }).toEqual({ ref, x: true, y: true })
    }
    expect(sockets.J2).toEqual({ x: 80.31, y: 28.46, rotation: 90, side: "bottom" })
  })
  test("every pin agrees at every quarter turn of a pose that is not layout B's", () => {
    for (const j1 of OTHER_FIXTURES) expect({ rotation: j1.rotation, bad: mismatches(socketAnchors(j1), j1) }).toEqual({ rotation: j1.rotation, bad: [] })
  })
  test("negative control: the sockets placed mirrored put pins 1 and 39 elsewhere", () => {
    const sockets = socketAnchors(LAYOUT_B_J1_FIXTURE)
    const centre = LAYOUT_B_SOCKET_CENTRES.J1.x
    const mirror = (a: SocketPose, rotation: SocketPose["rotation"]): SocketPose => ({ ...a, x: 2 * centre - a.x, rotation })
    const mirrored = { J1: mirror(sockets.J1, sockets.J2.rotation), J2: mirror(sockets.J2, sockets.J1.rotation) }
    expect(placeLocal(mirrored.J1, localMatingPoint("J1")).x).toBeCloseTo(centre, 2) // still on layout B's socket body
    const bad = mismatches(mirrored, LAYOUT_B_J1_FIXTURE)
    expect(bad).toContain(1)
    expect(bad).toContain(39)
  })
  test("a top-side socket pose is refused, not mirrored into a guess", () => {
    expect(() => socketPoses({ ...LAYOUT_B_J1_FIXTURE, side: "top" })).toThrow(/underside/)
    expect(() => seedPinPosition({ ...LAYOUT_B_J1_FIXTURE, side: "top" }, 1)).toThrow(/underside/)
  })
  test("the Seed is turned over, not mirrored: a proper rotation with its chips toward the back plate, at every quarter turn", () => {
    const det = (a: readonly (readonly number[])[]): number => {
      const [r0, r1, r2] = a
      if (r0 === undefined || r1 === undefined || r2 === undefined) throw new Error("3 x 3 expected")
      const g = (r: readonly number[], i: number): number => r[i] ?? NaN
      return g(r0, 0) * (g(r1, 1) * g(r2, 2) - g(r1, 2) * g(r2, 1)) - g(r0, 1) * (g(r1, 0) * g(r2, 2) - g(r1, 2) * g(r2, 0)) + g(r0, 2) * (g(r1, 0) * g(r2, 1) - g(r1, 1) * g(r2, 0))
    }
    for (const j1 of [LAYOUT_B_J1_FIXTURE, ...OTHER_FIXTURES]) {
      const m = seedPlacement(j1).matrix
      // box (x, y, z) is left-handed; (x, -y, z) is right-handed, so the physical motion is diag(1, -1, 1) * m.
      const p = m.map((row, i) => (i === 1 ? row.map((v) => -v) : row))
      expect({ rotation: j1.rotation, det: det(p) }).toEqual({ rotation: j1.rotation, det: 1 })
      const chipsUp = seedToBox(j1, { x: 0, y: 0, z: 1 })
      const origin = seedToBox(j1, { x: 0, y: 0, z: 0 })
      expect(chipsUp.z - origin.z).toBe(-1)
    }
  })
  test("at the layout B fixture the Seed's USB-C end faces the left wall (CR-SEED-SEED-HANDEDNESS's original result)", () => {
    const usb = SEED.usbC
    const mouth = seedToBox(LAYOUT_B_J1_FIXTURE, { x: (usb.xMin + usb.xMax) / 2, y: usb.yMin, z: usb.zMin })
    const far = seedToBox(LAYOUT_B_J1_FIXTURE, { x: SEED.board.width / 2, y: SEED.board.length, z: 0 })
    expect(mouth.x).toBeLessThan(far.x)
    expect(mouth.x).toBeLessThan(BOX.insideX.value / 2)
  })
  test("the debug header's pin box spans both pin rows and contains the header body in plan", () => {
    const { pins, body } = SEED.debugHeader
    expect(pins.xMin).toBeLessThanOrEqual(body.xMin)
    expect(pins.xMax).toBeGreaterThanOrEqual(body.xMax)
    expect(pins.zMax).toBe(SEED.tallestZ.value)
    // two rows of 1.27-pitch pins, symmetric about the body's centre line (SOL:216-220, 299-303)
    expect(pins.xMin + pins.xMax).toBeCloseTo(body.xMin + body.xMax, 1)
  })
  test("SEED_SEATED puts the Seed's PCB bottom 8.52 below the underside", () => {
    const inputs = { socketHeight: SEED_SEATED.socket.height, bore: SEED_SEATED.socket.bore, insulator: SEED.insulator, pinLength: SEED.pinLength }
    expect(inputs).toEqual({ socketHeight: 4.19, bore: 3.71, insulator: 2.54, pinLength: 8.04 })
    expect(seatedDepthBelowUnderside(inputs)).toBeCloseTo(8.52, 6)
    expect(SEED_SEATED.belowUnderside).toBeCloseTo(8.52, 6)
    expect(SEED_SEATED.proud).toBeCloseTo(1.79, 6)
    expect(SEED_SEATED.zPcbBottom).toBeCloseTo(-10.12, 6)
    for (const j1 of [LAYOUT_B_J1_FIXTURE, ...OTHER_FIXTURES]) expect(seedToBox(j1, { x: 0, y: 0, z: 0 }).z).toBeCloseTo(-10.12, 6)
    // Control: a post shorter than the bore bottoms nothing, so the insulator seats flush: 4.19 + 2.54.
    expect(seatedDepthBelowUnderside({ ...inputs, pinLength: 2.54 + 3.0 })).toBeCloseTo(6.73, 6)
  })
})

// ---- outlines ----
type Poly = readonly Point[]
function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const o = (p: Point, q: Point, r: Point): number => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x))
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b) && o(a, b, c) !== 0 && o(a, b, d) !== 0
}
function inside(poly: Poly, p: Point): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a === undefined || b === undefined) continue
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}
function samples(poly: Poly): Point[] {
  const out: Point[] = []
  for (let i = 0; i + 1 < poly.length; i++) {
    const a = poly[i]
    const b = poly[i + 1]
    if (a === undefined || b === undefined) continue
    for (let t = 0; t <= 1; t += 0.01) out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
  }
  return out
}
const c = WALL_CLEARANCE.value
const rc = REAR_EDGE_CLEARANCE.value
const X = BOX.insideX.value
const Y = BOX.insideY.value
/** The nearest the main outline may come to the rear wall at x: a rear-wall tab's y inside its span, else rc. */
const rearLimit = (x: number): number => Math.min(rc, ...REAR_EDGE_TABS.filter((t) => x >= t.xMin - 1e-9 && x <= t.xMax + 1e-9).map((t) => t.y))

describe("outlines", () => {
  test("outlines are closed, simple, and inside the box less the walls and corner allowances", () => {
    expect(c).toBe(1.5)
    expect(rc).toBe(1)
    for (const [name, poly] of [["main", MAIN_OUTLINE], ["fsw1", FSW1_OUTLINE], ["fsw2", FSW2_OUTLINE]] as const) {
      const first = poly[0]
      const last = poly[poly.length - 1]
      expect({ name, closed: first !== undefined && last !== undefined && first.x === last.x && first.y === last.y }).toEqual({ name, closed: true })
      const n = poly.length - 1
      for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue
        const [a, b, p, q] = [poly[i], poly[i + 1], poly[j], poly[j + 1]]
        if (a === undefined || b === undefined || p === undefined || q === undefined) throw new Error("short polygon")
        expect({ name, i, j, cross: segmentsCross(a, b, p, q) }).toEqual({ name, i, j, cross: false })
      }
      for (const p of samples(poly)) {
        const ok = p.x >= c - 1e-9 && p.x <= X - c + 1e-9 && p.y >= rearLimit(p.x) - 1e-9 && p.y <= Y - c + 1e-9 &&
          cornerAllowances().every((k) => !(p.x > k.xMin + 1e-9 && p.x < k.xMax - 1e-9 && p.y > k.yMin + 1e-9 && p.y < k.yMax - 1e-9))
        if (!ok) throw new Error(`${name} outline point (${p.x}, ${p.y}) is in a wall clearance or a corner allowance`)
      }
      for (const k of cornerAllowances()) expect(inside(poly, { x: (k.xMin + k.xMax) / 2, y: (k.yMin + k.yMax) / 2 })).toBe(false)
    }
    const xs = MAIN_OUTLINE.map((p) => p.x)
    const ys = MAIN_OUTLINE.map((p) => p.y)
    const tabMin = Math.min(...REAR_EDGE_TABS.map((t) => t.y))
    expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]).toEqual([c, X - c, tabMin, Y - c])
    // away from the rear-wall tabs (CR-SEED-REAR-EDGE-TABS) the rear edge is CR-SEED-REAR-EDGE's y 1.0
    const untabbed = MAIN_OUTLINE.filter((p) => p.y < c && !REAR_EDGE_TABS.some((t) => p.x >= t.xMin && p.x <= t.xMax))
    expect(untabbed.length).toBeGreaterThan(0)
    expect(untabbed.every((p) => p.y === rc)).toBe(true)
  })
  test("each hung board is MC §5's 24 x 15 rectangle at layout B's position", () => {
    const bounds = (p: Poly): number[] => [Math.min(...p.map((q) => q.x)), Math.max(...p.map((q) => q.x)), Math.min(...p.map((q) => q.y)), Math.max(...p.map((q) => q.y))]
    expect(bounds(FSW1_OUTLINE)).toEqual([13.5, 37.5, 70.5, 85.5])
    expect(bounds(FSW2_OUTLINE)).toEqual([75.16, 99.16, 70.5, 85.5])
    expect(inside(FSW1_OUTLINE, anchor("FSW1_AXIS"))).toBe(true)
    expect(inside(FSW2_OUTLINE, anchor("FSW2_AXIS"))).toBe(true)
  })
  test("the relays' copper clears the rear outline edge by the fab standard's project value", () => {
    const edge = RULE_MINIMUMS.min_copper_edge_clearance
    if (edge === undefined) throw new Error("tools/pcb/fab-standard.ts RULE_MINIMUMS has no min_copper_edge_clearance")
    expect(edge).toBe(0.5) // docs/standards/pcbway-fab-rules.md:37, project value
    // the rear edge behind the relays: away from the rear-wall tabs it is y rc
    const rearY = Math.min(...MAIN_OUTLINE.filter((p) => !REAR_EDGE_TABS.some((t) => p.x >= t.xMin && p.x <= t.xMax)).map((p) => p.y))
    let nearest = Infinity
    for (const ref of ["K1", "K2"]) for (const pad of geometryOf(ref).pads) {
      const centre = placeLocal(anchor(ref), pad)
      nearest = Math.min(nearest, centre.y - Math.max(pad.width, pad.height) / 2 - rearY)
    }
    expect(nearest).toBeGreaterThanOrEqual(edge)
    expect(nearest).toBeCloseTo(0.62, 6)
  })
  test("every anchored part's pads lie on the main board", () => {
    for (const a of partAnchors()) for (const pad of geometryOf(a.ref).pads) {
      const r = Math.max(pad.width, pad.height) / 2
      for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r]] as const) {
        const p = placeLocal(a, { x: pad.x + dx, y: pad.y + dy })
        expect({ ref: a.ref, pad: pad.number, on: inside(MAIN_OUTLINE, p) }).toEqual({ ref: a.ref, pad: pad.number, on: true })
      }
    }
  })
})

describe("the box", () => {
  test("rooms below the underside agree with the faces in the z frame (FIG-ROOM-UNDER-BOARD)", () => {
    expect(BOX.z.underside.value).toBeCloseTo(-1.6, 9)
    for (const room of Object.values(BOX.rooms)) expect(BOX.z.underside.value - room.zFloor).toBeCloseTo(room.room.value, 9)
    expect(BOX.rooms.centre.zFloor).toBeCloseTo(BOX.z.backPlateCentreFace.value, 9)
    expect(BOX.rooms.lipBand.zFloor).toBeCloseTo(BOX.z.lipTop.value, 9)
    expect(BOX.rooms.rim.zFloor).toBeCloseTo(BOX.z.rim.value, 9)
    expect((BOX.insideX.value - BOX.bossPitchX.value) / 2 + 5).toBeCloseTo(BOX.cornerAllowance.value, 9)
  })
})
