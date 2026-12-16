/**
 * The panel checker (plan 3 Task 4, Step 3) against synthetic arrangements and synthetic rules, never a candidate panel:
 * one arrangement that passes, and one per rule that fails exactly that rule. The rules here are the test's own figures,
 * chosen to exercise the checker; the approved figures are in drafted/h7-seed-stack/panel/ and are not read here.
 */
import { describe, expect, test } from "bun:test"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { PANEL_INVENTORY } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import type { PanelPosition } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import { PANEL_PART_FRONTS } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import type { PartFront } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { checkPanel, footprintCourtyards } from "../../tools/stack/panel-check.ts"
import type { Arrangement, ArrangedPosition, PanelFinding } from "../../tools/stack/panel-check.ts"
import { parseIntent, parseRules } from "../../tools/stack/panel-rules.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const COURTYARDS = footprintCourtyards(PANEL_INVENTORY, (fpid) => footprintFilePath(fpid, DIR, PROJECT_FOOTPRINT_LIBRARIES))

const t = (value: number) => ({ value, source: "test: a synthetic figure for the checker's own test" })
const RULES = parseRules({
  edgeMargin: t(3),
  frontGaps: [{ between: ["*", "*"], least: t(0.5) }],
  backGap: t(1),
  apertureMargin: t(0.5),
  ledToFootswitch: { max: t(25) },
  concentricTolerance: t(0.01),
  maxWidthHp: t(84),
  printableMargin: t(6),
  grid: t(0.5),
})
const INTENT = parseIntent({
  widthHpStart: t(26),
  zones: [{ id: "all", positions: PANEL_INVENTORY.map((p) => p.id), top: t(6), bottom: t(122.5), left: t(0), right: t(1), layout: "row", why: "test: one zone over the panel" }],
})

const ROW_A = ["9v", "in_l", "in_r", "out_l", "out_r", "exp", "midi_out", "midi_in", "usb"]
const ROW_B = ["pos1", "pos2", "pos3", "pos4", "pos5", "pos6", "fsw1", "fsw2"]

function place(id: string, x: number, y: number): ArrangedPosition {
  const at = { x, y }
  return /^pos\d$/.test(id) ? { kind: "fits", fits: { pot: { at, rotation: 0 }, button: { at, rotation: 0 } } } : { kind: "fixed", place: { at, rotation: 0 } }
}

const PASSING: Arrangement = {
  widthHp: 84,
  positions: Object.fromEntries([
    ...ROW_A.map((id, i) => [id, place(id, 30 + 30 * i, 40)] as const),
    ...ROW_B.map((id, i) => [id, place(id, 30 + 30 * i, 90)] as const),
    ["led1", place("led1", 210, 112)],
    ["led2", place("led2", 240, 112)],
  ]),
}

function check(a: Arrangement, inventory: readonly PanelPosition[] = PANEL_INVENTORY, fronts: Readonly<Record<string, PartFront>> = PANEL_PART_FRONTS): readonly PanelFinding[] {
  return checkPanel(a, RULES, INTENT, inventory, fronts, PANEL_CASE, COURTYARDS)
}

const rulesOf = (f: readonly PanelFinding[]): string[] => [...new Set(f.map((x) => x.rule))].sort()

function moved(id: string, p: ArrangedPosition): Arrangement {
  return { ...PASSING, positions: { ...PASSING.positions, [id]: p } }
}

