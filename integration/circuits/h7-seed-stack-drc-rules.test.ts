/**
 * THE STACK MODULE BOARDS' CUSTOM DESIGN RULES (plan 4 Task 5, controller ruling R4 of the criteria review): each
 * drafted/h7-seed-stack/h7-seed-stack-<board>/h7-seed-stack-<board>.kicad_dru, generated from the shared
 * drafted/h7-seed-stack/layout-criteria/placement-rules.json by circuits/h7-seed-stack/layout/drc-rules.ts and held to it
 * byte for byte. The model is integration/circuits/h7-seed-bench-drc-rules.test.ts. What else is shown, each on KiCad DRC's
 * own report of a scratch copy of a committed board:
 * - the washer silk rule fires beside a standoff hole and is silent on U2's own NPTH screw hole (criteria review
 *   finding 1); the bench's every-NPTH condition, for contrast, fires on U2's own hole;
 * - U2's pad-row rule (G357, criteria review round 3 finding 2): a VA_PROTO track under the tab fails, one on the pad row
 *   passes, and with the rule removed the one under the tab passes too;
 * - the laid-down U2's two other rules (G357) fire on another net's front-copper track and on a via under U2, and are silent on
 *   U2's own GND net and on the back copper; with them removed, the same copper passes (the loosened rule is caught);
 * - the TO-92's G339 rules accept its own pads, and without them DRC fails inside it;
 * - G369's courtyard rule (courtyards may touch, never overlap; it replaced G315's 2 mm on these boards): raised to 1 mm in
 *   a scratch copy, a pair fails naming it at DRC's own measured gap; at the committed min 0, overlapping or touching
 *   courtyards fail and a 0.05 gap and the placer's 0.25 pass. Ported from integration/circuits/h7-seed-bench-drc-rules.test.ts
 *   (G341), the precedent G369 follows.
 * NEGATIVE CONTROLS on the byte check: a loosened copy of each board's file, and a loosened rules file, are refused.
 */
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {
  boardBasename, COURTYARD_RULE, druPath, RULES_PATH, stackDruText, TAB_PAD_ROW_RULE, TAB_TRACK_RULE, TAB_VIA_RULE, verifyDru, WASHER_SILK_RULE,
} from "../../circuits/h7-seed-stack/layout/drc-rules.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { defaultKicadCli, defaultKicadPython } from "../../lib/kicad/install.ts"

const RULES: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
const committed = (board: LaidOutBoard): string => fs.readFileSync(druPath(board), "utf8")

describe("each committed .kicad_dru is what the approved rules generate", () => {
  for (const board of LAID_OUT_BOARDS) {
    test(board, () => {
      expect(committed(board)).toBe(stackDruText(RULES, board, RULES_PATH))
      expect(() => verifyDru(RULES, board, committed(board), RULES_PATH)).not.toThrow()
      // G369 (was G315's 2 mm until then): courtyards may touch, never overlap, and no courtyard rule at any other figure
      expect(committed(board)).toContain(`(rule "${COURTYARD_RULE}"\n\t(constraint courtyard_clearance\n\t\t(min 0mm))`)
      expect(committed(board).split("courtyard_clearance").length - 1).toBe(1)
    })
  }
})

test("each board's own rules are on that board and no other", () => {
  const has = (board: LaidOutBoard, s: string): boolean => committed(board).includes(s)
  for (const board of LAID_OUT_BOARDS) {
    expect({ board, tab: has(board, TAB_VIA_RULE) }).toEqual({ board, tab: board === "power" })
    expect({ board, q1: has(board, "memberOfFootprint('Q1')") }).toEqual({ board, q1: board === "bypass" })
    expect({ board, q5: has(board, "memberOfFootprint('Q5')") }).toEqual({ board, q5: board === "io" })
  }
})

