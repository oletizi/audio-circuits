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
import { checkPanel, footprintCourtyards, holeOnlyParts } from "../../tools/stack/panel-check.ts"
import type { Arrangement, ArrangedPosition, PanelFinding } from "../../tools/stack/panel-check.ts"
import { parseIntent, parseRules } from "../../tools/stack/panel-rules.ts"
import type { PanelIntent, PanelRules } from "../../tools/stack/panel-rules.ts"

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
  alignTolerance: t(0.01),
  backEdgeMargin: t(3),
  ledNearerOwnFootswitch: t(1),
})
const ROW_A = ["9v", "in_l", "in_r", "out_l", "out_r", "exp", "midi_out", "midi_in", "usb"]
const ROW_B = ["pos1", "pos2", "pos3", "pos4", "pos5", "pos6", "fsw1", "fsw2"]
const zone = (id: string, positions: string[], top: number, bottom: number) =>
  ({ id, positions, top: t(top), bottom: t(bottom), left: t(0), right: t(1), layout: "row", why: "test: a synthetic zone" })
const INTENT_JSON = { widthHpStart: t(26), zones: [zone("a", ROW_A, 6, 70), zone("b", ROW_B, 70, 105), zone("leds", ["led1", "led2"], 105, 122.5)] }
const INTENT = parseIntent(INTENT_JSON)
const copy = <T,>(v: T): unknown => JSON.parse(JSON.stringify(v))
/** The rules with level rows not required, for tests that move one item up or down to break some other rule. */
const LOOSE = parseRules({ ...(copy(RULES) as object), alignTolerance: t(1000) })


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

interface With {
  readonly rules?: PanelRules
  readonly intent?: PanelIntent
  readonly inventory?: readonly PanelPosition[]
  readonly fronts?: Readonly<Record<string, PartFront>>
}

function check(a: Arrangement, w: With = {}): readonly PanelFinding[] {
  return checkPanel(a, w.rules ?? RULES, w.intent ?? INTENT, w.inventory ?? PANEL_INVENTORY, w.fronts ?? PANEL_PART_FRONTS, PANEL_CASE, COURTYARDS).findings
}

const rulesOf = (f: readonly PanelFinding[]): string[] => [...new Set(f.map((x) => x.rule))].sort()

function moved(id: string, p: ArrangedPosition): Arrangement {
  return { ...PASSING, positions: { ...PASSING.positions, [id]: p } }
}

