/**
 * Plan 2, Task 4: mechanical facts from data sheets, and the rulings they force (`circuits/h7-seed-prototype/layout/`
 * heights.ts, clearances.ts, footswitch.ts, rear-wall.ts, sources.ts).
 *
 * Every figure the layout is later checked against comes from a document in `FETCHED_DOCUMENTS`. A figure whose
 * document could not be fetched is an OPEN item: it is reported here with `test.todo`, named, and never passes on a
 * guessed value. The conflicts this task found and may not resolve itself (a jack or a board edge would have to move,
 * which is the owner's call) are asserted as EXPECTED CONFLICT tests carrying their figures, so they stay visible and
 * fail loudly if the geometry changes under them.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintFilePath, isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-prototype/designators.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { ANCHORS, LAYOUT_B_ANCHORS, type Anchor } from "../../circuits/h7-seed-prototype/layout/anchors.ts"
import { placeLocal, placeRect, type Point, type Rect } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { readFootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { SEED, SEED_SEATED, seedPinPosition, seedToBox, type SocketPose } from "../../circuits/h7-seed-prototype/layout/seed.ts"
import { MAIN_OUTLINE, REAR_EDGE_CLEARANCE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import { FETCHED_DOCUMENTS, citedDocuments } from "../../circuits/h7-seed-prototype/layout/sources.ts"
import { LEAD_TRIM, OPEN_HEIGHTS, PART_HEIGHTS, heightOf } from "../../circuits/h7-seed-prototype/layout/heights.ts"
import { BOARD_KEEPOUTS, FIXED_VOLUMES, NMJ6_REAR_TAB, seedVolumes, straightUsbPlugVolume, type MechanicalVolume } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { REAR_EDGE_TABS, REAR_WALL_ANCHORS, REAR_WALL_BODIES } from "../../circuits/h7-seed-prototype/layout/rear-wall.ts"
import {
  ACTUATORS, BUILDS, CHOSEN_BUILD, COLLAR_ALLOWANCE, SCREW, SWITCHES, restGap, restGapWindow, STANDOFF_POSITIONS,
} from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { RULE_MINIMUMS } from "../../tools/pcb/fab-standard.ts"

const network = h7SeedPrototype()
const FP_DIR = defaultFootprintDir(defaultKicadCli())
const idOf: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(DESIGNATORS).map(([id, ref]) => [ref, id]))
const footprintOf = (ref: string): string => {
  const fp = network.components.find((c) => c.id === idOf[ref])?.part?.footprint
  if (fp === undefined) throw new Error(`${ref} has no footprint in h7SeedPrototype()`)
  return fp
}
const geometry = (ref: string) => readFootprintGeometry(footprintFilePath(footprintOf(ref), FP_DIR, PROJECT_FOOTPRINT_LIBRARIES))
const anchor = (ref: string, list: readonly Anchor[] = ANCHORS): Anchor => {
  const a = list.find((x) => x.ref === ref)
  if (a === undefined) throw new Error(`no anchor ${ref}`)
  return a
}
/**
 * LAYOUT B'S SOCKET POSE, A TEST FIXTURE ONLY: J1 where the Seed sat until plan 2's amendment gave its placement to
 * the owner (MC:253). The Seed's volumes are functions of the pose; this fixture tests their geometry on a pose whose
 * figures CR-SEED-PLUG-VOLUMES records. Production code takes `ownerSocketPose()`, and no pose but the owner's is ever
 * the Seed's outside tests/.
 */
const LAYOUT_B_J1_FIXTURE: SocketPose = { x: 32.05, y: 13.22, rotation: 270, side: "bottom" }
/** A pose that is not layout B's, so the volumes are seen to follow the sockets. */
const TURNED_FIXTURE: SocketPose = { x: 70.4, y: 30.1, rotation: 0, side: "bottom" }
const VOLUMES: readonly MechanicalVolume[] = [...FIXED_VOLUMES, ...seedVolumes(LAYOUT_B_J1_FIXTURE)]
const volume = (name: string, list: readonly MechanicalVolume[] = VOLUMES): MechanicalVolume => {
  const v = list.find((x) => x.name === name)
  if (v === undefined) throw new Error(`no volume ${name}`)
  return v
}
const bounds = (poly: readonly Point[]): Rect => ({
  xMin: Math.min(...poly.map((p) => p.x)), xMax: Math.max(...poly.map((p) => p.x)),
  yMin: Math.min(...poly.map((p) => p.y)), yMax: Math.max(...poly.map((p) => p.y)),
})
const planGap = (p: Rect, q: Rect): number =>
  Math.hypot(Math.max(0, p.xMin - q.xMax, q.xMin - p.xMax), Math.max(0, p.yMin - q.yMax, q.yMin - p.yMax))
