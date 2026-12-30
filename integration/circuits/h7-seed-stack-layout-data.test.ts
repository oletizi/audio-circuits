/**
 * THE STACK BOARDS' LAYOUT DATA, AS A RUN LOADS IT (plan 4 Task 6's runner prerequisite): each of the six module boards'
 * pcb-board.json names circuits/h7-seed-stack/layout/layout-data.ts, the bench profile reads from it, and the run's
 * heights, volumes and faces checks run on the committed board instead of refusing.
 *
 * NEGATIVE CONTROL (plan 4 Review Focus 2): on a scratch copy of the I/O board, a part given a height 1 over the 13.6
 * limit (the 5 mm disc footprint at 14.6, a test figure: no real part on it is that tall) is refused where another board
 * can stand over it, and is not held to the limit in the strip east of x 60, which only the 65-wide I/O board covers
 * (placement-rules.json heights.where_it_binds). The committed boards are only read.
 *
 * NEGATIVE CONTROL, A PART OFF THE BOARD (review S2), through the path a run takes (pcb-board.json, layoutCheckInputs,
 * heightsResult): on a scratch copy of the bypass board with every part placed on it, the heights pass; bypass Q1 at
 * 14.6 parked at y 127-132, below the 86-deep outline, is unchecked and the heights are refused, never passed; the same
 * Q1 on the board under the other boards fails. On the committed boards, whose parts are still parked, the heights are
 * refused for exactly the parked parts.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { LAYOUT_DATA_SOURCE } from "../../circuits/h7-seed-stack/layout/layout-data.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import type { HeightFinding } from "../../tools/pcb/height-check.ts"
import { placeAnchors } from "../../tools/pcb/place-anchors.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { movePart } from "../../tests/pcb/layout-checks-fixture.ts"
import { loadPcbBoardConfig, type PcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { readBoardBodies } from "../../tools/pcb/board-bodies.ts"
import { heightsFit, heightVerdict } from "../../tools/pcb/height-check.ts"
import { layoutCheckInputs, layoutCheckInputsFrom } from "../../tools/pcb/layout-check-inputs.ts"
import { layoutData, loadLayoutData } from "../../tools/pcb/layout-data.ts"
import { loadModelBoardInputs } from "../../tools/pcb/model-source.ts"
import { BENCH_LAYOUT_CHECKS, facesResult, heightsResult, layoutCheckNames, volumesResult } from "../../tools/pcb/run-checks-layout.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")
const MODULE = path.join(REPO, "circuits/h7-seed-stack/layout/layout-data.ts")
const dirOf = (board: LaidOutBoard): string => path.join(REPO, "drafted/h7-seed-stack", `h7-seed-stack-${board.replace("_", "-")}`)
const boardFile = (config: PcbBoardConfig): string => path.join(config.dir, `${config.basename}.kicad_pcb`)

describe("each stack board's pcb-board.json names the stack's layout data", () => {
  for (const board of LAID_OUT_BOARDS) {
    test(`${board}: the bench profile with the stack's face limits, and the run lists faces`, async () => {
      const config = loadPcbBoardConfig(dirOf(board))
      expect(config.layoutData).toBe(MODULE)
      expect(config.geometryBoard).toBe(board)
      const data = await loadLayoutData(config)
      expect(data.bench?.fittedFace).toBe("top")
      expect(data.bench?.faceLimits?.above.limit).toBe(13.6)
      expect(data.bench?.faceLimits?.above.where.length).toBe(board === "seed" ? 0 : 5)
      expect(data.bench?.faceLimits?.leads.limit).toBe(1.4)
      expect(await layoutCheckNames(config)).toEqual([...BENCH_LAYOUT_CHECKS])
      const inputs = await layoutCheckInputs(config)
      expect(inputs.profile.kind).toBe("bench")
      expect(inputs.population.alternatives).toEqual([])
      expect(inputs.rules.seed === null).toBe(board !== "seed")
    }, 120_000)
  }
})

describe("the Seed board's volumes are seed.access's three, at the pose in force", () => {
  test("names, permits and plan as placement-rules.json seed.access states them", () => {
    const volumes = LAYOUT_DATA_SOURCE.seed.volumes
    expect(volumes.map((v) => v.name)).toEqual(["Seed body", "USB-C plug (straight)", "debug cable connector"])
    for (const v of volumes) expect(v.permits).toEqual(["J1", "J2"])
    const box = (name: string): readonly number[] => {
      const v = volumes.find((x) => x.name === name)
      if (v === undefined) throw new Error(`no volume ${name}`)
      const xs = v.polygon.map((p) => p.x)
      const ys = v.polygon.map((p) => p.y)
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), v.zMin, v.zMax].map((n) => Math.round(n * 1000) / 1000)
    }
    // The figures seed.access prints, to the two or three places it prints them.
    expect(box("Seed body").map((n) => Math.round(n * 100) / 100)).toEqual([19.35, 37.35, 1.28, 53.73, 8.52, 15.45])
    expect(box("USB-C plug (straight)").map((n) => Math.round(n * 100) / 100)).toEqual([21.93, 34.78, 53.73, 88.73, 7.27, 14.27])
    expect(box("debug cable connector").map((n) => Math.round(n * 100) / 100)).toEqual([25.84, 30.93, 35.48, 46.02, 11.65, 16.88])
    for (const board of LAID_OUT_BOARDS.filter((b) => b !== "seed")) expect(LAYOUT_DATA_SOURCE[board].volumes).toEqual([])
  })
})

const isAnchor = (ref: string): boolean => /^(J38|J39|MH\d|J1|J2)$/.test(ref)
const readFindings = (dir: string): readonly HeightFinding[] => {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(dir, "heights.json"), "utf8"))
  if (!Array.isArray(raw)) throw new Error("heights.json is not an array")
  return raw.map((f: unknown): HeightFinding => {
    if (typeof f !== "object" || f === null) throw new Error("a heights.json finding is not an object")
    const get = (k: string): string => String(Reflect.get(f, k))
    const status = get("status")
    if (status !== "fits" && status !== "exceeds" && status !== "unchecked" && status !== "open" && status !== "hardware" && status !== "exempt") throw new Error(`unexpected status ${status}`)
    return { ref: get("ref"), region: get("region"), status, detail: get("detail") }
  })
}

describe("the run's heights, volumes and faces on the committed boards", () => {
  for (const board of LAID_OUT_BOARDS) {
    test(`${board}: volumes and faces pass; the heights are refused for exactly the parts still parked off the board`, async () => {
      const config = loadPcbBoardConfig(dirOf(board))
      const inputs = await layoutCheckInputs(config)
      const ctx = { final: boardFile(config), logDir: freshTempScratch(`stack-layout-data-${board}-`) }
      const heights = heightsResult(ctx, inputs)
      expect(heights.status).toBe("refused")
      expect(heights.detail).not.toContain("face rooms")
      expect(heights.detail.includes("the Seed against the back plate")).toBe(board === "seed")
      const parked = readBoardBodies(boardFile(config)).filter((b) => !b.boardOnly && !isAnchor(b.ref)).map((b) => b.ref).sort()
      const unchecked = readFindings(ctx.logDir).filter((f) => f.status === "unchecked").map((f) => f.ref).sort()
      expect(unchecked).toEqual(parked)
      expect(parked.length).toBeGreaterThan(0)
      expect(volumesResult(ctx, inputs).status).toBe("pass")
      expect(facesResult(ctx, inputs).status).toBe("pass")
    }, 120_000)
  }
})

describe("negative control: a part off the board is refused, never passed, through the run's own path", () => {
  test("bypass: all placed passes; Q1 at 14.6 parked at y 127-132 is unchecked and refused; Q1 at 14.6 on the board fails", async () => {
    const config = loadPcbBoardConfig(dirOf("bypass"))
    const scratch = freshTempScratch("stack-offboard-control-")
    const board = path.join(scratch, path.basename(boardFile(config)))
    fs.copyFileSync(boardFile(config), board)
    // Every part placed inside the 60 x 86 outline (overlaps do not matter to the height check).
    const grid: Readonly<Record<string, readonly [number, number]>> = {
      R9: [10, 50], R10: [10, 56], D3: [10, 62], D4: [10, 68], D5: [10, 74], D6: [25, 50], Q1: [25, 58], K1: [25, 64], K2: [35, 64],
    }
    placeAnchors(board, Object.entries(grid).map(([ref, [x, y]]) => ({ ref, x, y, rotation: 0, side: "top" })))
    expect(readBoardBodies(board).filter((b) => !b.boardOnly && !isAnchor(b.ref)).map((b) => b.ref).sort()).toEqual(Object.keys(grid).sort())

    const inputs = await layoutCheckInputs(config)
    const allOn = { final: board, logDir: freshTempScratch("stack-offboard-placed-") }
    expect(heightsResult(allOn, inputs).status).toBe("pass")

    const TO92 = "Package_TO_SOT_THT:TO-92_Inline"
    const tall = { ...inputs, rules: { ...inputs.rules, partHeights: { ...inputs.rules.partHeights, [TO92]: { above: 14.6, below: 1.4, source: "test figure: 1 over the 13.6 limit" } } } }

    movePart(board, "Q1", 30, 130, 0, "top")
    const ys = (readBoardBodies(board).find((b) => b.ref === "Q1")?.courtyard ?? []).flat().map((p) => p.y)
    expect(Math.min(...ys)).toBeGreaterThan(86)
    const off = { final: board, logDir: freshTempScratch("stack-offboard-parked-") }
    const parked = heightsResult(off, tall)
    expect(parked.status).toBe("refused")
    expect(parked.detail).toContain("unchecked Q1")
    const q1 = readFindings(off.logDir).filter((f) => f.ref === "Q1")
    expect(q1.map((f) => f.status)).toEqual(["unchecked"])

    movePart(board, "Q1", 25, 58, 0, "top")
    const on = { final: board, logDir: freshTempScratch("stack-offboard-over-") }
    expect(heightsResult(on, tall).status).toBe("fail")
  }, 180_000)
})

describe("negative control: a part 1 over the limit where it binds is refused", () => {
  test("io: the 5 mm disc at 14.6 under the other boards exceeds; in the strip only io covers it is not held", async () => {
    const config = loadPcbBoardConfig(dirOf("io"))
    const scratch = freshTempScratch("stack-limit-control-")
    const board = path.join(scratch, path.basename(boardFile(config)))
    fs.copyFileSync(boardFile(config), board)
    const raw = LAYOUT_DATA_SOURCE.io
    const DISC = "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm"
    const disc = raw.heights
    if (typeof disc !== "object" || disc === null) throw new Error("io heights is not an object")
    const partHeights: unknown = Reflect.get(disc, "partHeights")
    if (typeof partHeights !== "object" || partHeights === null) throw new Error("io partHeights is not an object")
    const over = { ...raw, heights: { ...disc, partHeights: { ...partHeights, [DISC]: { above: 14.6, below: 1.4, source: "test figure: 1 over the 13.6 limit" } } } }
    const inputs = layoutCheckInputsFrom(layoutData(over, "io, a disc over the limit"), await loadModelBoardInputs(config), { layoutData: "test", model: "io" })
    const judge = () => heightsFit(board, inputs.rules, inputs.profile, inputs.data.volumes, { related: inputs.related })

    // Under every other board's rectangle (x < 60, y < 86).
    movePart(board, "C81", 30, 50, 0, "top")
    const under = judge().filter((f) => f.ref === "C81" && f.region.startsWith("top face"))
    expect(under.map((f) => f.status)).toEqual(["exceeds"])
    expect(heightVerdict(judge())).toBe("fail")

    // Turned to run north-south in the strip east of x 60, which no other board covers.
    movePart(board, "C81", 62.5, 50, 90, "top")
    const c81 = readBoardBodies(board).find((b) => b.ref === "C81")
    const xs = (c81?.courtyard ?? []).flat().map((p) => p.x)
    expect(Math.min(...xs)).toBeGreaterThan(60)
    const clear = judge().filter((f) => f.ref === "C81" && f.region.startsWith("top face"))
    expect(clear.map((f) => f.status)).toEqual(["fits"])
    expect(clear[0]?.detail).toContain("does not bind")
  }, 180_000)
})
