/**
 * THE HEIGHT CHECK (`tools/pcb/height-check.ts`, plan 2 Task 9, Review Focus 5; Task 9b's rulings R39, R42 and the
 * review's M1 and M4), in the z frame of circuits/h7-seed-prototype/layout/box.ts (z 0 at the main board's top face,
 * up positive).
 *
 * Positive control: pt2399-core's routed fixture with the test layout data (`../fixtures/pcb/layout-checks/`), where
 * every part fits. Negative controls: a test figure raised past the panel; and on a scratch copy of the h7 Seed
 * prototype's committed board, its 8 mm electrolytic (C5, 13.0 above the face) moved under POS1's pot (RV5). Then the
 * h7 board as committed: rooms net of the 1 mm tolerance (R39), open heights refused (R38), the hung footswitch boards
 * judged in their own z frame (R42), G319 and G322 with G322's z condition (M4), and the Seed against the back plate.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { LAYOUT_DATA_SOURCE } from "../../circuits/h7-seed-prototype/layout/layout-data.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOARD_CONTROL_FITS } from "../../circuits/h7-seed-prototype/manifest.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-prototype/board.ts"
import { heightsFit, heightVerdict, type HeightFinding, type HeightOptions } from "../../tools/pcb/height-check.ts"
import { boxRules, heightRules } from "../../tools/pcb/height-rules.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { H7_BOARD, movePart, ptLayoutData, ROUTED_BOARD, stageH7 } from "./layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const h7 = layoutData(LAYOUT_DATA_SOURCE.panel, "h7 layout data")
const h7Rules = heightRules(h7.heights, "h7 heights")
const h7Box = boxRules(h7.box, "h7 box")
const main = BOARD_GEOMETRY_SOURCE.panel.crossBoard?.boards.find((b) => b.name === "main")?.outline
const related = BOARD_CONTROL_FITS.map((a) => Object.values(a.options).map((ids) => ids.map((id) => DESIGNATORS[id] ?? id)))
const withMain = (opts: Pick<HeightOptions, "related">): HeightOptions => ({ ...opts, ...(main !== undefined ? { mainBoard: main } : {}) })
const h7Options = withMain({ related })
const of = (findings: readonly HeightFinding[], ref: string): readonly HeightFinding[] => findings.filter((f) => f.ref === ref)
let committed: readonly HeightFinding[] | undefined
const onCommitted = (): readonly HeightFinding[] => (committed ??= heightsFit(H7_BOARD, h7Rules, h7Box, h7.volumes, h7Options))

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
    expect(panel?.detail).toContain("9.7")

    // Negative control, Review Focus 5: a tall electrolytic under POS1's pot body (RV5's shaft at (28.5, 22)). The room
    // is the can's 1.6 above the face, net of the 1 mm tolerance (R39): 0.6.
    const board = stageH7(path.join(freshTempScratch("heights-pos1-"), "board"))
    movePart(board, "C5", 28.5, 24, 0, "top")
    const findings = heightsFit(board, h7Rules, h7Box, h7.volumes, h7Options)
    const underPot = of(findings, "C5").find((f) => f.region === "under RV5's body")
    expect(underPot?.status).toBe("exceeds")
    expect(underPot?.detail).toContain("13")
    expect(underPot?.detail).toContain("0.6")
    expect(heightVerdict(findings)).toBe("fail")

    // M1: a part is excused under a pot only when it is in ANOTHER option of the pot's alternative. In the pot's own
    // option it is fitted with the pot, and is judged.
    const sameOption = heightsFit(board, h7Rules, h7Box, h7.volumes, withMain({ related: [[["RV5", "C5"]]] }))
    expect(of(sameOption, "C5").find((f) => f.region === "under RV5's body")?.status).toBe("exceeds")
    const otherOption = heightsFit(board, h7Rules, h7Box, h7.volumes, withMain({ related: [[["RV5"], ["C5"]]] }))
    expect(of(otherOption, "C5").find((f) => f.region === "under RV5's body")).toBeUndefined()
  }, 60_000)

  test("every room is net of the 1 mm tolerance, both figures printed (R39)", () => {
    const findings = onCommitted()
    // The LEDs have no source that puts them through the panel: 9.85 against 10.7 less 1.0 fails.
    const led = of(findings, "D8").find((f) => f.region === "top face, to the panel's inner face")
    expect(led?.status).toBe("exceeds")
    expect(led?.detail).toContain("9.85")
    expect(led?.detail).toContain("9.7")
    // The pots' mounting face seats on the panel by EC-BOARD-HEIGHT; the buttons pass it by EC-BUTTON.
    expect(of(findings, "RV5").find((f) => f.region === "top face, to the panel's inner face")?.status).toBe("through-panel")
    expect(of(findings, "RV5").find((f) => f.status === "through-panel")?.detail).toContain("EC-BOARD-HEIGHT")
    expect(of(findings, "SW1").find((f) => f.status === "through-panel")?.detail).toContain("EC-BUTTON")
    // The 1/4 in jacks rest on the reference fit, the only parts allowed to (FIG-JACKS-OVER-LIP).
    const jack = of(findings, "J4").find((f) => f.region.startsWith("underside"))
    expect(jack?.status).toBe("reference-fit")
    expect(jack?.detail).toContain("FIG-JACKS-OVER-LIP")
    // A fitting part prints its clearance nominal and net.
    const relay = of(findings, "K1").find((f) => f.region.startsWith("underside"))
    expect(relay?.status).toBe("fits")
    expect(relay?.detail).toContain("nominal")
    expect(relay?.detail).toContain("net of the 1 tolerance")
  })

  test("the reference fit is the five jacks over the lip band only; an NMJ6 elsewhere is judged net (R43)", () => {
    const board = stageH7(path.join(freshTempScratch("heights-jack-"), "board"))
    movePart(board, "J4", 56, 30, 0, "bottom")
    const moved = of(heightsFit(board, h7Rules, h7Box, h7.volumes, h7Options), "J4").find((f) => f.region.startsWith("underside"))
    expect(moved?.status).toBe("fits")
    expect(moved?.detail).toContain("net of the 1 tolerance")
    // A jack the reference fit does not name, over the lip, is judged net and fails by the tolerance.
    const unnamed = { ...h7Rules, referenceFit: h7Rules.referenceFit.map((r) => ({ ...r, refs: r.refs.filter((ref) => ref !== "J4") })) }
    expect(of(heightsFit(H7_BOARD, unnamed, h7Box, h7.volumes, h7Options), "J4").find((f) => f.region.startsWith("underside"))?.status).toBe("exceeds")
    expect(of(onCommitted(), "J4").find((f) => f.region.startsWith("underside"))?.detail).toContain("R43")
  }, 60_000)

  test("a main-board underside part over a hung board is judged against it (I1)", () => {
    const board = stageH7(path.join(freshTempScratch("heights-over-hung-"), "board"))
    movePart(board, "C5", 20, 72.5, 0, "bottom")
    const over = of(heightsFit(board, h7Rules, h7Box, h7.volumes, h7Options), "C5").find((f) => f.region === "underside, over the FSW1 hung board")
    expect(over?.status).toBe("exceeds")
    expect(over?.detail).toContain("-8.1")
  }, 60_000)

  test("an open height is a refusal naming the part, never a pass (R38)", () => {
    const findings = onCommitted()
    const open = findings.filter((f) => f.status === "open")
    expect(open.map((f) => f.ref)).toContain("R1")
    for (const f of open) expect(f.detail).toContain("height not on record")
    expect(heightVerdict(findings)).not.toBe("pass")
  })

  test("the hung footswitch boards are judged in their own z frame (R42)", () => {
    const findings = onCommitted()
    for (const ref of ["SW7", "SW8", "J13", "J15"]) {
      expect({ ref, unchecked: of(findings, ref).some((f) => f.status === "unchecked") }).toEqual({ ref, unchecked: false })
    }
    const sw7 = of(findings, "SW7").find((f) => f.region.includes("FSW1 hung board"))
    expect(sw7?.status).toBe("fits")
    expect(sw7?.detail).toContain("-8.1")
    expect(sw7?.detail).toContain("the main board's underside")
    expect(of(findings, "J13").some((f) => f.region.includes("FSW1 hung board"))).toBe(true)

    // Negative control: the hung board's switch given a test height that reaches the main board's underside.
    const tall = { ...h7Rules, partHeights: { ...h7Rules.partHeights, "Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x": { above: 7, below: 1.4, source: "test figure" } } }
    const raised = of(heightsFit(H7_BOARD, tall, h7Box, h7.volumes, h7Options), "SW7").find((f) => f.region.includes("FSW1 hung board"))
    expect(raised?.status).toBe("exceeds")
  })

  test("G319 and G322 are applied by name, G322 with its z condition (M4)", () => {
    const findings = onCommitted()
    const g319 = findings.filter((f) => f.status === "exempt" && f.detail.includes("G319"))
    expect(g319.map((f) => f.ref).some((r) => r === "J1" || r === "J2")).toBe(true)
    // RV7's leg is over J5's rear tab, which starts 3.925 below the underside (z -5.525); the trimmed lead ends at -3.
    const rv7 = of(findings, "RV7").find((f) => f.region.includes("J5"))
    expect(rv7?.status).toBe("exempt")
    expect(rv7?.detail).toContain("G322")
    expect(rv7?.detail).toContain("-5.525")
    expect(rv7?.detail).toContain("-3")
    // RV8's leg is over J7's courtyard and no body: no decision is needed, and the text does not say "body plan".
    const rv8 = of(findings, "RV8").find((f) => f.region.includes("J7"))
    expect(rv8?.status).toBe("fits")
    expect(rv8?.detail).toContain("courtyard only")
    expect(rv8?.detail).not.toContain("body plan")
    expect(rv8?.detail).not.toContain("G322")
    for (const f of [...g319, rv7]) expect(f?.detail).toContain("owner decision")

    // G322's condition failing: the same rear tab, given as starting 1.0 below the underside, is reached by the lead.
    const blocks = h7Rules.bodyBlocks.map((b) => ({ ...b, blocks: b.blocks.map((k) => (k.offFace > 0 ? { ...k, offFace: 1.0 } : k)) }))
    const shallow = of(heightsFit(H7_BOARD, { ...h7Rules, bodyBlocks: blocks }, h7Box, h7.volumes, h7Options), "RV7").find((f) => f.region.includes("J5"))
    expect(shallow?.status).toBe("exceeds")
    // R46: the condition is held net of the tolerance, as the same geometry without a decision is: a block 2.0 off
    // the face clears the 1.4 tail by 0.6 nominal but not by the 1 mm tolerance.
    const near = h7Rules.bodyBlocks.map((b) => ({ ...b, blocks: b.blocks.map((k) => (k.offFace > 0 ? { ...k, offFace: 2.0 } : k)) }))
    const tight = of(heightsFit(H7_BOARD, { ...h7Rules, bodyBlocks: near }, h7Box, h7.volumes, h7Options), "RV7").find((f) => f.region.includes("J5"))
    expect(tight?.status).toBe("exceeds")
    expect(tight?.detail).toContain("NOT met")
  })

  test("the Seed's tallest part is said plainly against the back plate", () => {
    const seed = of(onCommitted(), "Seed").find((f) => f.region.startsWith("the Seed's tallest part"))
    expect(seed?.status).toBe("fits")
    // The Seed's tallest point is 6.934 past its PCB, seated 8.52 below the underside: z -17.054, against the back
    // plate's centre face at z -20.3 (box.ts): 3.246 nominal, 2.246 net of the tolerance.
    expect(seed?.detail).toContain("clears the back plate by 3.246")
    expect(seed?.detail).toContain("2.246")
  })
})