/** Every pad and every non-plated hole of a footprint, read from its file: centre and extent in its own frame. */
function padsAndHoles(ref: string): readonly { x: number; y: number; w: number; h: number }[] {
  const root = parseSexpr(fs.readFileSync(footprintFilePath(footprintOf(ref), FP_DIR, PROJECT_FOOTPRINT_LIBRARIES), "utf8"))
  return children(root, "pad").map((p) => {
    const at = child(p, "at")
    const size = child(p, "size")
    const n = (node: typeof at, i: number): number => {
      const v = Number(node?.atoms[i])
      if (!Number.isFinite(v)) throw new Error(`${ref}: a pad has no number at position ${i}`)
      return v
    }
    const angle = Number(at?.atoms[2] ?? 0)
    const quarter = Math.round(angle / 90) % 2 !== 0
    const w = n(size, 0)
    const h = n(size, 1)
    return { x: n(at, 0), y: n(at, 1), w: quarter ? h : w, h: quarter ? w : h }
  })
}
function insidePoly(poly: readonly Point[], p: Point): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a === undefined || b === undefined) continue
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}
const overlap = (a0: number, a1: number, b0: number, b1: number): number => Math.min(a1, b1) - Math.max(a0, b0)
const near = (a: number, b: number, tol = 0.005): boolean => Math.abs(a - b) <= tol

// The THT footprints on the board. The model holds every part with a footprint (population.ts); the parts the
// Seed-default configuration leaves off are the codec path's, all surface mount, so every THT footprint is fitted
// in some build.
const THT_FOOTPRINTS = [...new Set(network.components.flatMap((c) => {
  const fp = c.part?.footprint
  return fp !== undefined && isThroughHole(fp, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES) ? [fp] : []
}))].sort()

describe("part heights (heights.ts)", () => {
  test("every fitted footprint has a height", () => {
    const missing = THT_FOOTPRINTS.filter((fp) => PART_HEIGHTS[fp] === undefined && OPEN_HEIGHTS[fp] === undefined)
    expect(missing).toEqual([])
    const stale = [...Object.keys(PART_HEIGHTS), ...Object.keys(OPEN_HEIGHTS)].filter((fp) => !THT_FOOTPRINTS.includes(fp))
    expect(stale).toEqual([])
    for (const [fp, h] of Object.entries(PART_HEIGHTS)) {
      expect({ fp, open: OPEN_HEIGHTS[fp] !== undefined }).toEqual({ fp, open: false })
      expect({ fp, above: h.above > 0, below: h.below >= 0 && h.below <= LEAD_TRIM.general.value }).toEqual({ fp, above: true, below: true })
    }
  })
  test("heightOf refuses each open footprint by name, with what would settle it, and refuses an unknown one", () => {
    expect(Object.keys(OPEN_HEIGHTS).sort()).toEqual([
      "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm",
      "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal",
    ])
    for (const fp of Object.keys(OPEN_HEIGHTS)) {
      expect(() => heightOf(fp)).toThrow(`OPEN ITEM: ${fp}`)
      expect(() => heightOf(fp)).toThrow("move it into PART_HEIGHTS")
    }
    expect(() => heightOf("Nowhere:Nothing")).toThrow("no height recorded")
    for (const fp of THT_FOOTPRINTS.filter((f) => OPEN_HEIGHTS[f] === undefined)) expect(heightOf(fp)).toBe(PART_HEIGHTS[fp])
  })

  test("the 5 x 11 electrolytics stand at most 12.0 upright, from both makers' sheets (L +1.0 max at D 5)", () => {
    const h = PART_HEIGHTS["Capacitor_THT:CP_Radial_D5.0mm_P2.00mm"]
    expect(h?.above).toBe(12.0)
    expect(h?.below).toBe(LEAD_TRIM.general.value)
    expect(h?.source).toContain("[doc:panasonic-m-a")
    expect(h?.source).toContain("[doc:nichicon-upj-8100j")
  })

  test("the Seed sockets' tails keep EC-LEAD-TRIM's 0.6, and the B3F-1000 is 4.3 +/-0.2 tall", () => {
    expect(PART_HEIGHTS["Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical"]?.below).toBe(0.6)
    expect(PART_HEIGHTS["Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical"]?.above).toBe(4.19)
    expect(PART_HEIGHTS["Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x"]?.above).toBe(4.5)
  })
})

