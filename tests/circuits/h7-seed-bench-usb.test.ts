/**
 * J19, THE BENCH BOARD'S USB-C RECEPTACLE, AS A LOCKED ANCHOR WITH ITS PLUG'S VOLUME (h7 Seed bench board plan, Task 9
 * fix round 1, review C-1 and I-5).
 *
 * Spec ruling 4 puts J19 at an edge with its mouth at the edge. The engine has no rotation rule and its seeder keeps an
 * input rotation that fits, so a placed J19 could sit sideways with its mouth along the edge and pass every graded rule;
 * and a plug volume, which is fixed in the board's frame, can only stand in front of a receptacle whose pose is fixed.
 * So J19 is an anchor beside the Seed's own USB port, a function of the Seed's pose (`./usb-receptacle.ts`), written
 * locked by the geometry step, with a straight-plug volume in front of its mouth that permits J19 alone.
 *
 * The rotation, 90, was measured with pcbnew on a scratch copy of the bench board before this was written: at 90 the
 * footprint's courtyard runs from 1.105 behind its origin to 9.155 in front of it along +x (its mouth side).
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { readBoardBodies } from "../../tools/pcb/board-bodies.ts"
import { benchGeometry } from "../../circuits/h7-seed-bench/layout/board-geometry.ts"
import { benchLayoutData } from "../../circuits/h7-seed-bench/layout/layout-data.ts"
import { OUTLINE_SIZE } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import { seedPose } from "../../circuits/h7-seed-bench/layout/seed-pose.ts"
import { benchSocketPoses, socketPad } from "../../circuits/h7-seed-bench/layout/seed.ts"
import { J19_MOUTH, usbMouth, usbReceptaclePose } from "../../circuits/h7-seed-bench/layout/usb-receptacle.ts"
import { partGapMm } from "../../circuits/h7-seed-bench/layout/part-gap.ts"

const H = 108
const SIZES = [80, 200, 406.4]
const BOARD = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb")
const RULES = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench/placement-rules.json")
/** The approved part gap (0 under G341; the pose was derived at G315's 2.0 and is kept, usb-receptacle.ts). */
const GAP = partGapMm(JSON.parse(fs.readFileSync(RULES, "utf8")), RULES)

test("J19 is anchored at rotation 90 on the top face, its mouth on the east edge 17 below the Seed's centre line, at every size", () => {
  for (const w of SIZES) {
    const j19 = benchGeometry(w, H).anchors.find((a) => a.ref === "J19")
    expect(j19).toEqual({ ref: "J19", ...usbReceptaclePose(seedPose(w, H)) })
    expect(j19?.rotation).toBe(90)
    expect(j19?.side).toBe("top")
    const mouth = usbMouth(seedPose(w, H))
    expect(mouth.x).toBeCloseTo(w, 6)
    expect(mouth.y).toBeCloseTo(H / 2 + 17, 6)
  }
})

test("J19's courtyard is clear of the Seed's row and at least the approved part gap from J2's courtyard, 2.364 as posed", () => {
  for (const w of SIZES) {
    const j1 = seedPose(w, H)
    const pair = benchSocketPoses(j1)
    const j2Bottom = Math.max(socketPad(pair.J2, 1).y, socketPad(pair.J2, 20).y) + 1.77
    const top = usbMouth(j1).y - (J19_MOUTH.courtyard.xMax - J19_MOUTH.mouthLocalX)
    expect(top - j2Bottom).toBeGreaterThanOrEqual(GAP)
    expect(top - j2Bottom).toBeCloseTo(2.364, 3)
    expect(top).toBeGreaterThanOrEqual(H / 2 + 9.5)
  }
})

test("J19's straight-plug volume stands in front of its mouth, permits J19 alone, and does not meet the Seed's plug volume", () => {
  for (const w of SIZES) {
    const volumes = benchLayoutData(seedPose(w, H)).volumes
    const plug = volumes.find((v) => v.name === "J19 USB-C plug (straight)")
    const seedPlug = volumes.find((v) => v.name === "USB-C plug (straight)")
    if (plug === undefined || seedPlug === undefined) throw new Error("a plug volume is missing")
    expect(plug.permits).toEqual(["J19"])
    const xs = plug.polygon.map((p) => p.x)
    const ys = plug.polygon.map((p) => p.y)
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([w, w + 35])
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(H / 2 + 17, 6)
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(12.85, 6)
    expect((plug.zMin + plug.zMax) / 2).toBeCloseTo(3.46 / 2, 6)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(Math.max(...seedPlug.polygon.map((p) => p.y)))
    expect(plug.source).toContain("[doc:usb-c-r2")
    expect(plug.source).toContain("[doc:gct-usb4085")
  }
})

test("on the committed board J19 is where the anchor puts it, its courtyard reaching 3.0 to 3.1 past the east edge", () => {
  const j19 = readBoardBodies(BOARD).find((b) => b.ref === "J19")
  const ring = j19?.courtyard[0] ?? []
  const xs = ring.map((p) => p.x)
  expect(Math.max(...xs) - OUTLINE_SIZE.width).toBeGreaterThan(3.0)
  expect(Math.max(...xs) - OUTLINE_SIZE.width).toBeLessThan(3.1)
})
