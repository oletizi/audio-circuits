/**
 * THE SEED ON THE BENCH BOARD'S TOP FACE (h7 Seed bench board plan, Task 7): its socket pair, its seating and its
 * volumes, each from `circuits/h7-seed-bench/layout/`.
 *
 * - The pair's handedness is CR-BENCH-SEED-HANDEDNESS (docs/h7-seed-bench/decisions.md): plugged chip side up, J2's
 *   row is a quarter turn COUNTER-CLOCKWISE, seen from above, from J1's pad 1 to pad 20. The test that matters most is
 *   Review Focus 3: the box version's underside pattern laid on the top face has every pad on the right net and plugs
 *   the Seed in mirrored, and the pair check must refuse it.
 * - The seating is CR-BENCH-SEED-HANDEDNESS's figures: the Seed's PCB bottom at z 8.52, its bottom-side parts to 6.55.
 * - The three volumes each cite a fetched document and admit the two sockets only.
 */
import { describe, expect, test } from "bun:test"
import { DESIGNATORS } from "../../circuits/h7-seed-bench/board.ts"
import { BENCH_SEATED, SOCKET, seatedHeight } from "../../circuits/h7-seed-bench/layout/seat.ts"
import {
  benchSeedPinPosition, benchSeedToBoard, benchSocketPoses, checkBenchSocketPair, SEED, socketPad, type SocketPair, type SocketPose,
} from "../../circuits/h7-seed-bench/layout/seed.ts"
import { citedDocuments, FETCHED_DOCUMENTS } from "../../circuits/h7-seed-bench/layout/sources.ts"
import { benchSeedVolumes } from "../../circuits/h7-seed-bench/layout/volumes.ts"
import { BENCH_HEIGHTS } from "../../circuits/h7-seed-bench/layout/heights.ts"

const ROTATIONS = [0, 90, 180, 270] as const
const at = (rotation: (typeof ROTATIONS)[number]): SocketPose => ({ x: 100, y: 60, rotation, side: "top" })
const close = (a: { x: number; y: number }, b: { x: number; y: number }): void => {
  expect(a.x).toBeCloseTo(b.x, 6)
  expect(a.y).toBeCloseTo(b.y, 6)
}

