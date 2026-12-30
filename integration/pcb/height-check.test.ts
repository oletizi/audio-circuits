/**
 * THE HEIGHT CHECK (`tools/pcb/height-check.ts`, plan 2 Task 9, Review Focus 5; Task 9b's rulings R39, R42 and the
 * review's M1 and M4), in the z frame of circuits/h7-seed-prototype/layout/box.ts (z 0 at the main board's top face,
 * up positive).
 *
 * Positive control: pt2399-core's routed fixture with the test layout data (`../fixtures/pcb/layout-checks/`), where
 * every part fits. Negative control: a test figure raised past the panel. Then the h7 board as committed, under the
 * layout data at this prototype's board depth 8.4 (CR-SEED-BOARD-DEPTH): rooms net of the 1 mm tolerance (R39), open
 * heights refused (R38), the three open owner questions refused by name (the hung boards' z, the button stem; the LEDs
 * exceed), and the Seed against the back plate.
 *
 * THE COMMITTED BOARD IS STALE AGAINST THE MODEL since the pot swap (G329-G331): it still carries the RV16AF-41's
 * footprint, which the project library no longer holds, at G324's poses. Its six pots are therefore refused ("height not
 * on record"), which these tests assert; the PTV09A-6 body rules (a body on the board: any part or lead tail under it
 * is a collision) and G322's z condition are tested on constructed parts in ./height-seated-body.test.ts.
 */
