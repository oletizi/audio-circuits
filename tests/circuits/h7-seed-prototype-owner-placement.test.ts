/**
 * Plan 2, Task 6b: the owner's hand placement of the Seed sockets J1 and J2, read back from the committed board,
 * checked as a pair under CR-SEED-SEED-HANDEDNESS, and recorded as owner-placed poses
 * (`circuits/h7-seed-prototype/layout/owner-placement.ts`). The Seed's volumes are computed from that pose.
 *
 * The negative controls each move one thing the pair check guards: the rows exchanged (the mirror image of the
 * face-down Seed), the pair on the top face, the rows 15.00 apart, J2 not turned (pin 1 facing pin 21), J2 one pitch
 * along, and J2 turned a quarter turn. A full exchange of J1's and J2's poses is NOT a refusal: it is the same pair
 * turned half a turn, and the Seed turned with it plugs in the same way.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { readFootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { ANCHORS } from "../../circuits/h7-seed-prototype/layout/anchors.ts"
import { seedVolumes } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { placeLocal } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { SEED, seedPinPosition, seedToBox, socketPad, socketPoses, type SocketPose } from "../../circuits/h7-seed-prototype/layout/seed.ts"
import {
  OWNER_SEED_VOLUMES, OWNER_SOCKETS, PAIR_TOLERANCE, SEED_MOVE_G331, SEED_SOCKETS, checkSocketPair, ownerSocketPose, readSocketPair, type SocketPair,
} from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"

const BOARD = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb")
const boardText = (): string => fs.readFileSync(BOARD, "utf8")
const pose = (p: SocketPose): SocketPose => ({ x: p.x, y: p.y, rotation: p.rotation, side: p.side })
const OWNER: SocketPair = { J1: pose(OWNER_SOCKETS.J1), J2: pose(OWNER_SOCKETS.J2) }
/** The pair the owner's G331 puts the Seed in: the hand placement moved 3.834 toward the rear wall. */
const MOVED: SocketPair = { J1: pose(SEED_SOCKETS.J1), J2: pose(SEED_SOCKETS.J2) }
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-6

describe("the owner's J1 and J2, read back from the committed board", () => {
  test("the board's J1 and J2 are the recorded owner poses, on the underside, and form a valid pair", () => {
    const read = readSocketPair(boardText(), BOARD)
    expect(read).toEqual(OWNER)
    expect(OWNER).toEqual({
      J1: { x: 80.137, y: 71.983054, rotation: 90, side: "bottom" },
      J2: { x: 31.877, y: 56.743054, rotation: 270, side: "bottom" },
    })
    expect(() => checkSocketPair(read, BOARD)).not.toThrow()
    expect([OWNER_SOCKETS.J1.placedBy, OWNER_SOCKETS.J2.placedBy]).toEqual(["owner", "owner"])
    expect(OWNER_SOCKETS.J1.source).toMatch(/G317/)
    expect(OWNER_SOCKETS.J1.source).toMatch(/G319/)
  })

  test("the socket pad convention the check uses is the footprint file's own: pad n at (0, 2.54(n-1))", () => {
    const g = readFootprintGeometry(footprintFilePath("Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical", defaultFootprintDir(defaultKicadCli()), PROJECT_FOOTPRINT_LIBRARIES))
    expect(g.pads.length).toBe(20)
    for (const p of g.pads) {
      const n = Number(p.number)
      const a = placeLocal(OWNER.J1, p)
      const b = socketPad(OWNER.J1, n)
      expect({ n, same: near(a.x, b.x) && near(a.y, b.y) }).toEqual({ n, same: true })
    }
  })

  test("G331 moves the pair 3.834 toward the rear wall as one, and nothing else about it", () => {
    expect(SEED_MOVE_G331).toBe(3.834)
    expect(MOVED).toEqual({
      J1: { x: 80.137, y: 68.149054, rotation: 90, side: "bottom" },
      J2: { x: 31.877, y: 52.909054, rotation: 270, side: "bottom" },
    })
    expect(() => checkSocketPair(MOVED, "SEED_SOCKETS")).not.toThrow()
    for (const ref of ["J1", "J2"] as const) {
      expect(SEED_SOCKETS[ref].placedBy).toBe("owner")
      expect(SEED_SOCKETS[ref].source).toContain("G331")
    }
  })

  test("J2 is where CR-SEED-SEED-HANDEDNESS puts it from J1, and every contract pin lands on its socket pad", () => {
    const j1 = ownerSocketPose()
    expect(j1).toEqual(MOVED.J1)
    // socketPoses rounds J2 to 0.1 um (seed.ts `mm`), so 52.909054 comes back 52.9091: within PAIR_TOLERANCE, not 1e-6
    const derived = socketPoses(j1).J2
    const within = (a: number, b: number): boolean => Math.abs(a - b) <= PAIR_TOLERANCE
    expect([within(derived.x, MOVED.J2.x), within(derived.y, MOVED.J2.y), derived.rotation, derived.side]).toEqual([true, true, MOVED.J2.rotation, "bottom"])
    for (let n = 1; n <= 40; n++) {
      const pad = n <= 20 ? socketPad(MOVED.J1, n) : socketPad(MOVED.J2, n - 20)
      const pin = seedPinPosition(j1, n)
      expect({ n, same: near(pad.x, pin.x) && near(pad.y, pin.y) }).toEqual({ n, same: true })
    }
  })

  test("the Seed's USB-C end is at J1's pad 1, toward the right wall, as the owner placed it to be (G319)", () => {
    const j1 = ownerSocketPose()
    const usb = SEED.usbC
    const mouth = seedToBox(j1, { x: (usb.xMin + usb.xMax) / 2, y: usb.yMin, z: usb.zMin })
    const far = seedToBox(j1, { x: SEED.board.width / 2, y: SEED.board.length, z: 0 })
    expect(mouth.x).toBeGreaterThan(socketPad(MOVED.J1, 1).x)
    expect(mouth.x).toBeGreaterThan(far.x)
  })

  test("J1 and J2 are owner-placed, not enclosure anchors", () => {
    expect(ANCHORS.filter((a) => a.ref === "J1" || a.ref === "J2")).toEqual([])
  })
})