describe("sources", () => {
  test("every keep-out and volume cites a fetched source", () => {
    const sourced = [
      ...BOARD_KEEPOUTS.map((k) => ({ name: k.name, source: k.source })),
      ...VOLUMES.map((v) => ({ name: v.name, source: v.source })),
      ...Object.entries(PART_HEIGHTS).map(([fp, h]) => ({ name: fp, source: h.source })),
    ]
    for (const s of sourced) {
      const ids = citedDocuments(s.source)
      expect({ name: s.name, cites: ids.length > 0, unknown: ids.filter((id) => FETCHED_DOCUMENTS[id] === undefined) })
        .toEqual({ name: s.name, cites: true, unknown: [] })
    }
  })
})

describe("volumes and keep-outs (clearances.ts)", () => {
  test("every volume's z range lies in the Task 3 frame and inside the box", () => {
    for (const v of VOLUMES) {
      const first = v.polygon[0]
      const last = v.polygon[v.polygon.length - 1]
      expect({ v: v.name, closed: first !== undefined && last !== undefined && first.x === last.x && first.y === last.y }).toEqual({ v: v.name, closed: true })
      expect({ v: v.name, ordered: v.zMin < v.zMax }).toEqual({ v: v.name, ordered: true })
      expect({ v: v.name, inBox: v.zMin >= BOX.z.backPlateCentreFace.value && v.zMax <= BOX.z.panelInnerFace.value }).toEqual({ v: v.name, inBox: true })
      const throughBoard = v.zMin < BOX.z.topFace.value && v.zMax > BOX.z.underside.value
      expect({ v: v.name, throughBoard }).toEqual({ v: v.name, throughBoard: false })
    }
  })

  test("no module-outline volume: ruling 4 is withdrawn, and only the collars and the Seed's own volumes remain", () => {
    expect(FIXED_VOLUMES.map((v) => v.name).sort()).toEqual(["collar FSW1", "collar FSW2"])
    // since G320 the USB-C plug is right-angle and per cable turn (layout/usb-plug.ts), so it is not among these
    expect(seedVolumes(LAYOUT_B_J1_FIXTURE).map((v) => v.name).sort()).toEqual(["Seed body", "Seed underside", "debug cable connector"])
    expect(VOLUMES.some((v) => /module/i.test(v.name))).toBe(false)
  })

  test("the Seed's own volumes follow its sockets: each moves with the pose and keeps its z", () => {
    const turned = seedVolumes(TURNED_FIXTURE)
    for (const v of seedVolumes(LAYOUT_B_J1_FIXTURE)) {
      const w = volume(v.name, turned)
      expect({ name: v.name, moved: JSON.stringify(bounds(w.polygon)) !== JSON.stringify(bounds(v.polygon)), z: near(w.zMin, v.zMin) && near(w.zMax, v.zMax) })
        .toEqual({ name: v.name, moved: true, z: true })
    }
    // the Seed body covers every pin at either pose, and the underside sits between the sockets' tops and the Seed
    for (const j1 of [LAYOUT_B_J1_FIXTURE, TURNED_FIXTURE]) {
      const body = volume("Seed body", seedVolumes(j1))
      for (const n of [1, 20, 21, 40]) expect({ n, inside: insidePoly(body.polygon, seedPinPosition(j1, n)) }).toEqual({ n, inside: true })
      const under = volume("Seed underside", seedVolumes(j1))
      expect(near(under.zMax, SEED_SEATED.zPcbBottom + SEED.insulator)).toBe(true)
      expect(near(under.zMin, SEED_SEATED.zPcbBottom)).toBe(true)
      expect(near(body.zMax, SEED_SEATED.zPcbBottom)).toBe(true)
      expect(near(body.zMin, SEED_SEATED.zPcbBottom - SEED.tallestZ.value)).toBe(true)
      expect(under.zMax).toBeLessThan(BOX.z.underside.value - SEED_SEATED.socket.height) // clear of the sockets' tops
    }
  })

  test("the straight USB-C plug volume (superseded for the Seed by G320) sits on the Seed's socket axis, at its seated height, out of its mouth", () => {
    const v = straightUsbPlugVolume(LAYOUT_B_J1_FIXTURE)
    const mouth = seedToBox(LAYOUT_B_J1_FIXTURE, { x: (SEED.usbC.xMin + SEED.usbC.xMax) / 2, y: SEED.usbC.yMin, z: (SEED.usbC.zMin + SEED.usbC.zMax) / 2 })
    const b = bounds(v.polygon)
    expect(near(b.xMax, mouth.x)).toBe(true)
    expect(near(b.xMax - b.xMin, 35)).toBe(true)
    expect(near((b.yMin + b.yMax) / 2, mouth.y)).toBe(true)
    expect(near(b.yMax - b.yMin, 12.85)).toBe(true)
    expect(near((v.zMin + v.zMax) / 2, mouth.z)).toBe(true)
    expect(near(v.zMax - v.zMin, 7)).toBe(true)
    expect(mouth.z).toBeLessThan(SEED_SEATED.zPcbBottom) // the socket is on the chip side, which faces the back plate
  })

  test("at the layout B fixture the straight USB-C plug volume runs into J6 and through the left wall (the finding that led to the amendment)", () => {
    const v = straightUsbPlugVolume(LAYOUT_B_J1_FIXTURE)
    const b = bounds(v.polygon)
    const j6 = placeRect(anchor("J6"), geometry("J6").fabBounds)
    const jackDepth = heightOf(footprintOf("J6")).above // ST-NMJ6HCD2: body 15.67 below the board
    const intoJack = { x: overlap(b.xMin, b.xMax, j6.xMin, j6.xMax), y: overlap(b.yMin, b.yMax, j6.yMin, j6.yMax), z: overlap(v.zMin, v.zMax, BOX.z.underside.value - jackDepth, BOX.z.underside.value) }
    expect({ x: intoJack.x > 0, y: intoJack.y > 0, z: intoJack.z > 0 }).toEqual({ x: true, y: true, z: true })
    expect(near(b.xMax - j6.xMax, 5.79, 0.02)).toBe(true) // room from the mouth to J6's rear block
    expect(b.xMin).toBeLessThan(0) // 35 of overmold from x 29.32 passes the left wall's inner face
  })

  test("the debug-cable volume is over the Seed's 2 x 5 header and clears the back plate", () => {
    const v = volume("debug cable connector")
    const b = bounds(v.polygon)
    const pins = SEED.debugHeader.pins
    const c = seedToBox(LAYOUT_B_J1_FIXTURE, { x: (pins.xMin + pins.xMax) / 2, y: (pins.yMin + pins.yMax) / 2, z: SEED.debugHeader.body.zMax })
    expect(near((b.xMin + b.xMax) / 2, c.x)).toBe(true)
    expect(near((b.yMin + b.yMax) / 2, c.y)).toBe(true)
    expect(near(v.zMax, c.z)).toBe(true)
    expect(v.zMin).toBeGreaterThan(BOX.z.backPlateCentreFace.value + BOX.tolerance.value - 1e-9 - 1.0)
  })

  test("the collar keep-outs are 14.05 square on each footswitch axis, above the chosen build's allowance", () => {
    for (const [name, axis] of [["collar FSW1", "FSW1_AXIS"], ["collar FSW2", "FSW2_AXIS"]] as const) {
      const v = volume(name)
      const a = anchor(axis)
      const b = bounds(v.polygon)
      expect([near(b.xMin, a.x - 7.025), near(b.xMax, a.x + 7.025), near(b.yMin, a.y - 7.025), near(b.yMax, a.y + 7.025)]).toEqual([true, true, true, true])
      expect(v.zMin).toBe(COLLAR_ALLOWANCE[CHOSEN_BUILD])
      expect(v.zMax).toBe(BOX.z.panelInnerFace.value)
    }
  })

  test("board keep-outs: the Ø7.0 axis holes and the standoff holes, each with the fab copper clearance", () => {
    const names = BOARD_KEEPOUTS.map((k) => k.name).sort()
    expect(names).toEqual(["FSW1 axis hole", "FSW1 standoff hole A", "FSW1 standoff hole B", "FSW2 axis hole", "FSW2 standoff hole A", "FSW2 standoff hole B"])
    for (const k of BOARD_KEEPOUTS) {
      expect({ k: k.name, copper: k.forbids.includes("copper") && k.layers.includes("F.Cu") && k.layers.includes("B.Cu") }).toEqual({ k: k.name, copper: true })
    }
    const axis = BOARD_KEEPOUTS.find((k) => k.name === "FSW1 axis hole")
    if (axis === undefined) throw new Error("no FSW1 axis hole")
    // the polygon circumscribes the circle: every edge midpoint is at least the hole radius plus the clearance out
    const r = 3.5 + RULE_MINIMUMS.min_copper_edge_clearance
    const c = { x: 25.5, y: 77 }
    const mids = axis.polygon.slice(1).map((p, i) => {
      const q = axis.polygon[i]
      if (q === undefined) throw new Error("polygon index")
      return Math.hypot((p.x + q.x) / 2 - c.x, (p.y + q.y) / 2 - c.y)
    })
    expect(Math.min(...mids)).toBeGreaterThanOrEqual(r - 1e-3)
    expect(Math.min(...mids)).toBeLessThan(r + 0.01)
  })
})