import { afterAll, describe, expect, test } from "bun:test"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { LAYOUT_DATA_SOURCE } from "../../circuits/h7-seed-prototype/layout/layout-data.ts"
import { BOARD_GEOMETRY_SOURCE } from "../../circuits/h7-seed-prototype/layout/board-geometry.ts"
import { BOARD_CONTROL_FITS } from "../../circuits/h7-seed-prototype/manifest.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-prototype/board.ts"
import { heightsFit, heightVerdict, type HeightFinding, type HeightOptions } from "../../tools/pcb/height-check.ts"
import { boxRules, heightRules } from "../../tools/pcb/height-rules.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"
import { H7_BOARD, movePart, ptLayoutData, ROUTED_BOARD, stageH7 } from "../../tests/pcb/layout-checks-fixture.ts"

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
  test("heights fit their rooms (pt2399-core's fixture), and a part past the panel fails", () => {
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
  }, 60_000)

  test("every room is net of the 1 mm tolerance, both figures printed, at the panel 8.4 above the top face (R39)", () => {
    const findings = onCommitted()
    // OPEN (owner): the LEDs stand 9.85 against the panel 8.4 above the face, 7.4 net (CR-SEED-BOARD-DEPTH).
    const led = of(findings, "D8").find((f) => f.region === "top face, to the panel's inner face")
    expect(led?.status).toBe("exceeds")
    expect(led?.detail).toContain("9.85")
    expect(led?.detail).toContain("7.4")
    // ...and the finding names the owner's question, so nobody settles it by moving or raising the LEDs by default.
    for (const ref of ["D8", "D9"]) {
      expect(of(findings, ref).find((f) => f.region === "top face, to the panel's inner face")?.detail).toContain("OPEN OWNER QUESTION, the LEDs at board depth 8.4")
    }
    // A part with no open fit on record says nothing of one (the relay K1 fits; a jack exceeding would not cite the LEDs).
    expect(of(findings, "K1").some((f) => f.detail.includes("OPEN OWNER QUESTION"))).toBe(false)
    // OPEN (owner): the buttons pass the panel by EC-BUTTON, but their stem at this depth is the owner's question.
    const sw1 = of(findings, "SW1").find((f) => f.region === "top face, to the panel's inner face")
    expect(sw1?.status).toBe("open")
    expect(sw1?.detail).toContain("EC-BUTTON")
    expect(sw1?.detail).toContain("OPEN OWNER QUESTION, the push-button stem")
    // The 1/4 in jacks are on the reference fit over the lip band, as FIG-JACKS-OVER-LIP lets them be.
    const jack = of(findings, "J4").find((f) => f.region.startsWith("underside"))
    expect(jack?.status).toBe("reference-fit")
    expect(jack?.detail).toContain("FIG-JACKS-OVER-LIP")
    // A fitting part prints its clearance nominal and net.
    const relay = of(findings, "K1").find((f) => f.region.startsWith("underside"))
    expect(relay?.status).toBe("fits")
    expect(relay?.detail).toContain("nominal")
    expect(relay?.detail).toContain("net of the 1 tolerance")
  })

  test("at 8.4 a 1/4 in jack clears the lip net of the tolerance, so the reference fit is no longer needed for it (R43)", () => {
    const board = stageH7(path.join(freshTempScratch("heights-jack-"), "board"))
    movePart(board, "J4", 56, 30, 0, "bottom")
    const moved = of(heightsFit(board, h7Rules, h7Box, h7.volumes, h7Options), "J4").find((f) => f.region.startsWith("underside"))
    expect(moved?.status).toBe("fits")
    expect(moved?.detail).toContain("net of the 1 tolerance")
    // A jack the reference fit does not name, over the lip, is judged net: at 10.7 it failed by the tolerance; at 8.4 it
    // clears by 1.33 net (the small-pot impact survey, section 2).
    const unnamed = { ...h7Rules, referenceFit: h7Rules.referenceFit.map((r) => ({ ...r, refs: r.refs.filter((ref) => ref !== "J4") })) }
    const net = of(heightsFit(H7_BOARD, unnamed, h7Box, h7.volumes, h7Options), "J4").find((f) => f.region.startsWith("underside"))
    expect(net?.status).toBe("fits")
    expect(net?.detail).toContain("1.33")
    expect(of(onCommitted(), "J4").find((f) => f.region.startsWith("underside"))?.detail).toContain("R43")
  }, 60_000)

  test("OPEN (owner): a main-board underside part over a hung board is refused while the hung boards' z is open (I1)", () => {
    const board = stageH7(path.join(freshTempScratch("heights-over-hung-"), "board"))
    movePart(board, "C5", 20, 72.5, 0, "bottom")
    const over = of(heightsFit(board, h7Rules, h7Box, h7.volumes, h7Options), "C5").find((f) => f.region === "underside, over the FSW1 hung board")
    expect(over?.status).toBe("open")
    expect(over?.detail).toContain("OPEN OWNER QUESTION, the hung footswitch boards")
  }, 60_000)

  test("an open height is a refusal naming the part, never a pass (R38); the stale board's RV16AF-41 pots are refused", () => {
    const findings = onCommitted()
    const open = findings.filter((f) => f.status === "open")
    expect(open.map((f) => f.ref)).toContain("R1")
    for (const f of open) expect(f.detail.includes("height not on record") || f.detail.includes("OPEN OWNER QUESTION")).toBe(true)
    for (const ref of ["RV5", "RV6", "RV7", "RV8", "RV9", "RV10"]) {
      const f = of(findings, ref).find((x) => x.region === "its own height")
      expect({ ref, status: f?.status, rv16: f?.detail.includes("Potentiometer_Alpha_RV16AF-41_Vertical") }).toEqual({ ref, status: "open", rv16: true })
    }
    expect(heightVerdict(findings)).not.toBe("pass")
  })

  test("OPEN (owner): the hung footswitch boards' parts are refused by the open question, not unchecked or passed (R42)", () => {
    const findings = onCommitted()
    for (const ref of ["SW7", "SW8", "J13", "J15"]) {
      const fs = of(findings, ref)
      expect({ ref, unchecked: fs.some((f) => f.status === "unchecked"), open: fs.some((f) => f.status === "open" && f.detail.includes("OPEN OWNER QUESTION, the hung footswitch boards")) })
        .toEqual({ ref, unchecked: false, open: true })
    }
  })

  test("G319 is gone with its premise; G322 is the only lead-over-body decision, now on the PTV09A-6's legs", () => {
    expect(h7Rules.leadOverBodyExemptions.map((e) => e.decision)).toEqual(["G322"])
    expect(h7Rules.leadOverBodyExemptions[0]?.leadFootprint).toBe("h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical")
    expect(onCommitted().some((f) => f.detail.includes("G319"))).toBe(false)
  })

  test("the Seed's tallest part is said plainly against the back plate", () => {
    const seed = of(onCommitted(), "Seed").find((f) => f.region.startsWith("the Seed's tallest part"))
    expect(seed?.status).toBe("fits")
    // The Seed's tallest point is 6.934 past its PCB, seated 8.52 below the underside: z -17.054, against the back
    // plate's centre face at z 8.4 - 31.0 = -22.6 (box.ts, CR-SEED-BOARD-DEPTH): 5.546 nominal, 4.546 net.
    expect(seed?.detail).toContain("clears the back plate by 5.546")
    expect(seed?.detail).toContain("4.546")
  })
})