test("NEGATIVE CONTROL: a loosened rule, in a board's file or in the rules, is refused", () => {
  const loosened: readonly (readonly [LaidOutBoard, string, string])[] = [
    ["io", "(constraint annular_width (min 0.15mm))", "(constraint annular_width (min 0.1mm))"],
    ["power", " && A.NetName != '/VA_PROTO'", " && A.NetName != '/VA_PROTO' && A.NetName != '/V_COIL'"],
    ["seed", "(constraint silk_clearance (min 1.9mm))", "(constraint silk_clearance (min 0.5mm))"],
  ]
  for (const [board, from, to] of loosened) {
    const text = committed(board).replace(from, to)
    expect(text).not.toBe(committed(board))
    expect(() => verifyDru(RULES, board, text, RULES_PATH)).toThrow("is not what")
  }
  const power = committed("power")
  expect(() => verifyDru(RULES, "power", power.slice(0, power.indexOf(`(rule "${TAB_VIA_RULE}"`)), RULES_PATH)).toThrow("is not what")
  // the courtyard rule removed from a board's file (at min 0 there is no lower figure to loosen it to)
  const audioIn = committed("audio_in")
  const noCourtyard = audioIn.replace(/\(rule "courtyards touch, never overlap \(G369\)"[^]*?\n\)\n/, "")
  expect(noCourtyard).not.toBe(audioIn)
  expect(() => verifyDru(RULES, "audio_in", noCourtyard, RULES_PATH)).toThrow("is not what")
  const rules: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8").replace('"min_gap_mm": 0.0', '"min_gap_mm": 0.5'))
  expect(stackDruText(rules, "bypass", RULES_PATH)).not.toBe(committed("bypass"))
  expect(() => verifyDru(rules, "bypass", committed("bypass"), RULES_PATH)).toThrow("is not what")
})

test("round 9 (N2): no part pair is excepted from the part spacing; the header pair's old exception, put back, is refused", () => {
  for (const board of LAID_OUT_BOARDS) expect(committed(board)).not.toContain("the bus header's two parts")
  const withException: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8").replace(
    '"min_gap_mm": 0.0,', '"min_gap_mm": 0.0, "exception": { "refs": ["J38", "J39"], "min_gap_mm": 0.0 },'))
  expect(() => stackDruText(withException, "bypass", RULES_PATH)).toThrow("separation.part_to_part.exception is set")
})

interface Finding { readonly type: string; readonly severity: string; readonly description: string; readonly items: readonly string[] }

const text = (v: unknown, key: string): string => (typeof v === "object" && v !== null && key in v && typeof Reflect.get(v, key) === "string" ? String(Reflect.get(v, key)) : "")

/**
 * KiCad DRC on a scratch copy of `board`'s committed board with `druText` as its rules, after `edits` (Python lines run
 * with `b` the loaded pcbnew board and `f` its footprints by reference): every finding.
 */
