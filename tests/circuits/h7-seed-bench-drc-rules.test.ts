/**
 * THE BENCH BOARD'S CUSTOM DESIGN RULES (h7 Seed bench board plan, Task 9 fix round 1, review I-1 and I-6):
 * drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_dru, generated from the approved placement-rules.json by
 * circuits/h7-seed-bench/layout/drc-rules.ts and held to it byte for byte:
 * - G315's 2 mm courtyard clearance, exactly tools/pcb/courtyard-rule.ts's rule text;
 * - G312's "no silkscreen under the washer": silkscreen at least (7.0 - 3.2) / 2 = 1.9 from each mounting hole's NPTH
 *   pad, so none reaches inside the 3.5 washer radius. Shown to fire on a fixture, and not to fire clear of the washer.
 */
import { expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { benchDruText } from "../../circuits/h7-seed-bench/layout/drc-rules.ts"
import { defaultKicadCli, defaultKicadPython } from "../../lib/kicad/install.ts"
import { courtyardRuleText } from "../../tools/pcb/courtyard-rule.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const RULES_PATH = path.join(DIR, "placement-rules.json")
const RULES: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
const DRU = path.join(DIR, "h7-seed-bench.kicad_dru")

test("the committed .kicad_dru is what the approved rules generate, the courtyard rule first and unchanged", () => {
  const text = benchDruText(RULES, RULES_PATH)
  expect(fs.readFileSync(DRU, "utf8")).toBe(text)
  expect(text.startsWith(courtyardRuleText(RULES, RULES_PATH))).toBe(true)
  expect(text).toContain("(min 2mm)")
  expect(text).toContain("(constraint silk_clearance (min 1.9mm))")
})

test("the only NPTH pads on the board are the four mounting holes, which the silk rule's condition relies on", () => {
  const board = fs.readFileSync(path.join(DIR, "h7-seed-bench.kicad_pcb"), "utf8")
  expect(board.split("np_thru_hole").length - 1).toBe(4)
})

/** DRC on a scratch copy of the board with J27 moved to (x, y): the silk findings that name the washer rule, each as "<severity>: <description>". */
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
      typeof v === "object" && v !== null && "description" in v && typeof v.description === "string" && v.description.includes("no silkscreen under a washer")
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
