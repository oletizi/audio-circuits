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
 * "<severity>: <description>". Only J27's: the committed board's PARKED parts are not placed, and since the outline went
 * from 150 to 140 deep (G341, OUTLINE_SIZE) the parking rows put C16's reference 1.83 from MH3's hole, which the rule
 * reports too; that is the parking block, not a candidate, and not what this test moves.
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
 * side so their courtyards' facing edges are `gap` apart (negative overlaps): the courtyards_overlap findings naming
 * both, each as "<severity>: <description>".
 */
function courtyardFindings(gap: number): readonly string[] {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bench-dru-g341-"))
  try {
    for (const f of ["h7-seed-bench.kicad_pcb", "h7-seed-bench.kicad_pro", "h7-seed-bench.kicad_dru"]) fs.copyFileSync(path.join(DIR, f), path.join(dir, f))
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
    const move = spawnSync(defaultKicadPython(), ["-I", script, board, String(gap)], { encoding: "utf8" })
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

test("G341: two courtyards overlapping by 0.1 fail DRC at error; touching, or 0.25 apart as the placer sets them, nothing", () => {
  const overlapping = courtyardFindings(-0.1)
  expect(overlapping.length).toBeGreaterThan(0)
  for (const f of overlapping) expect(f.startsWith("error: ")).toBe(true)
  expect(courtyardFindings(0)).toEqual([])
  expect(courtyardFindings(0.25)).toEqual([])
}, 360_000)