function drc(board: LaidOutBoard, druText: string, edits: readonly string[]): readonly Finding[] {
  const base = boardBasename(board)
  const src = path.dirname(druPath(board))
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stack-dru-"))
  try {
    for (const f of [`${base}.kicad_pcb`, `${base}.kicad_pro`]) fs.copyFileSync(path.join(src, f), path.join(dir, f))
    fs.writeFileSync(path.join(dir, `${base}.kicad_dru`), druText)
    fs.writeFileSync(path.join(dir, "fp-lib-table"), fs.readFileSync(path.join(src, "fp-lib-table"), "utf8").split("${KIPRJMOD}").join(src))
    const pcb = path.join(dir, `${base}.kicad_pcb`)
    const script = path.join(dir, "edit.py")
    fs.writeFileSync(script, [
      "import sys, pcbnew",
      "b = pcbnew.LoadBoard(sys.argv[1])",
      "f = {p.GetReference(): p for p in b.GetFootprints()}",
      "mm = pcbnew.FromMM",
      "def at(ref, x, y, deg=0):",
      "    f[ref].SetOrientationDegrees(deg)",
      "    f[ref].SetPosition(pcbnew.VECTOR2I(mm(x), mm(y)))",
      "def track(x0, y0, x1, y1, layer, net):",
      "    t = pcbnew.PCB_TRACK(b)",
      "    t.SetStart(pcbnew.VECTOR2I(mm(x0), mm(y0))); t.SetEnd(pcbnew.VECTOR2I(mm(x1), mm(y1)))",
      "    t.SetWidth(mm(0.3)); t.SetLayer(layer); t.SetNet(b.FindNet(net)); b.Add(t)",
      "def via(x, y, net):",
      "    v = pcbnew.PCB_VIA(b)",
      "    v.SetPosition(pcbnew.VECTOR2I(mm(x), mm(y))); v.SetWidth(mm(0.8)); v.SetDrill(mm(0.4)); v.SetNet(b.FindNet(net)); b.Add(v)",
      ...edits,
      "b.Save(sys.argv[1])",
      "",
    ].join("\n"))
    const run = spawnSync(defaultKicadPython(), ["-I", script, pcb], { encoding: "utf8" })
    if (run.status !== 0) throw new Error(`editing the scratch board failed: ${run.stderr}`)
    const out = path.join(dir, "drc.json")
    spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "--output", out, pcb], { encoding: "utf8" })
    const report: unknown = JSON.parse(fs.readFileSync(out, "utf8"))
    const violations = typeof report === "object" && report !== null && "violations" in report && Array.isArray(report.violations) ? report.violations : undefined
    if (violations === undefined) throw new Error(`${out}: no violations array in the DRC report`)
    return violations.map((v: unknown) => ({
      type: text(v, "type"),
      severity: text(v, "severity"),
      description: text(v, "description"),
      items: typeof v === "object" && v !== null && "items" in v && Array.isArray(v.items) ? v.items.map((i: unknown) => text(i, "description")) : [],
    }))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const naming = (fs_: readonly Finding[], rule: string): readonly Finding[] => fs_.filter((f) => f.description.includes(`'${rule}'`))
const ofPart = (f: Finding, ref: string): boolean => f.items.some((i) => new RegExp(` of ${ref}( |$)`).test(i))

/**
 * U2 laid on the power board at (25, 95), in the supply zone of its 60 x 105 outline (round 8, G361; the power intent's
 * supply zone, x 0 to 60, y 70.42 to 99.5): its package (F.Fab, tab and body) over x 22.54 to 32.54, y 75.54 to 91.19,
 * its screw hole at (27.54, 78.34), its pads at y 95 (x 25, 27.54, 30.08; pad 3 is VA_PROTO). Every copper case below
 * sits 15 west and 55 south of round 5's, which had U2 at (40, 40) on the 108 x 49 outline.
 */
const U2_ON_BOARD = ["at('U2', 25.0, 95.0)"]

test("finding 1: the washer silk rule fires beside a standoff hole and not on U2's own screw hole; the bench's every-NPTH condition did", () => {
  const dru = committed("power")
  // beside MH1 at (13.5, 14) in the board's frame (anchors.ts standoffHoles, G361), the offset round 4 used from (5, 5)
  const near = naming(drc("power", dru, ["at('R5', 11.5, 17.0)"]), WASHER_SILK_RULE).filter((f) => ofPart(f, "R5"))
  expect(near.length).toBeGreaterThan(0)
  for (const f of near) expect(f.severity).toBe("error")
  expect(naming(drc("power", dru, ["at('R5', 11.5, 27.0)"]), WASHER_SILK_RULE).filter((f) => ofPart(f, "R5"))).toEqual([])
  expect(naming(drc("power", dru, U2_ON_BOARD), WASHER_SILK_RULE).filter((f) => ofPart(f, "U2"))).toEqual([])
  const everyNpth = dru.replace(/\(condition "B\.Pad_Type == 'NPTH, mechanical' && \([^"]*\)"\)/, "(condition \"B.Pad_Type == 'NPTH, mechanical'\")")
  expect(everyNpth).not.toBe(dru)
  expect(naming(drc("power", everyNpth, U2_ON_BOARD), WASHER_SILK_RULE).filter((f) => ofPart(f, "U2")).length).toBeGreaterThan(0)
}, 240_000)

