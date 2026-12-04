/**
 * THE HEIGHT CHECK (`tools/pcb/height-check.ts`, plan 2 Task 9, Review Focus 5), in the z frame of
 * circuits/h7-seed-prototype/layout/box.ts (z 0 at the main board's top face, up positive).
 *
 * Positive control: pt2399-core's routed fixture with the test layout data (`../fixtures/pcb/layout-checks/`), where
 * every part fits. Negative controls: a test figure raised past the panel; and on a scratch copy of the h7 Seed
 * prototype's committed board, its 8 mm electrolytic (C5, 13.0 above the face) moved under POS1's pot (RV5). Then the
 * h7 board as committed, for the rulings that are about it: an open height is a refusal naming the part (R38); the
 * owner's decisions G319 and G322 applied by name; and the Seed's tallest part against the back plate, said plainly.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { LAYOUT_DATA_SOURCE } from "../../circuits/h7-seed-prototype/layout/layout-data.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOARD_CONTROL_FITS } from "../../circuits/h7-seed-prototype/manifest.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-prototype/board.ts"
import { heightsFit, heightVerdict, type HeightFinding } from "../../tools/pcb/height-check.ts"
import { boxRules, heightRules } from "../../tools/pcb/height-rules.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { H7_BOARD, movePart, ptLayoutData, ROUTED_BOARD, stageH7 } from "./layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const h7 = layoutData(LAYOUT_DATA_SOURCE.panel, "h7 layout data")
const h7Rules = heightRules(h7.heights, "h7 heights")
const h7Box = boxRules(h7.box, "h7 box")
const main = BOARD_GEOMETRY_SOURCE.panel.crossBoard?.boards.find((b) => b.name === "main")?.outline
const related = BOARD_CONTROL_FITS.map((a) => Object.values(a.options).flat().map((id) => DESIGNATORS[id] ?? id))
const h7Options = { related, ...(main !== undefined ? { mainBoard: main } : {}) }
const of = (findings: readonly HeightFinding[], ref: string): readonly HeightFinding[] => findings.filter((f) => f.ref === ref)

describe("the height check", () => {
  test("heights fit their rooms", () => {
    // Positive control: every part of the routed fixture under the test figures.
    const data = ptLayoutData()
    const fits = heightsFit(ROUTED_BOARD, heightRules(data.heights, "test heights"), boxRules(data.box, "test box"), data.volumes, { related: [] })
    expect(fits.filter((f) => f.status !== "fits" && f.status !== "hardware")).toEqual([])
    expect(heightVerdict(fits)).toBe("pass")
    expect(of(fits, "U1").map((f) => f.status)).toContain("fits")

    // Negative control, past the panel: the DIP-16's test figure raised to 12.
    const raised = ptLayoutData()
    const rules = heightRules(raised.heights, "test heights")
    const tall = { ...rules, partHeights: { ...rules.partHeights, "Package_DIP:DIP-16_W7.62mm": { above: 12, below: 1.4, source: "test figure" } } }
    const over = of(heightsFit(ROUTED_BOARD, tall, boxRules(raised.box, "test box"), raised.volumes, { related: [] }), "U1")
    const panel = over.find((f) => f.status === "exceeds")
    expect(panel?.region).toBe("top face, to the panel's inner face")
    expect(panel?.detail).toContain("12")
    expect(panel?.detail).toContain("10.7")

    // Negative control, Review Focus 5: a tall electrolytic under POS1's pot body (RV5's shaft at (28.5, 22)).
    const board = stageH7(path.join(freshTempScratch("heights-pos1-"), "board"))
    movePart(board, "C5", 28.5, 24, 0, "top")
    const findings = heightsFit(board, h7Rules, h7Box, h7.volumes, h7Options)
    const underPot = of(findings, "C5").find((f) => f.region === "under RV5's body")
    expect(underPot?.status).toBe("exceeds")
    expect(underPot?.detail).toContain("13")
    expect(underPot?.detail).toContain("1.1")
    expect(heightVerdict(findings)).toBe("fail")
  }, 60_000)

  test("an open height is a refusal naming the part, never a pass (R38)", () => {
    const findings = heightsFit(H7_BOARD, h7Rules, h7Box, h7.volumes, h7Options)
    const open = findings.filter((f) => f.status === "open")
    // R1-R4 are on the axial resistor footprint, whose height is open (heights.ts OPEN_HEIGHTS).
    expect(open.map((f) => f.ref)).toContain("R1")
    for (const f of open) expect(f.detail).toContain("height not on record")
    expect(heightVerdict(findings)).not.toBe("pass")
  })

  test("the owner's decisions G319 and G322 are applied by name, with the decision cited", () => {
    const findings = heightsFit(H7_BOARD, h7Rules, h7Box, h7.volumes, h7Options)
    const g319 = findings.filter((f) => f.status === "exempt" && f.detail.includes("G319"))
    expect(g319.map((f) => f.ref).some((r) => r === "J1" || r === "J2")).toBe(true)
    const g322 = findings.filter((f) => f.status === "exempt" && f.detail.includes("G322"))
    expect(g322.map((f) => f.ref)).toContain("RV7")
    for (const f of [...g319, ...g322]) expect(f.detail).toContain("owner decision")
  })

  test("the Seed's tallest part is said plainly against the back plate", () => {
    const findings = heightsFit(H7_BOARD, h7Rules, h7Box, h7.volumes, h7Options)
    const seed = of(findings, "Seed").find((f) => f.region.startsWith("the Seed's tallest part"))
    expect(seed?.status).toBe("fits")
    // The Seed's tallest point is 6.934 past its PCB, seated 8.52 below the underside: z -17.054, against the back
    // plate's centre face at z -20.3 (box.ts).
    expect(seed?.detail).toContain("clears the back plate by 3.246")
  })
})
