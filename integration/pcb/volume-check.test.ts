/**
 * THE VOLUME CHECK (`tools/pcb/volume-check.ts`, plan 2 Task 9): no part body intersects a mechanical volume in three
 * dimensions unless the volume permits it. Copper is not looked at.
 *
 * Controller ruling R36 (no module outline: the Seed's own volumes at the owner's pose stand in for it): J1 and J2
 * inside the Seed's footprint pass, and an unrelated underside body inside the Seed's volume is refused, on the h7
 * Seed prototype's board. Controller ruling R35 (G325 removes the USB plug from the checks): the two elevated-volume
 * controls are run on a synthetic volume over pt2399-core's routed fixture, never on the plug, and the h7 board's
 * volumes carry none of the plug's.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { LAYOUT_DATA_SOURCE } from "../../circuits/h7-seed-prototype/layout/layout-data.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { OWNER_SEED_VOLUMES, OWNER_USB_PLUG_OPTIONS } from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { boxRules, heightRules } from "../../tools/pcb/height-rules.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { volumesClear, volumeVerdict } from "../../tools/pcb/volume-check.ts"
import { H7_BOARD, movePart, ptLayoutData, ROUTED_BOARD, stageH7, testVolume } from "../../tests/pcb/layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const h7 = layoutData(LAYOUT_DATA_SOURCE.panel, "h7 layout data")
const main = BOARD_GEOMETRY_SOURCE.panel.crossBoard?.boards.find((b) => b.name === "main")?.outline
const h7Options = main !== undefined ? { mainBoard: main } : {}

const ptCheck = (volumes: ReturnType<typeof testVolume>[]) => {
  const data = ptLayoutData(volumes)
  return volumesClear(ROUTED_BOARD, data.volumes, heightRules(data.heights, "test heights"), boxRules(data.box, "test box"), {})
}

describe("the volume check", () => {
  test("the h7 board's volumes are the collars and the Seed's own, and none of the USB plug's (R35)", () => {
    const names = h7.volumes.map((v) => v.name)
    for (const v of OWNER_SEED_VOLUMES) expect(names).toContain(v.name)
    const plug = Object.values(OWNER_USB_PLUG_OPTIONS).flatMap((vs) => (vs ?? []).map((v) => v.name))
    expect(plug.length).toBeGreaterThan(0)
    for (const p of plug) expect(names).not.toContain(p)
  })

  test("J1 and J2 inside the Seed's footprint pass; an unrelated underside body inside the Seed's volume is refused (R36)", () => {
    const committed = volumesClear(H7_BOARD, h7.volumes, heightRules(h7.heights, "h7 heights"), boxRules(h7.box, "h7 box"), h7Options)
    expect(committed.filter((f) => f.ref === "J1" || f.ref === "J2")).toEqual([])

    // The 8 mm electrolytic (13.0 below the underside) on the underside under the middle of the Seed's plan.
    const board = stageH7(path.join(freshTempScratch("volumes-seed-"), "board"))
    movePart(board, "C5", 56, 64, 0, "bottom")
    const findings = volumesClear(board, h7.volumes, heightRules(h7.heights, "h7 heights"), boxRules(h7.box, "h7 box"), h7Options)
    const c5 = findings.filter((f) => f.ref === "C5" && f.status === "intersects").map((f) => f.volume)
    expect(c5).toContain("Seed underside")
    expect(c5).toContain("Seed body")
    expect(volumeVerdict(findings)).toBe("fail")
  }, 60_000)

  /**
   * The hung boards' z at 10.7 (CR-SEED-HUNG-STANDOFF's build B: top face 18.80 below the panel, z -8.1), as a TEST
   * FIGURE only: at this prototype's board depth 8.4 the stack is the owner's open question (CR-SEED-BOARD-DEPTH), and
   * the layout data states it open. The frame logic is exercised on this figure; the h7 data is held to refuse.
   */
  const AT_10_7 = -8.1
  const rulesAt = (zTop: number) => {
    const rules = heightRules(h7.heights, "h7 heights")
    return { ...rules, hungBoards: rules.hungBoards.map((h) => ({ ...h, zTop })) }
  }

  test("OPEN (owner): with the hung boards' z open, every hung-board part meeting a volume is open, never judged or passed", () => {
    const rules = heightRules(h7.heights, "h7 heights")
    const box = boxRules(h7.box, "h7 box")
    for (const h of rules.hungBoards) expect(h.zTop).toEqual({ open: expect.stringContaining("OPEN OWNER QUESTION, the hung footswitch boards") })
    const committed = volumesClear(H7_BOARD, h7.volumes, rules, box, h7Options)
    for (const ref of ["SW7", "SW8", "J13", "J15"]) {
      const fs = committed.filter((f) => f.ref === ref)
      expect({ ref, statuses: fs.map((f) => f.status) }).toEqual({ ref, statuses: ["open"] })
      expect(fs[0]?.detail).toContain("CR-SEED-BOARD-DEPTH")
    }
    expect(volumeVerdict(committed)).not.toBe("pass")
  })

  test("the hung boards' parts are judged in their own z frame and in the box's plan (R42), on a test z", () => {
    const rules = rulesAt(AT_10_7)
    const box = boxRules(h7.box, "h7 box")
    const committed = volumesClear(H7_BOARD, h7.volumes, rules, box, h7Options)
    for (const ref of ["SW7", "SW8", "J13", "J15"]) expect(committed.filter((f) => f.ref === ref)).toEqual([])
    // A test volume in the box's frame round FSW1's axis (25.5, 77), at the height SW7's body occupies under the main
    // board (its hung board's top face at the test z -8.1, the switch 4.5 tall): SW7 is refused in it.
    const probe = testVolume("test volume over FSW1's switch", 22.5, 28.5, 74, 80, -6, -5)
    const hit = volumesClear(H7_BOARD, [...h7.volumes, probe], rules, box, h7Options).find((f) => f.ref === "SW7")
    expect(hit?.status).toBe("intersects")
    expect(hit?.volume).toBe(probe.name)
  })

  test("each hung board's own body is judged against every volume (I1); G331's Seed move took the Seed's plan off both", () => {
    const box = boxRules(h7.box, "h7 box")
    // Before G331 each hung board's substrate lay inside the Seed's underside layer in plan and z (FSW1 by 7.08 x 2.83,
    // FSW2 by 6.41 x 2.83; Task 9b review I1). The Seed moved 3.834 toward the rear wall and no plan overlap with its
    // volumes remains: at the test z no hung-board finding. With the z open, each board's plan still meets its own
    // collar (above the main board), and that is reported open, not passed: the data does not say where the board is.
    expect(volumesClear(H7_BOARD, h7.volumes, rulesAt(AT_10_7), box, h7Options).filter((f) => f.ref.endsWith("hung board"))).toEqual([])
    const openFindings = volumesClear(H7_BOARD, h7.volumes, heightRules(h7.heights, "h7 heights"), box, h7Options).filter((f) => f.ref.endsWith("hung board"))
    expect(openFindings.map((f) => `${f.ref} / ${f.volume}: ${f.status}`).sort()).toEqual(["FSW1 hung board / collar FSW1: open", "FSW2 hung board / collar FSW2: open"])
    // Controls: a test volume over FSW1's board at its test z is entered by the board itself; with the z open it is open.
    const probe = testVolume("test volume under FSW1", 14, 37, 72, 84, -9, -8.5)
    const hit = volumesClear(H7_BOARD, [...h7.volumes, probe], rulesAt(AT_10_7), box, h7Options).find((f) => f.ref === "FSW1 hung board")
    expect(hit?.status).toBe("intersects")
    const open = volumesClear(H7_BOARD, [...h7.volumes, probe], heightRules(h7.heights, "h7 heights"), box, h7Options).find((f) => f.ref === "FSW1 hung board")
    expect(open?.status).toBe("open")
  })

  test("copper and a low part under an elevated volume, clear of it in z, pass; a tall part reaching into it is refused", () => {
    // C5 (a disc, test figure 4.0 above the face) and the copper round it, under a volume from z 4.5 up.
    const low = ptCheck([testVolume("elevated, over C5", 82, 90, 80, 86, 4.5, 12)])
    expect(low).toEqual([])
    expect(volumeVerdict(low)).toBe("pass")

    // U1 (the DIP-16, test figure 5.08) reaches up into the same height of volume.
    const tall = ptCheck([testVolume("elevated, over U1", 84, 92, 58, 80, 4.5, 12)])
    const u1 = tall.find((f) => f.ref === "U1")
    expect(u1?.status).toBe("intersects")
    expect(u1?.detail).toContain("5.08")
    expect(u1?.detail).toContain("4.5")
    expect(volumeVerdict(tall)).toBe("fail")

    // A volume that permits U1 admits it, and only it.
    expect(ptCheck([testVolume("elevated, over U1", 84, 92, 58, 80, 4.5, 12, ["U1"])]).filter((f) => f.ref === "U1")).toEqual([])
  })

  test("a part whose height is open is refused when its plan meets a volume, never passed", () => {
    const data = ptLayoutData([testVolume("over U1", 84, 92, 58, 80, 4.5, 12)])
    const rules = heightRules(data.heights, "test heights")
    const { "Package_DIP:DIP-16_W7.62mm": _dip, ...rest } = rules.partHeights
    const open = { ...rules, partHeights: rest, openHeights: { "Package_DIP:DIP-16_W7.62mm": "test: not read" } }
    const findings = volumesClear(ROUTED_BOARD, data.volumes, open, boxRules(data.box, "test box"), {})
    expect(findings.find((f) => f.ref === "U1")?.status).toBe("open")
    expect(volumeVerdict(findings)).toBe("refused")
  })
})
