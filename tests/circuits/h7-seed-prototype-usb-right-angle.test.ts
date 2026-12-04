/**
 * The Seed's USB-C takes a right-angle cable (docs/known-gaps.md G320, "i can use a right-angle usb cable"), and the
 * box is open whenever it is plugged in (G321, "the box will not be closed when i plug in the daisy usb").
 * CR-SEED-USB-RIGHT-ANGLE in docs/h7-seed-prototype/decisions.md rules the plug volume; these tests hold
 * `circuits/h7-seed-prototype/layout/usb-plug.ts` to it at the owner's pose.
 */
import { describe, expect, test } from "bun:test"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import { seedVolumes, straightUsbPlugVolume, type MechanicalVolume } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { OWNER_SEED_VOLUMES, OWNER_USB_PLUG_OPTIONS, ownerSocketPose } from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { SEED, seedToBox } from "../../circuits/h7-seed-prototype/layout/seed.ts"
import { FETCHED_DOCUMENTS, citedDocuments } from "../../circuits/h7-seed-prototype/layout/sources.ts"
import {
  RIGHT_ANGLE_PLUG, boardBlocks, cableTurns, rightAnglePlugEnvelope, rightAnglePlugVolumes, seedUsbPlugOptions,
} from "../../circuits/h7-seed-prototype/layout/usb-plug.ts"

const j1 = ownerSocketPose()
const usb = SEED.usbC
const mouth = seedToBox(j1, { x: (usb.xMin + usb.xMax) / 2, y: usb.yMin, z: (usb.zMin + usb.zMax) / 2 })
const near = (a: number, b: number, tol = 1e-3): boolean => Math.abs(a - b) < tol
interface B3 { xMin: number; xMax: number; yMin: number; yMax: number; zMin: number; zMax: number }
const box3 = (v: MechanicalVolume): B3 => ({
  xMin: Math.min(...v.polygon.map((p) => p.x)), xMax: Math.max(...v.polygon.map((p) => p.x)),
  yMin: Math.min(...v.polygon.map((p) => p.y)), yMax: Math.max(...v.polygon.map((p) => p.y)), zMin: v.zMin, zMax: v.zMax,
})
const expectBox = (got: B3, want: B3): void => {
  for (const k of ["xMin", "xMax", "yMin", "yMax", "zMin", "zMax"] as const) expect({ k, ok: near(got[k], want[k]), got: got[k] }).toEqual({ k, ok: true, got: got[k] })
}
const named = (list: readonly MechanicalVolume[], part: string): MechanicalVolume => {
  const v = list.find((x) => x.name.endsWith(part))
  if (v === undefined) throw new Error(`no volume ending "${part}" in ${list.map((x) => x.name).join(", ")}`)
  return v
}

