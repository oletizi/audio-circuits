/**
 * THE ANCHOR CHECK (`tools/pcb/anchors-check.ts`, plan 2 Task 9, Review Focus 1), on the h7 Seed prototype's committed
 * board and on scratch copies of it with one part moved by pcbnew. Controller ruling R37: every anchor in
 * `layout/anchors.ts` (through the board geometry) and the owner-placed J1/J2 are held to position, rotation and side
 * exactly.
 */
import { afterAll, describe, expect, test } from "bun:test"
import { pausedBoxTest } from "../support/box-paused.ts"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { anchorsUnmoved, declaredAnchors } from "../../tools/pcb/anchors-check.ts"
import { H7_BOARD, H7_DIR, movePart, sha256Of, stageH7 } from "./layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

describe("the anchor check", () => {
  pausedBoxTest("anchors survive the run", async () => {
    const anchors = await declaredAnchors(H7_DIR)
    const refs = anchors.map((a) => a.ref)
    // R37: the enclosure anchors and the owner-placed sockets are all held.
    for (const ref of ["RV5", "RV7", "SW1", "J4", "J5", "K1", "D8", "J19", "SW7", "J1", "J2"]) expect(refs).toContain(ref)

    const before = sha256Of(H7_BOARD)
    expect(anchorsUnmoved(H7_BOARD, anchors)).toEqual([])
    expect(sha256Of(H7_BOARD)).toBe(before)

    // Negative control: one anchor moved by 0.01 mm.
    const rv7 = anchors.find((a) => a.ref === "RV7")
    if (rv7 === undefined) throw new Error("RV7 is not among the declared anchors")
    const moved = stageH7(path.join(freshTempScratch("anchors-rv7-"), "board"))
    movePart(moved, "RV7", rv7.x + 0.01, rv7.y, rv7.rotation, rv7.side)
    const found = anchorsUnmoved(moved, anchors)
    expect(found).toHaveLength(1)
    expect(found[0]).toContain("RV7: position")

    // Second control (R37): an owner-placed socket moved by 0.01 mm.
    const j2 = anchors.find((a) => a.ref === "J2")
    if (j2 === undefined) throw new Error("J2 is not among the declared anchors")
    const socket = stageH7(path.join(freshTempScratch("anchors-j2-"), "board"))
    movePart(socket, "J2", j2.x, j2.y + 0.01, j2.rotation, j2.side)
    const sockets = anchorsUnmoved(socket, anchors)
    expect(sockets).toHaveLength(1)
    expect(sockets[0]).toContain("J2: position")

    // A turn and a flip are moves too.
    const turned = stageH7(path.join(freshTempScratch("anchors-turn-"), "board"))
    movePart(turned, "SW1", anchors.find((a) => a.ref === "SW1")?.x ?? Number.NaN, anchors.find((a) => a.ref === "SW1")?.y ?? Number.NaN, 90, "bottom")
    const turns = anchorsUnmoved(turned, anchors)
    expect(turns).toHaveLength(1)
    expect(turns[0]).toContain("SW1: rotation")
    expect(turns[0]).toContain("side bottom, recorded top")
  }, 60_000)

  test("a check over no anchors refuses rather than passing on nothing", () => {
    expect(() => anchorsUnmoved(H7_BOARD, [])).toThrow("no anchors were given")
  })
})