describe("rear wall (rear-wall.ts, ruling 5)", () => {
  test("rear-wall parts sit between the relays and clear the pot bodies", () => {
    expect(REAR_WALL_ANCHORS.map((a) => a.ref).sort()).toEqual(["J17", "J18", "J19"])
    for (const a of REAR_WALL_ANCHORS) expect(ANCHORS.includes(a)).toBe(true)
    const k2 = placeRect(anchor("K2"), geometry("K2").fabBounds)
    const k1 = placeRect(anchor("K1"), geometry("K1").fabBounds)
    // each rear-row pot's shaft axis: its footprint's F.Fab circle placed by its anchor
    const pots = ["RV5", "RV6", "RV7"].map((r) => {
      const c = geometry(r).fabCircles[0]
      if (c === undefined) throw new Error(`${r}: no F.Fab circle`)
      return placeLocal(anchor(r), { x: c.cx, y: c.cy })
    })
    const bodies = Object.entries(REAR_WALL_BODIES)
    for (const [ref, body] of bodies) {
      expect({ ref, betweenRelays: body.xMin >= k2.xMax + BOX.tolerance.value && body.xMax <= k1.xMin - BOX.tolerance.value }).toEqual({ ref, betweenRelays: true })
      for (const p of pots) {
        const dx = Math.max(0, body.xMin - p.x, p.x - body.xMax)
        const dy = Math.max(0, body.yMin - p.y, p.y - body.yMax)
        expect({ ref, pot: p.x, clear: Math.hypot(dx, dy) - 17 / 2 >= BOX.tolerance.value }).toEqual({ ref, pot: p.x, clear: true })
      }
    }
    bodies.forEach(([r1, b1], i) => bodies.slice(i + 1).forEach(([r2, b2]) => {
      expect({ pair: `${r1}/${r2}`, ok: planGap(b1, b2) >= BOX.tolerance.value }).toEqual({ pair: `${r1}/${r2}`, ok: true })
    }))
    // each part's footprint body, placed by its anchor, lies inside the body the data sheet gives
    for (const a of REAR_WALL_ANCHORS) {
      const fab = placeRect(a, geometry(a.ref).fabBounds)
      const ds = REAR_WALL_BODIES[a.ref]
      if (ds === undefined) throw new Error(`no data-sheet body for ${a.ref}`)
      expect({ ref: a.ref, x: near(fab.xMin, ds.xMin, 0.31) && near(fab.xMax, ds.xMax, 0.31) }).toEqual({ ref: a.ref, x: true })
    }
  })

  test("the rear-wall positions are fixed figures: x 40.94 and 66.34, ruled from the Seed at layout B's pose (fixture)", () => {
    const usb = REAR_WALL_BODIES.J19
    const midi = [REAR_WALL_BODIES.J17, REAR_WALL_BODIES.J18]
    if (usb === undefined || midi.some((m) => m === undefined)) throw new Error("rear-wall bodies missing")
    const centre = (r: Rect): number => (r.xMin + r.xMax) / 2
    expect(near(centre(usb), 40.94)).toBe(true)
    // where CR-SEED-REAR-WALL took them from: LCF:69's pins 36/37 (USB) and 14/15 (MIDI) with the Seed at layout B
    const pin = (n: number): number => seedPinPosition(LAYOUT_B_J1_FIXTURE, n).x
    expect(near(pin(36), 42.21) && near(pin(37), 39.67)).toBe(true)
    expect(Math.abs(centre(usb) - (pin(36) + pin(37)) / 2)).toBeLessThan(0.01)
    const [out, inn] = midi
    if (out === undefined || inn === undefined) throw new Error("MIDI bodies missing")
    expect(Math.abs((centre(out) + centre(inn)) / 2 - (pin(14) + pin(15)) / 2)).toBeLessThan(0.01)
  })

  test("control: without the tabs the USB4085 shell pads would be 0.15 from the y 1.0 edge", () => {
    const sh = placeLocal(anchor("J19"), { x: -1.35, y: 4.36 }) // shell pad "SH", 1.7 long
    expect(near(sh.y - 1.7 / 2 - REAR_EDGE_CLEARANCE.value, 0.15, 0.01)).toBe(true)
  })

  test("each rear-wall part's pads and holes clear the stepped outline by at least 0.5 (CR-SEED-REAR-EDGE-TABS)", () => {
    const edge = RULE_MINIMUMS.min_copper_edge_clearance
    const segs = MAIN_OUTLINE.slice(1).map((p, i) => {
      const q = MAIN_OUTLINE[i]
      if (q === undefined) throw new Error("outline index")
      return { xMin: Math.min(p.x, q.x), xMax: Math.max(p.x, q.x), yMin: Math.min(p.y, q.y), yMax: Math.max(p.y, q.y) }
    })
    for (const a of REAR_WALL_ANCHORS) {
      const items = padsAndHoles(a.ref)
      expect(items.length).toBeGreaterThan(0)
      let nearest = Infinity
      for (const it of items) {
        const r = placeRect(a, { xMin: it.x - it.w / 2, xMax: it.x + it.w / 2, yMin: it.y - it.h / 2, yMax: it.y + it.h / 2 })
        expect({ ref: a.ref, onBoard: insidePoly(MAIN_OUTLINE, { x: (r.xMin + r.xMax) / 2, y: (r.yMin + r.yMax) / 2 }) }).toEqual({ ref: a.ref, onBoard: true })
        for (const s of segs) nearest = Math.min(nearest, planGap(r, s))
      }
      expect({ ref: a.ref, nearest: nearest >= edge - 1e-9 }).toEqual({ ref: a.ref, nearest: true })
      expect({ ref: a.ref, tight: nearest < edge + 0.01 }).toEqual({ ref: a.ref, tight: true }) // not stepped further than needed
    }
  })

  test("the SJ1-3523N noses stay off the board: each tab keeps a notch to y 1.0 under the nose", () => {
    for (const ref of ["J17", "J18"]) {
      const a = anchor(ref)
      const body = REAR_WALL_BODIES[ref]
      if (body === undefined) throw new Error(`no ${ref} body`)
      // the nose dips below the top face within sqrt(3.00^2 - 2.50^2) = 1.66 of its axis, back to the body front
      const dip = Math.sqrt(3.0 * 3.0 - 2.5 * 2.5)
      for (const dx of [-dip, 0, dip]) expect(insidePoly(MAIN_OUTLINE, { x: a.x + dx, y: body.yMin - 1e-6 })).toBe(false)
    }
  })

  test("every point of the main outline keeps the computed minimum from the walls' inner faces", () => {
    const tabMin = Math.min(...REAR_EDGE_TABS.map((t) => t.y))
    expect(tabMin).toBeGreaterThan(0.25) // the ruling's floor: no tab within 0.25 of the wall
    const pts = MAIN_OUTLINE
    expect(Math.min(...pts.map((p) => p.y))).toBeGreaterThanOrEqual(tabMin - 1e-9)
    expect(near(tabMin, 0.6)).toBe(true)
    expect(Math.min(...pts.map((p) => p.x))).toBeGreaterThanOrEqual(1.5 - 1e-9)
    expect(Math.max(...pts.map((p) => p.x))).toBeLessThanOrEqual(BOX.insideX.value - 1.5 + 1e-9)
    expect(Math.max(...pts.map((p) => p.y))).toBeLessThanOrEqual(BOX.insideY.value - 1.5 + 1e-9)
  })
})