test("G357: another net's front track and any via under U2 fail by the rules' names; U2's own net and the back copper do not; removed, all pass", () => {
  const copper = [
    ...U2_ON_BOARD,
    "track(15.0, 83.0, 40.0, 83.0, pcbnew.F_Cu, '/V_COIL')",
    "track(15.0, 87.0, 40.0, 87.0, pcbnew.F_Cu, '/GND')",
    "track(15.0, 85.0, 40.0, 85.0, pcbnew.B_Cu, '/V_LED')",
    "via(29.0, 80.0, '/GND')",
  ]
  const fired = drc("power", committed("power"), copper)
  const tracks = naming(fired, TAB_TRACK_RULE)
  expect(tracks.map((f) => f.items.join(" | "))).toEqual(["Track [/V_COIL] on F.Cu, length 25.0000 mm"])
  for (const f of tracks) expect(f.severity).toBe("error")
  expect(naming(fired, TAB_VIA_RULE).map((f) => f.items.join(" | "))).toEqual(["Via [/GND] on F.Cu - B.Cu"])
  const power = committed("power")
  const loosened = power.slice(0, power.indexOf("# custom_design_rules.laid_down_tab"))
  expect(loosened).not.toContain("G357")
  const passed = drc("power", loosened, copper)
  expect(passed.filter((f) => f.type === "items_not_allowed")).toEqual([])
}, 240_000)

test("G339: the TO-92's own pads pass DRC under the committed rules and fail without them", () => {
  for (const [board, ref] of [["bypass", "Q1"], ["io", "Q5"]] as const) {
    const inPart = (fs_: readonly Finding[]): number => fs_.filter((f) => (f.type === "clearance" || f.type === "annular_width") && f.items.every((i) => i.includes(` of ${ref}`))).length
    expect({ board, committed: inPart(drc(board, committed(board), [])) }).toEqual({ board, committed: 0 })
    const without = committed(board).slice(0, committed(board).indexOf("# custom_design_rules.standard_footprints"))
    expect(without).not.toContain("G339")
    expect(inPart(drc(board, without, []))).toBeGreaterThan(0)
  }
}, 240_000)

test("G357 pad row: a VA_PROTO track under the tab fails by the rule's name, one on the pad row does not; removed, both pass", () => {
  const copper = [
    ...U2_ON_BOARD,
    "track(15.0, 90.0, 40.0, 90.0, pcbnew.F_Cu, '/VA_PROTO')",
    "track(22.7, 91.0, 23.5, 91.0, pcbnew.F_Cu, '/VIN_9V')",
    "track(30.08, 95.0, 40.0, 95.0, pcbnew.F_Cu, '/VA_PROTO')",
    "track(15.0, 85.0, 40.0, 85.0, pcbnew.F_Cu, '/GND')",
  ]
  const fired = naming(drc("power", committed("power"), copper), TAB_PAD_ROW_RULE)
  // under the body near the pad side, and inside the package's pad-side corner (13.55 from the hole's centre, the
  // derivation's extreme being 13.79): both reported, at error; the pad-row track and the GND track are not
  expect(fired.map((f) => f.items.filter((i) => i.startsWith("Track")).join(" | ")).sort()).toEqual([
    "Track [/VA_PROTO] on F.Cu, length 25.0000 mm",
    "Track [/VIN_9V] on F.Cu, length 0.8000 mm",
  ])
  for (const f of fired) expect(f.severity).toBe("error")
  const power = committed("power")
  const start = power.indexOf("# custom_design_rules.laid_down_tab.pad_row_only")
  const loosened = power.slice(0, start) + power.slice(power.indexOf("# custom_design_rules.laid_down_tab (G357): no via"))
  expect(loosened).not.toContain(TAB_PAD_ROW_RULE)
  expect(() => verifyDru(RULES, "power", loosened, RULES_PATH)).toThrow("is not what")
  expect(naming(drc("power", loosened, copper), TAB_PAD_ROW_RULE)).toEqual([])
  expect(drc("power", loosened, copper).filter((f) => f.type === "hole_clearance" && f.items.some((i) => i.includes("VA_PROTO") || i.includes("VIN_9V")))).toEqual([])
}, 240_000)

