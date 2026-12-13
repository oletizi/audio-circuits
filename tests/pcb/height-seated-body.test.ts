/**
 * A POT BODY THAT SITS ON THE BOARD (tools/pcb/height-pairs.ts `potFindings`, `leadOverBody`; the layout data's
 * `potBodies`, tools/pcb/height-rules.ts), on constructed parts in the box frame of the h7 Seed prototype's layout data.
 *
 * The PTV09A-6 (docs/known-gaps.md G329-G331; CR-SEED-POT-PTV09) has its rear plane on the board, so its body plan - a
 * 10 x 12 rectangle (Bourns PTV09 REV. 01/25 DS p. 3) - leaves no room: any part or lead tail inside it is a collision.
 * The RV16AF-41's suspended Ø17 can, the 0.6 room under it (CR-SEED-UNDER-POT-ROOM, R45) and G319 went with that part.
 * The committed board still carries the RV16AF-41 (it is regenerated from the model, not edited), so these rules are
 * held here on parts built for the purpose, at RV5's anchor pose.
 */
import { describe, expect, test } from "bun:test"
import { LAYOUT_DATA_SOURCE } from "../../circuits/h7-seed-prototype/layout/layout-data.ts"
import { ANCHORS } from "../../circuits/h7-seed-prototype/layout/anchors.ts"
import type { BoardBody, BodyPad } from "../../tools/pcb/board-bodies.ts"
import { leadOverBody, potFindings, type Checked } from "../../tools/pcb/height-pairs.ts"
import { boxRules, heightRules, mainFrame } from "../../tools/pcb/height-rules.ts"
import { layoutData } from "../../tools/pcb/layout-data.ts"

const h7 = layoutData(LAYOUT_DATA_SOURCE.panel, "h7 layout data")
const rules = heightRules(h7.heights, "h7 heights")
const box = boxRules(h7.box, "h7 box")
const POT = "h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical"
const NMJ6 = "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal"

const ring = (xMin: number, xMax: number, yMin: number, yMax: number) => [{ x: xMin, y: yMin }, { x: xMax, y: yMin }, { x: xMax, y: yMax }, { x: xMin, y: yMax }, { x: xMin, y: yMin }]
const pad = (number: string, x: number, y: number): BodyPad => ({ number, net: "", x, y, through: true, island: 0 })
function part(ref: string, fpid: string, side: "top" | "bottom", at: { x: number; y: number; rotation: number }, courtyard: ReturnType<typeof ring>, pads: readonly BodyPad[], above: number, below: number): Checked {
  const body: BoardBody = { ref, fpid, side, x: at.x, y: at.y, rotation: at.rotation, locked: false, boardOnly: false, courtyard: [courtyard], pads }
  return { body, height: { above, below, source: "test figure" }, frame: mainFrame(box), plan: [courtyard] }
}

/** RV5 at its anchor: shaft (28.5, 22), rotation 90; its body plan x 23.5..33.5, y 16.5..28.5; its courtyard to y 30.005. */
const rv5Anchor = ANCHORS.find((a) => a.ref === "RV5")
if (rv5Anchor === undefined) throw new Error("no anchor RV5")
const rv5 = part("RV5", POT, "top", rv5Anchor, ring(22.695, 34.305, 16.25, 30.005), [], 8.4, 1.4)