describe("NMJ6HCD2 rear extent (Neutrik ST-NMJ6HCD2 and its STEP model)", () => {
  // The rear tab in the footprint's frame: KiCad's F.Fab rear block, x -6.83..-3.91 behind pad T, the front face at
  // x 16.70 (read from the file), against the model's 20.61..23.53 behind the front face.
  const fab = (): Rect => {
    const g = geometry("J7")
    const front = 16.7
    const blocks = g.fabSegments.filter((s) => near(s.x1, s.x2, 1e-6) && near(s.x1, front - NMJ6_REAR_TAB.behindFront.max, 0.005))
    if (blocks.length === 0) throw new Error("no F.Fab edge at the rear tab's end in the NMJ6HCD2 footprint")
    const ys = blocks.flatMap((s) => [s.y1, s.y2])
    return { xMin: front - NMJ6_REAR_TAB.behindFront.max, xMax: front - NMJ6_REAR_TAB.behindFront.min, yMin: Math.min(...ys), yMax: Math.max(...ys) }
  }

  // The four jacks whose rear tabs sit beside a control position, and each pot whose lug slot reaches over it in plan
  // at G331's poses (measured for the pot swap; the PTV09A-6's lug slots lie 4.4 either side of the shaft, across the
  // pin row). Before G331 only J5's tab met a pot pin (RV7's pin 3, by 0.03, RV16AF-41).
  const LUG_OVER_TAB: Readonly<Record<string, string>> = { J6: "RV5", J4: "RV7", J7: "RV8", J5: "RV10" }
  test("in plan the lug slots of RV5, RV7, RV8 and RV10 reach over J6's, J4's, J7's and J5's rear tabs; every pin and every other pad is clear", () => {
    const tab = fab()
    expect(near((tab.yMax - tab.yMin) / 2, NMJ6_REAR_TAB.halfWidth, 0.01)).toBe(true) // KiCad's block = the model's width
    const tabs = Object.fromEntries(["J6", "J7", "J16", "J4", "J5"].map((j) => [j, placeRect(anchor(j), tab)] as const))
    expect(near(tabs["J7"]?.xMax ?? NaN, 23.53) && near(tabs["J5"]?.xMin ?? NaN, BOX.insideX.value - 23.53)).toBe(true)
    const reach: string[] = []
    for (const [jack, t] of Object.entries(tabs)) {
      for (const ref of ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"]) {
        for (const pad of geometry(ref).pads) {
          const p = placeLocal(anchor(ref), pad)
          const g = Math.hypot(Math.max(0, t.xMin - p.x, p.x - t.xMax), Math.max(0, t.yMin - p.y, p.y - t.yMax))
          if (g <= Math.max(pad.width, pad.height) / 2) reach.push(`${jack}/${ref} ${pad.number}`)
        }
      }
    }
    expect(reach.sort()).toEqual(Object.entries(LUG_OVER_TAB).map(([j, r]) => `${j}/${r} MP`).sort())
  })

  test("in 3D the rear tabs clear the trimmed pot tails by more than the tolerance, so no jack moves", () => {
    const underside = BOX.z.underside.value
    const tailTip = underside - LEAD_TRIM.general.value // a pot lead's trimmed tip; its fillet is above the tip
    const tabNearest = underside - NMJ6_REAR_TAB.offFace.min // the tab's face nearest the board
    const gap = tailTip - tabNearest
    expect(near(gap, 2.525, 0.001)).toBe(true)
    expect(gap).toBeGreaterThan(BOX.tolerance.value)
    // the body in front of each tab (from the board face, 20.61 from the wall) is more than the tolerance from every pot
    // pad's copper: only the tab, 3.925 below the underside, is under a lead (G322's case, judged in z by the height check)
    for (const jack of ["J6", "J7", "J16", "J4", "J5"]) {
      const body = placeRect(anchor(jack), { xMin: 16.7 - NMJ6_REAR_TAB.behindFront.min, xMax: 16.7, yMin: -0.985, yMax: 17.215 })
      for (const ref of ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"]) {
        for (const pad of geometry(ref).pads) {
          const p = placeLocal(anchor(ref), pad)
          const g = Math.hypot(Math.max(0, body.xMin - p.x, p.x - body.xMax), Math.max(0, body.yMin - p.y, p.y - body.yMax)) - Math.max(pad.width, pad.height) / 2
          expect({ jack, ref, pad: pad.number, clear: g > BOX.tolerance.value }).toEqual({ jack, ref, pad: pad.number, clear: true })
        }
      }
    }
  })
})