describe("the panel checker", () => {
  test("a synthetic arrangement with every position placed, concentric fits and room everywhere passes in all 64 fits", () => {
    expect(check(PASSING)).toEqual([])
  })

  test("a control position with one fit placed as a fixed item, a missing alternative, is refused", () => {
    const f = check(moved("pos1", { kind: "fixed", place: { at: { x: 30, y: 90 }, rotation: 0 } }))
    expect(rulesOf(f)).toEqual(["inventory"])
    expect(f[0]?.detail).toMatch(/pos1 is placed as fixed/)
  })

  test("a missing fixed connector is refused", () => {
    const { ["9v"]: _gone, ...rest } = PASSING.positions
    const f = check({ ...PASSING, positions: rest })
    expect(rulesOf(f)).toEqual(["inventory"])
    expect(f[0]?.detail).toMatch(/9v is not placed/)
  })

  test("a duplicate ref in the inventory is refused", () => {
    const led1 = PANEL_INVENTORY.find((p) => p.id === "led1")
    if (led1 === undefined || led1.kind !== "fixed") throw new Error("test: led1 missing")
    const doubled = PANEL_INVENTORY.map((p) => (p.id === "led2" ? { ...led1, id: "led2" } : p))
    const f = check(PASSING, doubled)
    expect(rulesOf(f)).toEqual(["inventory"])
    expect(f[0]?.detail).toMatch(/is on two positions/)
  })

  test("a collision behind the panel present only when one position takes its button and its neighbour its pot", () => {
    const pot = PANEL_PART_FRONTS["PTV09A-6 B10K"]
    const button = PANEL_PART_FRONTS["MB2011SS1G03"]
    if (pot === undefined || button === undefined) throw new Error("test: parts missing")
    const lobe = (x: number) => [{ name: "test lobe", shape: { kind: "rect" as const, at: { x, y: 0 }, w: 4, h: 4 }, source: "test" }]
    const fronts = { ...PANEL_PART_FRONTS, [pot.mpn]: { ...pot, back: lobe(8) }, [button.mpn]: { ...button, back: lobe(-8) } }
    const near = moved("pos2", place("pos2", 50, 90))
    const f = check({ ...near, positions: { ...near.positions, pos1: place("pos1", 30, 90) } }, PANEL_INVENTORY, fronts)
    expect(rulesOf(f)).toEqual(["backGap"])
    expect(f.map((x) => x.fits)).toEqual(["pos1=pot pos2=button"])
  })

  test("one alternative displaced 0.5 from its partner is refused", () => {
    const f = check(moved("pos3", { kind: "fits", fits: { pot: { at: { x: 90, y: 90 }, rotation: 0 }, button: { at: { x: 90.5, y: 90 }, rotation: 0 } } }))
    expect(rulesOf(f)).toEqual(["concentricTolerance"])
  })

  test("a rear body crossing the rail aperture is refused, with the front still clear of the keep-out", () => {
    const f = check(moved("usb", place("usb", 270, 24)))
    expect(rulesOf(f)).toEqual(["apertureMargin"])
  })

  test("a footprint courtyard outside the aperture is refused where the part's body is inside it", () => {
    const loose = parseRules({ ...JSON.parse(JSON.stringify(RULES)), ledToFootswitch: { max: t(100) } })
    const f = checkPanel(moved("led1", place("led1", 210, 13.85)), loose, INTENT, PANEL_INVENTORY, PANEL_PART_FRONTS, PANEL_CASE, COURTYARDS)
    expect(f.map((x) => [x.rule, x.positions])).toEqual([["apertureMargin", ["led1"]]])
  })

  test("two knobs too close in front, in the pot fit only, are refused", () => {
    const f = check(moved("pos2", place("pos2", 48, 90)))
    expect(f.map((x) => [x.rule, x.fits])).toEqual([["frontGaps", "pos1=pot pos2=pot"]])
  })

  test("an item too near the side edge, or reaching into the rail keep-out, is refused", () => {
    expect(rulesOf(check(moved("9v", place("9v", 10, 40))))).toEqual(["edgeMargin", "zone"])
    expect(rulesOf(check(moved("in_l", place("in_l", 60, 9))))).toEqual(["apertureMargin", "railKeepout", "zone"])
  })

  test("an item outside its zone, an LED too far from its footswitch, and a panel too wide are each refused", () => {
    const narrow = parseIntent({ ...JSON.parse(JSON.stringify(INTENT)), zones: [{ ...JSON.parse(JSON.stringify(INTENT.zones[0])), bottom: t(100) }] })
    const f = checkPanel(PASSING, RULES, narrow, PANEL_INVENTORY, PANEL_PART_FRONTS, PANEL_CASE, COURTYARDS)
    expect(f.map((x) => [x.rule, x.positions])).toEqual([["zone", ["led1"]], ["zone", ["led2"]]])
    // The zone bounds the front envelope, not only the centre: a knob centred 5 inside a zone edge reaches 4.5 past it.
    const tight = parseIntent({ ...JSON.parse(JSON.stringify(INTENT)), zones: [{ ...JSON.parse(JSON.stringify(INTENT.zones[0])), top: t(35) }] })
    const g = checkPanel(PASSING, RULES, tight, PANEL_INVENTORY, PANEL_PART_FRONTS, PANEL_CASE, COURTYARDS)
    expect(g.filter((x) => x.rule === "zone").map((x) => x.positions[0])).toContain("usb")
    expect(rulesOf(check(moved("led1", place("led1", 330, 112))))).toEqual(["ledToFootswitch"])
    expect(rulesOf(check({ ...PASSING, widthHp: 85 }))).toEqual(["maxWidthHp"])
  })

  test("a pair of classes with no stated front gap is refused, not defaulted", () => {
    const rules = parseRules({ ...JSON.parse(JSON.stringify(RULES)), frontGaps: [{ between: ["knob", "knob"], least: t(4) }] })
    const f = checkPanel(PASSING, rules, INTENT, PANEL_INVENTORY, PANEL_PART_FRONTS, PANEL_CASE, COURTYARDS)
    expect(f.some((x) => x.rule === "frontGaps" && /no front gap is stated/.test(x.detail))).toBe(true)
  })
})
