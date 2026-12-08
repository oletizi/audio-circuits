/**
 * THE FACE CHECK (`tools/pcb/face-check.ts`; h7 Seed bench board plan, Task 6, Review Focus 5; spec ruling 6: every
 * fitted part on the top face, the board codec's unfitted surface-mount footprints on either face, by room).
 *
 * On pt2399-core's routed fixture with the test manifest (`../fixtures/pcb/layout-checks/`): a fitted resistor flipped
 * to B.Cu fails, named; C9, not fitted in seed-default in the test manifest, flipped there passes. And on the bench
 * model's own manifest: its board codec (U8, the PCM3060 in TSSOP-28, a surface-mount part not fitted in
 * seed-default) is not among the parts the face check holds to the top, while the Seed sockets are.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { DESIGNATORS as BENCH_DESIGNATORS } from "../../circuits/h7-seed-bench/board.ts"
import { MANIFEST as BENCH_MANIFEST } from "../../circuits/h7-seed-bench/manifest.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { facesFitted, partsOnFace } from "../../tools/pcb/face-check.ts"
import { population } from "../../tools/pcb/kept-parts-check.ts"
import { movePart, ptLayoutData, ROUTED_BOARD, stageRouted } from "./layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

describe("the face check", () => {
  test("a fitted part on B.Cu fails the face check; an unfitted SMD codec part there passes", () => {
    const manifest = population(ptLayoutData().population, "pt2399-layout-data.json population")
    const fitted = facesFitted(manifest, DESIGNATORS, Object.values(DESIGNATORS))
    expect(fitted).toContain("R1")
    expect(fitted).not.toContain("C9")
    expect(partsOnFace(ROUTED_BOARD, fitted, "top")).toEqual([])

    const board = stageRouted(path.join(freshTempScratch("face-check-"), "board"))
    movePart(board, "R1", 97.0, 58.4, 0, "bottom")
    movePart(board, "C9", 76.2, 75.5, 90, "bottom")
    const findings = partsOnFace(board, fitted, "top")
    expect(findings.length).toBe(1)
    expect(findings[0]).toContain("R1")
    expect(findings[0]).toContain("B.Cu")

    // A fitted part missing from the board is a finding, not a silent pass.
    expect(partsOnFace(ROUTED_BOARD, ["R1", "R99"], "top")).toEqual([expect.stringContaining("R99")])

    // The bench model: its codec is surface-mount and not fitted in seed-default, so it may sit on either face.
    const bench = population(BENCH_MANIFEST, "bench manifest")
    const benchFitted = facesFitted(bench, BENCH_DESIGNATORS, Object.values(BENCH_DESIGNATORS))
    expect(BENCH_DESIGNATORS["codec_u_codec"]).toBe("U8")
    expect(benchFitted).not.toContain("U8")
    expect(benchFitted).toContain("J1")
  })
})