describe("footswitch stack-up (footswitch.ts)", () => {
  test("control: the method reproduces MC FIG-REST-GAP-WINDOWS for the Schurter LSH", () => {
    const alpha = restGapWindow(ACTUATORS.alpha, SWITCHES.schurter)
    const pbs = restGapWindow(ACTUATORS.pbs, SWITCHES.schurter)
    expect([alpha.floor, alpha.ceiling, pbs.floor, pbs.ceiling].map((v) => Math.round(v * 100) / 100)).toEqual([0.8, 1.22, 0.8, 1.09])
  })

  // AT THE BOARD DEPTH 8.4 (CR-SEED-BOARD-DEPTH) THE HUNG BOARDS' STACK IS THE OWNER'S OPEN QUESTION: the rest gap of
  // either build refuses, naming it, rather than computing a gap for a stack nobody chose. At 10.7 build B's gap lay
  // inside the window and build A's missed the PBS-24-MP's by 0.05 (the tests these replace).
  test("OPEN (owner): the footswitch rest gap of either build refuses at this board depth, naming the question", () => {
    expect(CHOSEN_BUILD).toBe("B")
    for (const b of [BUILDS.A, BUILDS.B]) for (const act of [ACTUATORS.alpha, ACTUATORS.pbs]) {
      expect(() => restGap(b, act, SWITCHES.b3f)).toThrow(/OPEN OWNER QUESTION, the hung footswitch boards at board depth 8.4/)
    }
  })

  test("OPEN (owner): the standoff screw heads no longer fit under build B's collar (2.40 against 0.31); they sit on the hung boards", () => {
    // At 10.7 the head fitted with 0.21 to spare (CR-SEED-HUNG-STANDOFF); at 8.4 it is part of the hung-board question.
    expect(SCREW.headHeight).toBeGreaterThan(COLLAR_ALLOWANCE[CHOSEN_BUILD])
    expect(COLLAR_ALLOWANCE[CHOSEN_BUILD]).toBeCloseTo(0.31, 9)
    for (const [board, pts] of Object.entries(STANDOFF_POSITIONS)) {
      const axis = anchor(board === "fsw1" ? "FSW1_AXIS" : "FSW2_AXIS")
      for (const p of pts) {
        expect({ board, clearOfHole: Math.hypot(p.x - axis.x, p.y - axis.y) - 3.5 - SCREW.headDiameter / 2 >= BOX.tolerance.value }).toEqual({ board, clearOfHole: true })
      }
    }
  })
})