describe("the right-angle USB-C plug at the owner's Seed pose (G320, G321)", () => {
  test("the cable can turn four ways, each square to the insertion axis, which at the owner's pose is +x", () => {
    expect([...cableTurns(j1)].sort()).toEqual(["+y", "+z", "-y", "-z"])
  })

  test("a turn along the insertion axis is not a right-angle plug, and refuses", () => {
    expect(() => rightAnglePlugEnvelope(j1, "+x")).toThrow(/along the plug's own insertion axis/)
    expect(() => rightAnglePlugEnvelope(j1, "-x")).toThrow(/along the plug's own insertion axis/)
  })

  test("+z, toward the main board, is blocked by the board and refuses with the figures", () => {
    const reason = boardBlocks(j1, "+z")
    expect(reason).toMatch(/main board's underside/)
    expect(() => rightAnglePlugVolumes(j1, "+z")).toThrow(/main board's underside/)
    for (const t of ["-z", "-y", "+y"] as const) expect(boardBlocks(j1, t)).toBeUndefined()
  })

  test("-z (out of the open back): the up/down-exit head and its strain relief, from the Newnex figures", () => {
    const u = RIGHT_ANGLE_PLUG.upDown
    const vols = rightAnglePlugVolumes(j1, "-z")
    expect(vols.map((v) => v.name)).toEqual(["Seed USB-C right-angle plug, cable -z: head", "Seed USB-C right-angle plug, cable -z: strain relief"])
    expectBox(box3(named(vols, "head")), {
      xMin: mouth.x, xMax: mouth.x + u.hoodDepth, yMin: mouth.y - u.hoodWidth / 2, yMax: mouth.y + u.hoodWidth / 2,
      zMin: mouth.z - (u.hoodAlongExit - u.axisToBack), zMax: mouth.z + u.axisToBack,
    })
    expectBox(box3(named(vols, "strain relief")), {
      xMin: mouth.x + u.relief.centreFromMouth - u.relief.section / 2, xMax: mouth.x + u.relief.centreFromMouth + u.relief.section / 2,
      yMin: mouth.y - u.relief.section / 2, yMax: mouth.y + u.relief.section / 2,
      zMin: mouth.z - (u.hoodAlongExit - u.axisToBack) - u.relief.length, zMax: mouth.z - (u.hoodAlongExit - u.axisToBack),
    })
  })

  test("-y and +y: the left/right-exit envelope, from the L-com and ShowMeCables figures", () => {
    const l = RIGHT_ANGLE_PLUG.leftRight
    const minus = rightAnglePlugVolumes(j1, "-y")
    expect(minus.map((v) => v.name)).toEqual(["Seed USB-C right-angle plug, cable -y: head and strain relief"])
    expectBox(box3(named(minus, "head and strain relief")), {
      xMin: mouth.x, xMax: mouth.x + l.hoodDepth, yMin: mouth.y - l.toReliefEnd, yMax: mouth.y + l.backFromAxis,
      zMin: mouth.z - l.thickness / 2, zMax: mouth.z + l.thickness / 2,
    })
    expectBox(box3(named(rightAnglePlugVolumes(j1, "+y"), "head and strain relief")), {
      xMin: mouth.x, xMax: mouth.x + l.hoodDepth, yMin: mouth.y - l.backFromAxis, yMax: mouth.y + l.toReliefEnd,
      zMin: mouth.z - l.thickness / 2, zMax: mouth.z + l.thickness / 2,
    })
  })

  test("the figures are the drawings' own, and every volume cites fetched drawings", () => {
    expect(RIGHT_ANGLE_PLUG.upDown).toMatchObject({ hoodDepth: 20, hoodWidth: 12.55, hoodAlongExit: 13.9 })
    expect(RIGHT_ANGLE_PLUG.leftRight).toMatchObject({ hoodDepth: 19.95, toReliefEnd: 39.8 })
    for (const t of ["-z", "-y", "+y"] as const) {
      for (const v of rightAnglePlugVolumes(j1, t)) {
        const ids = citedDocuments(v.source)
        expect({ v: v.name, cites: ids.length > 0, unknown: ids.filter((id) => FETCHED_DOCUMENTS[id] === undefined) }).toEqual({ v: v.name, cites: true, unknown: [] })
        expect(v.source).toContain("J1 at (80.137, 71.983054, 90, bottom)")
      }
    }
  })

  test("the -z cable leaves through the open back: past the back plate's face, which G321 takes off whenever it is plugged in", () => {
    const relief = box3(named(rightAnglePlugVolumes(j1, "-z"), "strain relief"))
    expect(relief.zMin).toBeLessThan(BOX.z.backPlateCentreFace.value)
  })
})

describe("what G320 changed in the Seed's volumes", () => {
  test("seedVolumes no longer carries the straight plug; the owner's options are the three turns the board does not block", () => {
    expect(seedVolumes(j1).map((v) => v.name).sort()).toEqual(["Seed body", "Seed underside", "debug cable connector"])
    expect(OWNER_SEED_VOLUMES.some((v) => /plug/i.test(v.name))).toBe(false)
    expect(Object.keys(OWNER_USB_PLUG_OPTIONS).sort()).toEqual(["+y", "-y", "-z"])
    expect(OWNER_USB_PLUG_OPTIONS).toEqual(seedUsbPlugOptions(j1))
  })

  test("the straight plug survives only as straightUsbPlugVolume, for the layout-B studies that recorded why the Seed moved", () => {
    expect(straightUsbPlugVolume(j1).name).toBe("USB-C plug (straight, superseded for the Seed by G320)")
  })
})