/**
 * G369's courtyard rule on KiCad DRC's own measured gap, ported from the bench's G341 tests
 * (integration/circuits/h7-seed-bench-drc-rules.test.ts): on a scratch copy of the bypass board R9 and R10 (axial
 * resistors, rectangular courtyards) set side by side, R10 shifted `offset` from where pcbnew's courtyard bounding boxes
 * meet. THE OFFSET IS NOT DRC'S GAP: the bench measured DRC reporting 0.1 more than the offset (0.0 at -0.1 and below), so
 * the raised-rule test reads DRC's figure rather than trust the offset. At min 0 the rule asks what KiCad's built-in
 * courtyards_overlap check asks, and KiCad words a 0 mm finding as a plain "Courtyards overlap" without the rule's name, so
 * the raised copy is what shows the committed rule is the one KiCad applies.
 */
function pairFindings(offset: number, druText: string): readonly string[] {
  const edits = [
    "a, c = f['R9'], f['R10']",
    "for p, y in ((a, 50.0), (c, 70.0)):",
    "    p.SetOrientationDegrees(0)",
    "    p.SetPosition(pcbnew.VECTOR2I(mm(25.0), mm(y)))",
    "    p.BuildCourtyardCaches()",
    "ab = a.GetCourtyard(pcbnew.F_CrtYd).BBox()",
    "cb = c.GetCourtyard(pcbnew.F_CrtYd).BBox()",
    `c.SetPosition(pcbnew.VECTOR2I(c.GetPosition().x + ab.GetLeft() - cb.GetLeft(), c.GetPosition().y + ab.GetBottom() - cb.GetTop() + mm(${offset})))`,
  ]
  return drc("bypass", druText, edits)
    .filter((v) => v.type === "courtyards_overlap" && v.items.includes("Footprint R9") && v.items.includes("Footprint R10"))
    .map((v) => `${v.severity}: ${v.description}`)
}

const OFFSETS: readonly (readonly [number, string])[] = [[-0.2, "0.0000"], [-0.1, "0.0000"], [-0.05, "0.0500"], [0.25, "0.3500"]]

test("G369: the committed courtyard rule is the one KiCad applies: raised to 1 mm, each pair fails naming it, at DRC's own measured gap", () => {
  const raised = committed("bypass").replace("\t\t(min 0mm))", "\t\t(min 1mm))")
  expect(raised).not.toBe(committed("bypass"))
  for (const [offset, actual] of OFFSETS) {
    expect({ offset, fired: pairFindings(offset, raised) }).toEqual({ offset, fired: [`error: Courtyards overlap (rule '${COURTYARD_RULE}' clearance 1.0000 mm; actual ${actual} mm)`] })
  }
}, 480_000)

test("G369 at min 0: overlapping or touching courtyards (DRC's gap 0.0) fail at error; a 0.05 gap and the placer's 0.25 (0.35 by DRC) pass", () => {
  const dru = committed("bypass")
  for (const offset of [-0.2, -0.1]) expect({ offset, fired: pairFindings(offset, dru) }).toEqual({ offset, fired: ["error: Courtyards overlap"] })
  for (const offset of [-0.05, 0.25]) expect({ offset, fired: pairFindings(offset, dru) }).toEqual({ offset, fired: [] })
}, 480_000)