describe("the panel checker", () => {
  test("a synthetic arrangement with every position placed, concentric fits and room everywhere passes in all 64 fits", () => {
    expect(check(PASSING)).toEqual([])
  })

  test("every report, a pass included, names the parts measured by their drilled holes alone", () => {
    const report = checkPanel(PASSING, RULES, INTENT, PANEL_INVENTORY, PANEL_PART_FRONTS, PANEL_CASE, COURTYARDS)
    expect(report.findings).toEqual([])
    expect(report.notices.map((n) => /G354\): (\S+)/.exec(n)?.[1])).toEqual(["ACJS-MV-5", "MB2011SS1G03"])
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
    const f = check(PASSING, { inventory: doubled })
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
    const f = check({ ...near, positions: { ...near.positions, pos1: place("pos1", 30, 90) } }, { fronts })
    expect(rulesOf(f)).toEqual(["backGap"])
    expect(f.map((x) => x.fits)).toEqual(["pos1=pot pos2=button"])
  })

  test("one alternative displaced 0.5 from its partner is refused", () => {
    const f = check(moved("pos3", { kind: "fits", fits: { pot: { at: { x: 90, y: 90 }, rotation: 0 }, button: { at: { x: 90.5, y: 90 }, rotation: 0 } } }))
    expect(rulesOf(f)).toEqual(["concentricTolerance"])
  })

  test("a rear body crossing the rail aperture is refused, with the front still clear of the keep-out", () => {
    const f = check(moved("usb", place("usb", 270, 24)), { rules: LOOSE })
    expect(rulesOf(f)).toEqual(["apertureMargin"])
  })

  test("a footprint courtyard outside the aperture is refused where the part's body is inside it", () => {
    const rules = parseRules({ ...(copy(LOOSE) as object), ledToFootswitch: { max: t(100) } })
    const intent = parseIntent({ ...INTENT_JSON, zones: [zone("a", ROW_A, 6, 70), zone("b", ROW_B, 70, 105), zone("leds", ["led1", "led2"], 6, 122.5)] })
    const f = check(moved("led1", place("led1", 210, 13.85)), { rules, intent })
    expect(f.map((x) => [x.rule, x.positions])).toEqual([["apertureMargin", ["led1"]]])
  })

  test("a footprint courtyard too near the side edge behind the panel is refused where the front clears the edge margin", () => {
    const rules = parseRules({ ...(copy(RULES) as object), ledToFootswitch: { max: t(1000) }, ledNearerOwnFootswitch: t(0) })
    const f = check(moved("led1", place("led1", 6, 112)), { rules })
    expect(f.map((x) => [x.rule, x.positions])).toEqual([["backEdgeMargin", ["led1"]]])
  })

  test("two knobs too close in front, in the pot fit only, are refused", () => {
    const f = check(moved("pos2", place("pos2", 48, 90)))
    expect(f.map((x) => [x.rule, x.fits])).toEqual([["frontGaps", "pos1=pot pos2=pot"]])
  })

  test("an item too near the side edge, or reaching into the rail keep-out, is refused", () => {
    // The DC jack's 15.8 flange behind the panel is then also too near the edge: backEdgeMargin.
    expect(rulesOf(check(moved("9v", place("9v", 10, 40))))).toEqual(["backEdgeMargin", "edgeMargin", "zone"])
    expect(rulesOf(check(moved("in_l", place("in_l", 60, 9)), { rules: LOOSE }))).toEqual(["apertureMargin", "railKeepout", "zone"])
  })

  test("an item outside its zone, an LED too far from or not nearer its footswitch, and a panel too wide are each refused", () => {
    const narrow = parseIntent({ ...INTENT_JSON, zones: [zone("a", ROW_A, 6, 70), zone("b", ROW_B, 70, 105), zone("leds", ["led1", "led2"], 105, 113)] })
    expect(check(PASSING, { intent: narrow }).map((x) => [x.rule, x.positions])).toEqual([["zone", ["led1"]], ["zone", ["led2"]]])
    // The zone bounds the front envelope, not only the centre: the USB's 31 flange reaches 15.5 above its centre.
    const tight = parseIntent({ ...INTENT_JSON, zones: [zone("a", ROW_A, 35, 70), zone("b", ROW_B, 70, 105), zone("leds", ["led1", "led2"], 105, 122.5)] })
    expect(check(PASSING, { intent: tight }).filter((x) => x.rule === "zone").map((x) => x.positions[0])).toContain("usb")
    expect(rulesOf(check(moved("led1", place("led1", 180, 112))))).toEqual(["ledToFootswitch"])
    const roomy = parseRules({ ...(copy(RULES) as object), ledToFootswitch: { max: t(40) } })
    expect(rulesOf(check(moved("led1", place("led1", 230, 112)), { rules: roomy }))).toEqual(["ledNearerOwnFootswitch"])
    expect(rulesOf(check({ ...PASSING, widthHp: 85 }))).toEqual(["maxWidthHp"])
  })

  test("the intent's order: a swapped pair in a row, a row out of level, and a grid uneven, out of column or not row-major", () => {
    const swapped = { ...PASSING, positions: { ...PASSING.positions, in_l: place("in_l", 90, 40), in_r: place("in_r", 60, 40) } }
    expect(check(swapped).map((x) => [x.rule, x.positions])).toEqual([["order", ["in_l", "in_r"]]])
    expect(rulesOf(check(moved("in_r", place("in_r", 90, 41))))).toEqual(["order"])
    // A 2 x 3 control grid apart from the footswitches.
    const grid = parseIntent({
      ...INTENT_JSON,
      zones: [
        zone("a", ROW_A, 6, 70),
        { ...zone("controls", ["pos1", "pos2", "pos3", "pos4", "pos5", "pos6"], 62, 112), right: t(0.3), layout: "grid", columns: 3, even: true },
        { ...zone("sw", ["fsw1", "fsw2"], 62, 105), left: t(0.4) },
        zone("leds", ["led1", "led2"], 105, 122.5),
      ],
    })
    const cell = (k: number, dx = 0, dy = 0): ArrangedPosition => place(`pos${k + 1}`, 30 + 30 * (k % 3) + dx, 75 + 25 * Math.floor(k / 3) + dy)
    const at = (cells: ArrangedPosition[]): Arrangement => ({ ...PASSING, positions: { ...PASSING.positions, ...Object.fromEntries(cells.map((c, k) => [`pos${k + 1}`, c])) } })
    const even = [0, 1, 2, 3, 4, 5].map((k) => cell(k))
    expect(check(at(even), { intent: grid })).toEqual([])
    const uneven = even.map((c, k) => (k === 2 || k === 5 ? cell(k, 4) : c))
    expect(rulesOf(check(at(uneven), { intent: grid }))).toEqual(["order"])
    expect(check(at(uneven), { intent: grid }).every((x) => /not even/.test(x.detail))).toBe(true)
    const crooked = even.map((c, k) => (k === 4 ? cell(k, 2) : c))
    expect(check(at(crooked), { intent: grid }).some((x) => /not in one column/.test(x.detail))).toBe(true)
    const columnMajor = [0, 3, 1, 4, 2, 5].map((k) => cell(k))
    expect(rulesOf(check(at(columnMajor), { intent: grid }))).toEqual(["order"])
    // The same uneven grid passes where the zone does not ask for even spacing.
    const any = parseIntent({ ...(copy(grid) as object), zones: grid.zones.map((z) => (z.id === "controls" ? { ...z, even: false } : z)) })
    expect(check(at(uneven), { intent: any })).toEqual([])
  })

  test("an item with neither an opening nor a front shape is refused, not passed; the hole-only parts are named", () => {
    const led = PANEL_PART_FRONTS["WP7113ID"]
    if (led === undefined) throw new Error("test: led missing")
    expect(() => check(PASSING, { fronts: { ...PANEL_PART_FRONTS, WP7113ID: { ...led, openings: [], front: [] } } })).toThrow(/neither an opening nor a front shape/)
    expect(() => check(PASSING, { fronts: { ...PANEL_PART_FRONTS, WP7113ID: { ...led, back: [] } } })).toThrow(/no body behind the panel/)
    expect(holeOnlyParts(PANEL_PART_FRONTS).map((s) => s.split(" ")[0])).toEqual(["ACJS-MV-5", "MB2011SS1G03"])
  })

  test("a pair of classes with no stated front gap is refused, not defaulted", () => {
    const rules = parseRules({ ...(copy(RULES) as object), frontGaps: [{ between: ["knob", "knob"], least: t(4) }] })
    const f = checkPanel(PASSING, rules, INTENT, PANEL_INVENTORY, PANEL_PART_FRONTS, PANEL_CASE, COURTYARDS).findings
    expect(f.some((x) => x.rule === "frontGaps" && /no front gap is stated/.test(x.detail))).toBe(true)
  })
})
