/**
 * THE FACE CHECK (`tools/pcb/face-check.ts`; h7 Seed bench board plan, Task 6, Review Focus 5; spec ruling 6: every
 * fitted part on the top face, the board codec's unfitted surface-mount footprints on either face, by room; controller
 * ruling R6, fix round 1: a part fitted in ANY configuration is held, so a through-hole part unfitted in seed-default but
 * fitted in board-codec does not escape).
 *
 * On pt2399-core's routed fixture with the test manifest (`../fixtures/pcb/layout-checks/`): a fitted resistor flipped
 * to B.Cu fails, named; C9, not fitted in seed-default but fitted in board-codec in the test manifest, is through-hole,
 * so flipped there it fails too (R6). A surface-mount part fitted only in board-codec passes on B.Cu, held on bodies
 * built for the purpose (the fixture has no surface-mount part). And on the bench model's own manifest: its board codec
 * U8 (the PCM3060 in TSSOP-28) and the codec-path test pads are fitted only in board-codec, while the Seed sockets are
 * fitted in seed-default.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { DESIGNATORS as BENCH_DESIGNATORS } from "../../circuits/h7-seed-bench/board.ts"
import { CODEC_PATH_IDS, MANIFEST as BENCH_MANIFEST } from "../../circuits/h7-seed-bench/manifest.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import type { BoardBody } from "../../tools/pcb/board-bodies.ts"
import { faceFindings, facesFitted, fittedOnFace, partsOnFace } from "../../tools/pcb/face-check.ts"
import { population } from "../../tools/pcb/kept-parts-check.ts"
import { movePart, ptLayoutData, ROUTED_BOARD, stageRouted } from "./layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const body = (ref: string, side: "top" | "bottom", through: boolean): BoardBody => ({
  ref, fpid: through ? "test:THT" : "test:SMD", side, x: 0, y: 0, rotation: 0, locked: false, boardOnly: false, courtyard: [],
  pads: [{ number: "1", net: "", x: 0, y: 0, through, island: 0 }],
})

describe("the face check", () => {
  test("a fitted part on B.Cu fails the face check; an unfitted SMD codec part there passes", () => {
    const manifest = population(ptLayoutData().population, "pt2399-layout-data.json population")
    const fitted = facesFitted(manifest, DESIGNATORS, Object.values(DESIGNATORS))
    expect(fitted.seedDefault).toContain("R1")
    expect(fitted.seedDefault).not.toContain("C9")
    expect(fitted.otherConfigurations).toEqual(["C9"])
    expect(fittedOnFace(ROUTED_BOARD, fitted, "top")).toEqual([])

    const board = stageRouted(path.join(freshTempScratch("face-check-"), "board"))
    movePart(board, "R1", 97.0, 58.4, 0, "bottom")
    const findings = fittedOnFace(board, fitted, "top")
    expect(findings.length).toBe(1)
    expect(findings[0]).toContain("R1")
    expect(findings[0]).toContain("B.Cu")

    // A fitted part missing from the board is a finding, not a silent pass.
    expect(partsOnFace(ROUTED_BOARD, ["R1", "R99"], "top")).toEqual([expect.stringContaining("R99")])

    // Surface-mount and fitted only outside seed-default: either face, by room (spec ruling 6).
    const smd = faceFindings([body("U8", "bottom", false)], { seedDefault: [], otherConfigurations: ["U8"], others: ["board-codec"] }, "top", "test bodies")
    expect(smd).toEqual([])
    // The same surface-mount part fitted in seed-default is held to the top.
    expect(faceFindings([body("U8", "bottom", false)], { seedDefault: ["U8"], otherConfigurations: [], others: ["board-codec"] }, "top", "test bodies")).toEqual([expect.stringContaining("U8")])

    // The bench model: its codec and the codec-path test pads are fitted only in board-codec; the Seed sockets in seed-default.
    const bench = population(BENCH_MANIFEST, "bench manifest")
    const benchFitted = facesFitted(bench, BENCH_DESIGNATORS, Object.values(BENCH_DESIGNATORS))
    expect(BENCH_DESIGNATORS["codec_u_codec"]).toBe("U8")
    expect(benchFitted.seedDefault).not.toContain("U8")
    expect(benchFitted.otherConfigurations).toContain("U8")
    expect(benchFitted.seedDefault).toContain("J1")
  })

  test("a through-hole part unfitted in seed-default but fitted in board-codec fails on B.Cu (R6)", () => {
    const manifest = population(ptLayoutData().population, "pt2399-layout-data.json population")
    const fitted = facesFitted(manifest, DESIGNATORS, Object.values(DESIGNATORS))
    const board = stageRouted(path.join(freshTempScratch("face-check-r6-"), "board"))
    movePart(board, "C9", 76.2, 75.5, 90, "bottom")
    const findings = fittedOnFace(board, fitted, "top")
    expect(findings).toEqual([expect.stringContaining("C9")])
    expect(findings[0]).toContain("board-codec")

    // On the bench model: a codec-path test pad (through-hole) is fitted only in board-codec, so it is held too.
    const bench = population(BENCH_MANIFEST, "bench manifest")
    const benchFitted = facesFitted(bench, BENCH_DESIGNATORS, Object.values(BENCH_DESIGNATORS))
    const pad = CODEC_PATH_IDS.find((id) => id.includes("_tp_"))
    if (pad === undefined) throw new Error("the bench's codec path carries no test pad; this test's premise is gone")
    const ref = BENCH_DESIGNATORS[pad]
    if (ref === undefined) throw new Error(`${pad} has no designator`)
    expect(benchFitted.otherConfigurations).toContain(ref)
    expect(faceFindings([body(ref, "bottom", true)], benchFitted, "top", "test bodies").filter((f) => f.startsWith(`${ref} `))).toEqual([expect.stringContaining("board-codec")])
  })
})