describe("the PTV09A-6's body sits on the board (CR-SEED-POT-PTV09)", () => {
  test("the layout data states the body as the footprint's 10 x 12 rectangle, starting on the board", () => {
    expect(rules.potBodies).toEqual([{ footprint: POT, plan: { xMin: 0.5, xMax: 12.5, yMin: -7.5, yMax: 2.5 }, zBottom: 0, source: expect.stringContaining("DS p. 3") }])
    expect(Object.keys(rules.leadTrim).sort()).toEqual(["general", "socketTail"])
  })

  test("a top-face part inside the plan collides, however low it is", () => {
    const low = part("C1", "test:low", "top", { x: 28.5, y: 22, rotation: 0 }, ring(27.5, 29.5, 21, 23), [], 0.1, 1.4)
    const f = potFindings(rv5, [low], rules, box, [])
    expect(f.map((x) => [x.ref, x.region, x.status])).toEqual([["C1", "under RV5's body", "exceeds"]])
    expect(f[0]?.detail).toContain("sits on the board face")
  })

  test("an underside part's lead tail emerging inside the plan collides, however short", () => {
    const lead = part("J2", "test:socket", "bottom", { x: 28.5, y: 25, rotation: 0 }, ring(27, 30, 24, 26), [pad("1", 28.5, 25)], 4.19, 0.6)
    const f = potFindings(rv5, [lead], rules, box, [])
    expect(f.map((x) => [x.ref, x.region, x.status])).toEqual([["J2", "lead tails under RV5's body", "exceeds"]])
    expect(f[0]?.detail).toContain("pads 1 emerge inside RV5's body plan")
  })

  test("a lead tail in the pot's courtyard but outside its body plan is not under the body", () => {
    const lead = part("J2", "test:socket", "bottom", { x: 28.5, y: 29.5, rotation: 0 }, ring(27, 30, 29, 30), [pad("1", 28.5, 29.5)], 4.19, 0.6)
    expect(potFindings(rv5, [lead], rules, box, [])).toEqual([])
    const over = leadOverBody(lead, rv5, rules, box)
    expect(over?.status).toBe("fits")
    expect(over?.detail).toContain("outside its body plan")
  })

  test("a part in the other option of the pot's position is never fitted with it, and is not judged (review M1)", () => {
    const button = part("SW1", "test:button", "top", { x: 28.5, y: 22, rotation: 0 }, ring(25, 32, 18, 26), [], 17.2, 1.4)
    expect(potFindings(rv5, [button], rules, box, [[["RV5"], ["SW1"]]])).toEqual([])
    expect(potFindings(rv5, [button], rules, box, [[["RV5", "SW1"]]]).map((x) => x.status)).toEqual(["exceeds"])
  })

  test("a body stated above the board leaves its room, net of the tolerance (the rule is general)", () => {
    const spec = rules.potBodies[0]
    if (spec === undefined) throw new Error("no pot body")
    const raised = { ...rules, potBodies: [{ ...spec, zBottom: 1.6 }] }
    const at = (above: number) => potFindings(rv5, [part("C1", "test:low", "top", { x: 28.5, y: 22, rotation: 0 }, ring(27.5, 29.5, 21, 23), [], above, 1.4)], raised, box, [])[0]?.status
    expect([at(0.6), at(0.7)]).toEqual(["fits", "exceeds"])
  })

  test("the rules refuse a body with no area or one starting below its face", () => {
    const heights: unknown = h7.heights
    if (typeof heights !== "object" || heights === null) throw new Error("the h7 layout data carries no heights object")
    const raw = (potBodies: unknown) => heightRules({ ...heights, potBodies }, "test heights")
    expect(() => raw([{ footprint: POT, plan: { xMin: 1, xMax: 1, yMin: 0, yMax: 2 }, zBottom: 0, source: "t" }])).toThrow(/plan is empty/)
    expect(() => raw([{ footprint: POT, plan: { xMin: 0, xMax: 1, yMin: 0, yMax: 2 }, zBottom: -1, source: "t" }])).toThrow(/at or above the face/)
    expect(() => raw([{ footprint: POT, centre: { x: 5, y: -16 }, diameter: 17, zBottom: 1.6, source: "the RV16AF-41's circle" }])).toThrow(/plan/)
  })
})

describe("G322 on the PTV09A-6's legs, with its z condition (M4, R46)", () => {
  // An NMJ6 on the underside at the origin, rotation 0: its rear tab block (local x -6.83..-3.91, y 3.765..12.465,
  // 3.925 off the face) lands at x -6.83..-3.91, y -12.465..-3.765. A pot lead at (-5, -8) is over it.
  const jack = part("J5", NMJ6, "bottom", { x: 0, y: 0, rotation: 0 }, ring(-10, 20, -20, 2), [], 15.67, 1.4)
  const lead = part("RV7", POT, "top", { x: -5, y: -8, rotation: 0 }, ring(-6, -4, -9, -7), [pad("MP", -5, -8)], 8.4, 1.4)

  test("the trimmed lead ends clear of the tab by more than the tolerance: exempt by G322, citing it", () => {
    const f = leadOverBody(lead, jack, rules, box)
    expect(f?.status).toBe("exempt")
    expect(f?.detail).toContain("G322")
  })

  test("a tab given as starting 2.0 off the face is reached within the tolerance: G322's condition is NOT met", () => {
    const near = { ...rules, bodyBlocks: rules.bodyBlocks.map((b) => ({ ...b, blocks: b.blocks.map((k) => (k.offFace > 0 ? { ...k, offFace: 2.0 } : k)) })) }
    const f = leadOverBody(lead, jack, near, box)
    expect(f?.status).toBe("exceeds")
    expect(f?.detail).toContain("NOT met")
  })
})