describe("the socket pair", () => {
  test("the Seed's sockets are J1 (contract pins 1-20) and J2 (pins 21-40)", () => {
    expect(DESIGNATORS["seed_j_seed_a"]).toBe("J1")
    expect(DESIGNATORS["seed_j_seed_b"]).toBe("J2")
  })

  test("contract pins 1 and 40 land where the Seed's own pins 1 and 40 do, plugged chip side up", () => {
    for (const rotation of ROTATIONS) {
      const j1 = at(rotation)
      const pair = benchSocketPoses(j1)
      expect(pair.J1).toEqual(j1)
      expect(pair.J2.side).toBe("top")
      // Contract pin n is J1 pad n (1-20) and J2 pad n - 20 (21-40); the Seed's pin n is its model's pin n, carried
      // onto the board by the chip-side-up placement.
      close(benchSeedPinPosition(j1, 1), socketPad(pair.J1, 1))
      close(benchSeedPinPosition(j1, 20), socketPad(pair.J1, 20))
      close(benchSeedPinPosition(j1, 21), socketPad(pair.J2, 1))
      close(benchSeedPinPosition(j1, 40), socketPad(pair.J2, 20))
      // Chip side up: the model's +z (toward the chips) is the board's +z (up from the top face), and the Seed's PCB
      // bottom sits at the seated height.
      const lo = benchSeedToBoard(j1, { x: 0, y: 0, z: 0 })
      const hi = benchSeedToBoard(j1, { x: 0, y: 0, z: 1 })
      expect(hi.z - lo.z).toBeCloseTo(1, 9)
      expect(lo.z).toBeCloseTo(BENCH_SEATED.zPcbBottom, 9)
      checkBenchSocketPair(pair, `J1 at ${rotation}`)
    }
  })

  test("J2's row is a quarter turn counter-clockwise, seen from above, from J1's pad 1 to pad 20", () => {
    // J1 runs pad 1 to pad 20 toward +x (rotation 90 on the top face): counter-clockwise from +x, with y down the
    // screen, is -y, so J2's row is 15.24 above J1's on the screen.
    const pair = benchSocketPoses({ x: 10, y: 50, rotation: 90, side: "top" })
    close(socketPad(pair.J1, 20), { x: 10 + 19 * 2.54, y: 50 })
    close(socketPad(pair.J2, 1), { x: 10 + 19 * 2.54, y: 50 - 15.24 })
    close(socketPad(pair.J2, 20), { x: 10, y: 50 - 15.24 })
  })

  test("the prototype's underside handedness, moved to the top face, is refused", () => {
    // The owner's pair on the box version's underside, read back from its board (9b6bc524, before G331's move): J1
    // pad 1 (80.137, 71.983054) to pad 20 (31.877, 71.983054); J2 pad 1 (31.877, 56.743054) to pad 20
    // (80.137, 56.743054). The same pad pattern laid on F.Cu: J1 at 270 and J2 at 90 put every pad where it was.
    const mirrored: SocketPair = {
      J1: { x: 80.137, y: 71.983054, rotation: 90, side: "top" },
      J2: { x: 31.877, y: 56.743054, rotation: 270, side: "top" },
    }
    const pads = (pair: SocketPair): readonly { x: number; y: number }[] =>
      [socketPad(pair.J1, 1), socketPad(pair.J1, 20), socketPad(pair.J2, 1), socketPad(pair.J2, 20)]
    const asLaid: SocketPair = {
      J1: { x: 80.137, y: 71.983054, rotation: 270, side: "top" },
      J2: { x: 31.877, y: 56.743054, rotation: 90, side: "top" },
    }
    const want = [{ x: 80.137, y: 71.983054 }, { x: 31.877, y: 71.983054 }, { x: 31.877, y: 56.743054 }, { x: 80.137, y: 56.743054 }]
    pads(asLaid).forEach((p, i) => close(p, want[i] ?? { x: NaN, y: NaN }))
    expect(() => checkBenchSocketPair(asLaid, "the underside pattern on F.Cu")).toThrow(/clockwise.*mirror image/s)
    // The message names the pads' positions.
    expect(() => checkBenchSocketPair(asLaid, "the underside pattern on F.Cu")).toThrow(/\(80\.137, 71\.983\).*\(31\.877, 71\.983\)/s)
    // Control: the same J1 with J2's row on the other side passes.
    expect(() => checkBenchSocketPair(benchSocketPoses(asLaid.J1), "control")).not.toThrow()
    expect(socketPad(benchSocketPoses(asLaid.J1).J2, 20).y).toBeCloseTo(71.983054 + 15.24, 6)
    // And the box version's own poses, flipped as KiCad keeps (at x y angle) with the side changed, are refused too.
    expect(() => checkBenchSocketPair(mirrored, "the box poses with the side changed")).toThrow()
  })

  test("a pair on the underside is refused, naming the face", () => {
    const pair = benchSocketPoses(at(90))
    expect(() => checkBenchSocketPair({ J1: { ...pair.J1, side: "bottom" }, J2: { ...pair.J2, side: "bottom" } }, "underside")).toThrow(/F\.Cu/)
    expect(() => benchSocketPoses({ ...at(90), side: "bottom" })).toThrow(/top/)
  })

  test("the face refusal names the pads' positions (R9)", () => {
    const pair = benchSocketPoses(at(90))
    const under: SocketPair = { J1: { ...pair.J1, side: "bottom" }, J2: { ...pair.J2, side: "bottom" } }
    const pads = [socketPad(under.J1, 1), socketPad(under.J1, 20), socketPad(under.J2, 1), socketPad(under.J2, 20)]
      .map((p) => `\\(${p.x.toFixed(3)}, ${p.y.toFixed(3)}\\)`)
    expect(() => checkBenchSocketPair(under, "underside")).toThrow(new RegExp(`J1 pad 1 ${pads[0]}, pad 20 ${pads[1]}; J2 pad 1 ${pads[2]}, pad 20 ${pads[3]}`))
  })

  test("rows 15.00 apart are refused", () => {
    const pair = benchSocketPoses({ x: 10, y: 50, rotation: 90, side: "top" })
    const near: SocketPair = { J1: pair.J1, J2: { ...pair.J2, y: pair.J2.y + 0.24 } }
    expect(() => checkBenchSocketPair(near, "rows 15.00 apart")).toThrow(/15\.000 apart, not 15\.24/)
  })

  test("J2 turned to run the same way as J1 is refused", () => {
    const pair = benchSocketPoses({ x: 10, y: 50, rotation: 90, side: "top" })
    expect(() => checkBenchSocketPair({ J1: pair.J1, J2: { x: 10, y: 50 - 15.24, rotation: 90, side: "top" } }, "same way")).toThrow(/same way/)
  })
})