describe("the pair check refuses what is not a face-down Seed's pair", () => {
  const { J1, J2 } = OWNER
  test("the rows exchanged (pins 1-20 on the rear row): the mirror image of the face-down Seed", () => {
    expect(() => checkSocketPair({ J1: { ...J1, y: J2.y }, J2: { ...J2, y: J1.y } }, "fixture")).toThrow(/mirror image/)
  })
  test("both sockets on the top face", () => {
    expect(() => checkSocketPair({ J1: { ...J1, side: "top" }, J2: { ...J2, side: "top" } }, "fixture")).toThrow(/underside/)
    expect(() => checkSocketPair({ J1, J2: { ...J2, side: "top" } }, "fixture")).toThrow(/underside/)
  })
  test("rows 15.00 apart, not 15.24", () => {
    expect(() => checkSocketPair({ J1, J2: { ...J2, y: J1.y - 15.0 } }, "fixture")).toThrow(/15\.000 apart, not 15\.24/)
  })
  test("J2 not turned: J1 pad 1 (pin 1) faces J2 pad 1 (pin 21), and pad 20 (pin 20) faces pad 20 (pin 40)", () => {
    expect(() => checkSocketPair({ J1, J2: { ...J1, y: J2.y } }, "fixture")).toThrow(/same way as J1/)
  })
  test("J2 one pitch along its row: pin 40 no longer opposite pin 1", () => {
    expect(() => checkSocketPair({ J1, J2: { ...J2, x: J2.x + 2.54 } }, "fixture")).toThrow(/opposite J1's pad 1/)
  })
  test("J2 turned a quarter turn: the rows are not parallel", () => {
    expect(() => checkSocketPair({ J1, J2: { ...J2, rotation: 0 } }, "fixture")).toThrow(/not parallel/)
  })
  test("an offset under the tolerance passes, one over it refuses", () => {
    expect(() => checkSocketPair({ J1, J2: { ...J2, y: J2.y + PAIR_TOLERANCE / 2 } }, "fixture")).not.toThrow()
    expect(() => checkSocketPair({ J1, J2: { ...J2, y: J2.y + PAIR_TOLERANCE * 2 } }, "fixture")).toThrow(/apart, not 15\.24/)
  })
  test("not a refusal: J1's and J2's poses exchanged whole are the same pair turned half a turn", () => {
    expect(() => checkSocketPair({ J1: J2, J2: J1 }, "fixture")).not.toThrow()
  })
})

describe("the Seed's volumes at the owner's pose", () => {
  test("OWNER_SEED_VOLUMES are seedVolumes at the owner's J1 as G331 moved it, and each source names that pose", () => {
    expect(OWNER_SEED_VOLUMES).toEqual(seedVolumes(MOVED.J1))
    expect(OWNER_SEED_VOLUMES.map((v) => v.name).sort()).toEqual(["Seed body", "Seed underside", "debug cable connector"])
    for (const v of OWNER_SEED_VOLUMES) expect(v.source).toContain("J1 at (80.137, 68.149054, 90, bottom)")
  })
})
