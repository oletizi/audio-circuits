/**
 * THE BENCH BOARD'S CUSTOM DESIGN RULES (h7 Seed bench board plan, Task 9 fix round 1, review I-1 and I-6):
 * drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_dru, generated from the approved placement-rules.json by
 * circuits/h7-seed-bench/layout/drc-rules.ts and held to it byte for byte:
 * - G341's courtyard rule (courtyards may touch, never overlap; it replaced G315's 2 mm on this board), at the approved
 *   separation.part_to_part.min_gap_mm, 0. Shown to fire on two overlapping courtyards and not on two that touch;
 * - G312's "no silkscreen under the washer": silkscreen at least (7.0 - 3.2) / 2 = 1.9 from each mounting hole's NPTH
 *   pad, so none reaches inside the 3.5 washer radius. Shown to fire on a fixture, and not to fire clear of the washer.
 */
import { expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { benchCourtyardRuleText, benchDruText, COURTYARD_RULE } from "../../circuits/h7-seed-bench/layout/drc-rules.ts"
import { defaultKicadCli, defaultKicadPython } from "../../lib/kicad/install.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const RULES_PATH = path.join(DIR, "placement-rules.json")
const RULES: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
const DRU = path.join(DIR, "h7-seed-bench.kicad_dru")

test("the committed .kicad_dru is what the approved rules generate, the courtyard rule first and unchanged", () => {
  const text = benchDruText(RULES, RULES_PATH)
  expect(fs.readFileSync(DRU, "utf8")).toBe(text)
  expect(text.startsWith(benchCourtyardRuleText(RULES, RULES_PATH))).toBe(true)
  expect(text).toContain(`(rule "${COURTYARD_RULE}"\n\t(constraint courtyard_clearance\n\t\t(min 0mm))`)
  // G315's 2 mm no longer binds this board (G341): no courtyard rule at any other figure
  expect(text.split("courtyard_clearance").length - 1).toBe(1)
  expect(text).toContain("(constraint silk_clearance (min 1.9mm))")
})

test("the only NPTH pads on the board are the four mounting holes, which the silk rule's condition relies on", () => {
  const board = fs.readFileSync(path.join(DIR, "h7-seed-bench.kicad_pcb"), "utf8")
  expect(board.split("np_thru_hole").length - 1).toBe(4)
})

/**
 * DRC on a scratch copy of the board with J27 moved to (x, y): J27's silk findings that name the washer rule, each as
 * "<severity>: <description>". Only J27's, because J27 is what this test moves. The committed board's PARKED parts are
 * not placed; at the 140 mm outline (G341) the parking rows put C16's reference 1.83 from MH3's hole and the rule reported
 * it. At the outline committed now (`OUTLINE_SIZE`), KiCad DRC on an unmoved scratch copy of the committed board reports
 * no washer-rule finding on any part (measured in the final-review fix wave), so the J27 scope no longer excludes one.
 */
function washerFindings(x: number, y: number): readonly string[] {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bench-dru-"))
  try {
    for (const f of ["h7-seed-bench.kicad_pcb", "h7-seed-bench.kicad_pro", "h7-seed-bench.kicad_dru"]) fs.copyFileSync(path.join(DIR, f), path.join(dir, f))
    fs.writeFileSync(path.join(dir, "fp-lib-table"), fs.readFileSync(path.join(DIR, "fp-lib-table"), "utf8").split("${KIPRJMOD}").join(DIR))
    const script = path.join(dir, "move.py")
    fs.writeFileSync(script, ["import sys, pcbnew", "b = pcbnew.LoadBoard(sys.argv[1])", "f = {p.GetReference(): p for p in b.GetFootprints()}['J27']",
      "f.SetPosition(pcbnew.VECTOR2I(pcbnew.FromMM(float(sys.argv[2])), pcbnew.FromMM(float(sys.argv[3]))))", "f.SetOrientationDegrees(0)", "b.Save(sys.argv[1])", ""].join("\n"))
    const board = path.join(dir, "h7-seed-bench.kicad_pcb")
    const move = spawnSync(defaultKicadPython(), ["-I", script, board, String(x), String(y)], { encoding: "utf8" })
    if (move.status !== 0) throw new Error(`moving J27 failed: ${move.stderr}`)
    const out = path.join(dir, "drc.json")
    spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "--output", out, board], { encoding: "utf8" })
    const report: unknown = JSON.parse(fs.readFileSync(out, "utf8"))
    const violations = typeof report === "object" && report !== null && "violations" in report && Array.isArray(report.violations) ? report.violations : []
    return violations.flatMap((v: unknown) =>
      typeof v === "object" && v !== null && "description" in v && typeof v.description === "string" && v.description.includes("no silkscreen under a washer") &&
      "items" in v && Array.isArray(v.items) && v.items.some((i: unknown) => typeof i === "object" && i !== null && "description" in i && typeof i.description === "string" && / of J27( |$)/.test(i.description))
        ? [`${"severity" in v && typeof v.severity === "string" ? v.severity : "<no severity>"}: ${v.description}`]
        : [])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test("silkscreen inside a washer's 3.5 radius fails DRC by the rule's name; clear of it, nothing", () => {
  const fired = washerFindings(9.2, 7.0)
  expect(fired.length).toBeGreaterThan(0)
  // at ERROR, so the DRC policy's error count fails on it (review n-1): a warning would let the silk through
  for (const f of fired) expect(f.startsWith("error: ")).toBe(true)
  expect(washerFindings(12.5, 7.0)).toEqual([])
}, 240_000)

/** KiCad DRC on a scratch copy of the committed board with the given .kicad_dru text: the count of each violation type. */
function violationTypes(druText: string): ReadonlyMap<string, number> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bench-dru-g339-"))
  try {
    for (const f of ["h7-seed-bench.kicad_pcb", "h7-seed-bench.kicad_pro"]) fs.copyFileSync(path.join(DIR, f), path.join(dir, f))
    fs.writeFileSync(path.join(dir, "h7-seed-bench.kicad_dru"), druText)
    fs.writeFileSync(path.join(dir, "fp-lib-table"), fs.readFileSync(path.join(DIR, "fp-lib-table"), "utf8").split("${KIPRJMOD}").join(DIR))
    const out = path.join(dir, "drc.json")
    const board = path.join(dir, "h7-seed-bench.kicad_pcb")
    spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "--output", out, board], { encoding: "utf8" })
    const report: unknown = JSON.parse(fs.readFileSync(out, "utf8"))
    if (typeof report !== "object" || report === null || !("violations" in report) || !Array.isArray(report.violations)) throw new Error(`${out}: no violations array in the DRC report`)
    const counts = new Map<string, number>()
    for (const v of report.violations) {
      const type = typeof v === "object" && v !== null && "type" in v && typeof v.type === "string" ? v.type : "<no type>"
      counts.set(type, (counts.get(type) ?? 0) + 1)
    }
    return counts
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const IN_PART = ["clearance", "annular_width", "hole_to_hole"] as const