describe("the seating", () => {
  test("BENCH_SEATED derives 8.52 and 6.55 from the socket's cited figures", () => {
    expect(SOCKET.height).toBe(4.19)
    expect(SOCKET.bore).toBe(3.71)
    expect(SEED.insulator).toBe(2.54)
    expect(SEED.pinLength).toBe(8.04)
    // The exposed post (8.04 - 2.54 = 5.50) is longer than the bore (3.71), so it bottoms and holds the insulator
    // 1.79 proud of the socket's top: 4.19 + 1.79 + 2.54 = 8.52.
    expect(seatedHeight({ socketHeight: 4.19, bore: 3.71, insulator: 2.54, pinLength: 8.04 })).toBeCloseTo(8.52, 9)
    // A post no longer than the bore seats the insulator flush: 4.19 + 2.54.
    expect(seatedHeight({ socketHeight: 4.19, bore: 6, insulator: 2.54, pinLength: 8.04 })).toBeCloseTo(6.73, 9)
    expect(BENCH_SEATED.zPcbBottom).toBeCloseTo(8.52, 9)
    expect(BENCH_SEATED.zBottomParts).toBeCloseTo(6.55, 9)
    expect(BENCH_SEATED.source).toContain("[doc:millmax-p53")
    for (const figure of ["4.19", "3.71", "8.04", "2.54", "1.97"]) expect(BENCH_SEATED.source).toContain(figure)
  })
})

describe("the volumes", () => {
  test("each volume cites a fetched source and permits only J1 and J2", () => {
    for (const rotation of ROTATIONS) {
      const volumes = benchSeedVolumes(at(rotation))
      expect(volumes.map((v) => v.name)).toEqual(["Seed body", "USB-C plug (straight)", "debug cable connector"])
      for (const v of volumes) {
        expect([...v.permits].sort()).toEqual(["J1", "J2"])
        const cited = citedDocuments(v.source)
        expect({ name: v.name, cited: cited.length > 0 }).toEqual({ name: v.name, cited: true })
        for (const id of cited) expect({ id, fetched: FETCHED_DOCUMENTS[id] !== undefined }).toEqual({ id, fetched: true })
        expect(v.zMax).toBeGreaterThan(v.zMin)
        expect(v.polygon[0]).toEqual(v.polygon[v.polygon.length - 1])
      }
    }
  })

  test("the Seed body's zMin is its PCB face nearest the board, and the heights name it with its bottom-side reach", () => {
    const [body, plug, debug] = benchSeedVolumes(at(90))
    if (body === undefined || plug === undefined || debug === undefined) throw new Error("benchSeedVolumes returned fewer than three volumes")
    expect(body.zMin).toBeCloseTo(BENCH_SEATED.zPcbBottom, 9)
    expect(body.zMax).toBeCloseTo(BENCH_SEATED.zPcbBottom + SEED.tallestZ.value, 9)
    expect(BENCH_HEIGHTS.seed).toEqual({ bodyVolume: "Seed body", bottomSideDepth: 1.97, side: "top", source: expect.any(String) })
    expect(body.zMin - BENCH_HEIGHTS.seed.bottomSideDepth).toBeCloseTo(BENCH_SEATED.zBottomParts, 9)
    // The plug's section is centred on the receptacle's mouth, 12.85 x 7; the cable connector seats on the header body.
    const mouthZ = BENCH_SEATED.zPcbBottom + (SEED.usbC.zMin + SEED.usbC.zMax) / 2
    expect(plug.zMin).toBeCloseTo(mouthZ - 3.5, 4)
    expect(plug.zMax).toBeCloseTo(mouthZ + 3.5, 4)
    expect(debug.zMin).toBeCloseTo(BENCH_SEATED.zPcbBottom + SEED.debugHeader.body.zMax, 4)
  })

  test("the plug runs out of the receptacle's mouth, away from the Seed", () => {
    // J1 at 90 runs +x from pin 1, so the USB end (pin 1's end) is at the low x and the plug runs toward -x.
    const j1: SocketPose = { x: 50, y: 50, rotation: 90, side: "top" }
    const plug = benchSeedVolumes(j1)[1]
    if (plug === undefined) throw new Error("no plug volume")
    const mouth = benchSeedToBoard(j1, { x: (SEED.usbC.xMin + SEED.usbC.xMax) / 2, y: SEED.usbC.yMin, z: 0 })
    const xs = plug.polygon.map((p) => p.x)
    expect(Math.max(...xs)).toBeCloseTo(mouth.x, 4)
    expect(Math.min(...xs)).toBeCloseTo(mouth.x - 35, 4)
  })
})