test("G339: copper inside one standard footprint passes DRC under the committed rules, and fails without the G339 rules", () => {
  const committed = violationTypes(fs.readFileSync(DRU, "utf8"))
  for (const t of IN_PART) expect(committed.get(t) ?? 0).toBe(0)
  const withoutG339 = fs.readFileSync(DRU, "utf8").split("\n(rule \"pads inside one standard footprint")[0]
  expect(withoutG339).not.toContain("G339")
  const before = violationTypes(withoutG339)
  for (const t of IN_PART) expect(before.get(t) ?? 0).toBeGreaterThan(0)
}, 240_000)

/**
 * DRC on a scratch copy of the committed board with R11 and R12 (axial resistors, rectangular courtyards) set side by
 * side, R12 shifted `offset` from where pcbnew's courtyard bounding boxes would meet, under the .kicad_dru text
 * `druText`: the courtyards_overlap findings naming both, each as "<severity>: <description>". THE OFFSET IS NOT KiCad
 * DRC'S GAP: measured, DRC reports an actual gap 0.1 larger than the offset (0.35 at 0.25, 0.05 at -0.05) and 0.0 at -0.1
 * and below, so the tests read DRC's own figure rather than trust the offset.
 */
function courtyardFindings(offset: number, druText: string): readonly string[] {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bench-dru-g341-"))
  try {
    for (const f of ["h7-seed-bench.kicad_pcb", "h7-seed-bench.kicad_pro"]) fs.copyFileSync(path.join(DIR, f), path.join(dir, f))
    fs.writeFileSync(path.join(dir, "h7-seed-bench.kicad_dru"), druText)
    fs.writeFileSync(path.join(dir, "fp-lib-table"), fs.readFileSync(path.join(DIR, "fp-lib-table"), "utf8").split("${KIPRJMOD}").join(DIR))
    const script = path.join(dir, "pair.py")
    fs.writeFileSync(script, [
      "import sys, pcbnew",
      "b = pcbnew.LoadBoard(sys.argv[1])",
      "f = {p.GetReference(): p for p in b.GetFootprints()}",
      "a, c = f['R11'], f['R12']",
      "for p, y in ((a, 50.0), (c, 70.0)):",
      "    p.SetOrientationDegrees(0)",
      "    p.SetPosition(pcbnew.VECTOR2I(pcbnew.FromMM(60.0), pcbnew.FromMM(y)))",
      "    p.BuildCourtyardCaches()",
      "ab = a.GetCourtyard(pcbnew.F_CrtYd).BBox()",
      "cb = c.GetCourtyard(pcbnew.F_CrtYd).BBox()",
      "c.SetPosition(pcbnew.VECTOR2I(c.GetPosition().x + ab.GetLeft() - cb.GetLeft(), c.GetPosition().y + ab.GetBottom() - cb.GetTop() + pcbnew.FromMM(float(sys.argv[2]))))",
      "b.Save(sys.argv[1])",
      "",
    ].join("\n"))
    const board = path.join(dir, "h7-seed-bench.kicad_pcb")
    const move = spawnSync(defaultKicadPython(), ["-I", script, board, String(offset)], { encoding: "utf8" })
    if (move.status !== 0) throw new Error(`setting R11 and R12 side by side failed: ${move.stderr}`)
    const out = path.join(dir, "drc.json")
    spawnSync(defaultKicadCli(), ["pcb", "drc", "--format", "json", "--severity-all", "--output", out, board], { encoding: "utf8" })
    const report: unknown = JSON.parse(fs.readFileSync(out, "utf8"))
    if (typeof report !== "object" || report === null || !("violations" in report) || !Array.isArray(report.violations)) throw new Error(`${out}: no violations array in the DRC report`)
    return report.violations.flatMap((v: unknown) => {
      if (typeof v !== "object" || v === null || !("type" in v) || v.type !== "courtyards_overlap") return []
      const items = "items" in v && Array.isArray(v.items) ? v.items : []
      const names = items.map((i: unknown) => typeof i === "object" && i !== null && "description" in i && typeof i.description === "string" ? i.description : "")
      if (!names.some((n) => n.includes("R11")) || !names.some((n) => n.includes("R12"))) return []
      const severity = "severity" in v && typeof v.severity === "string" ? v.severity : "<no severity>"
      const description = "description" in v && typeof v.description === "string" ? v.description : "<no description>"
      return [`${severity}: ${description}`]
    })
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

/**
 * WHAT THE TWO TESTS BELOW SHOW (review M-1). At min 0 the custom rule asks what KiCad's built-in courtyards_overlap
 * check asks (error in the board's .kicad_pro), and KiCad words a 0 mm finding as a plain "Courtyards overlap" without the
 * rule's name, so the committed-file test shows the board's DRC, not the rule alone. The first test shows the rule is the
 * one KiCad applies: raised to 1 mm in a scratch copy, every finding names it and quotes DRC's measured gap.
 *
 * MEASURED, AND NOT WHAT "MAY TOUCH" SAYS: KiCad 10 reports courtyards that touch (its actual 0.0000 mm) as overlapping
 * at min 0. A 0.05 mm gap passes. So DRC enforces "a positive gap", a hair stricter than G341's "may touch"; the placer's
 * 0.25 sits well clear of both.
 */
const OFFSETS: readonly (readonly [number, string])[] = [[-0.2, "0.0000"], [-0.1, "0.0000"], [-0.05, "0.0500"], [0.25, "0.3500"]]

test("the committed courtyard rule is the one KiCad applies: raised to 1 mm, each pair fails naming it, at DRC's own measured gap", () => {
  const raised = fs.readFileSync(DRU, "utf8").replace("\t\t(min 0mm))", "\t\t(min 1mm))")
  expect(raised).not.toBe(fs.readFileSync(DRU, "utf8"))
  for (const [offset, actual] of OFFSETS) {
    const fired = courtyardFindings(offset, raised)
    expect({ offset, fired }).toEqual({ offset, fired: [`error: Courtyards overlap (rule '${COURTYARD_RULE}' clearance 1.0000 mm; actual ${actual} mm)`] })
  }
}, 480_000)

test("G341 at min 0: overlapping or touching courtyards (DRC's gap 0.0) fail the board's DRC at error; a 0.05 gap and the placer's 0.25 (0.35 by DRC) pass", () => {
  const committed = fs.readFileSync(DRU, "utf8")
  for (const offset of [-0.2, -0.1]) expect({ offset, fired: courtyardFindings(offset, committed) }).toEqual({ offset, fired: ["error: Courtyards overlap"] })
  for (const offset of [-0.05, 0.25]) expect({ offset, fired: courtyardFindings(offset, committed) }).toEqual({ offset, fired: [] })
}, 480_000)
