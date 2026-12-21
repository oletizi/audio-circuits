import { describe, expect, test } from "bun:test"
import { decideDrill, placeRows, proposedTemplate, proposals, type Proposal } from "../../tools/cad/drill.ts"
import { requireBodies } from "../../tools/cad/fit-geometry.ts"
import { judge, type EnclosureRules, type FitMeasurement, type FitResult } from "../../tools/cad/fit.ts"
import { writeReport, type ReportMeta } from "../../tools/cad/report.ts"
import { parseTaydaTemplate } from "../../tools/cad/template.ts"

const RULES: EnclosureRules = { status: "unconfirmed", allowed_overlaps: [] }

const TEMPLATE = "A\t8.0\t-21.438\t9.378\nA\t6.0\t18.5\t-26.5\n"
const HOLES = parseTaydaTemplate(TEMPLATE)

function rows(m: FitMeasurement[]): FitResult[] {
  return judge(m, RULES)
}

const passRow: FitMeasurement = { check: 4, subject: "POT1 thread beyond the face (hole 1)", measured_mm: 4.2, unit: "mm", hole: 1, note: "", limit: { kind: "at least", value_mm: 2.2, valueSource: "nut and washer", stack: ["pcbway-hole-position"] } }
const notRunRow: FitMeasurement = { check: 6, subject: "POT1 pins through the board (hole 1)", measured_mm: 2, unit: "mm", hole: 1, note: "", notRun: 'alpha-rv16af41-15r1 has no datum "min_pin_protrusion" (record it with its source)' }
const noLimitRow: FitMeasurement = { check: 5, subject: "J4 jack axis to hole 15 axis", measured_mm: 2, unit: "deg", note: "", limit: null }
const ledShort = (shortfall: number): FitMeasurement => ({
  check: 3,
  subject: "LED1 bezel (A-660) in hole 2",
  measured_mm: shortfall,
  unit: "mm",
  hole: 2,
  note: "",
  limit: { kind: "at most", value_mm: 0, valueSource: "A-660 needs 7.7", stack: [] },
  proposeDia: { mm: 7.7, cite: "hand-built-parts.csv: 7.7mm mounting hole" },
})

function meta(over: Partial<ReportMeta> = {}): ReportMeta {
  return {
    partSet: "digikey",
    forkCommit: "3636d02d3a03843115557e22d22096d741d1f5e5",
    unmodelled: ["U9: model SOIC-8.step is not in /models"],
    layerOverrides: ["SW1"],
    omitted: { POT1: ["thread, shaft chamfer, knurl", "can rear embossing"] },
    date: "2026-12-20",
    reading: "half-body-height",
    template: "docs/soundsketch/drill/tayda-125B-soundsketch.txt",
    drill: decideDrill(HOLES, rows([passRow]), null),
    proposedTemplate: null,
    rules: RULES,
    enclosureOpen: ["outer wall draft: drawn, not dimensioned"],
    notModelled: ["the four screw bosses inside the body"],
    rerun: null,
    boxed: [],
    stepState: "the build state",
    decisions: [],
    ...over,
  }
}

describe("writeReport", () => {
  test("the report names the fork commit and part set", () => {
    const md = writeReport(rows([passRow]), meta())
    const head = md.split("\n").slice(0, 8).join("\n")
    expect(head).toContain("3636d02d3a03843115557e22d22096d741d1f5e5")
    expect(head).toContain("digikey")
    expect(head).toContain("2026-12-20")
  })

  test("the drill template section comes before every check table", () => {
    const md = writeReport(rows([passRow]), meta())
    expect(md.indexOf("## Drill template")).toBeGreaterThan(0)
    expect(md.indexOf("## Drill template")).toBeLessThan(md.indexOf("## Check 4"))
  })

  test("an unmodelled part appears in the report", () => {
    expect(writeReport(rows([passRow]), meta())).toContain("U9: model SOIC-8.step is not in /models")
  })

  test("omitted features appear beside their part", () => {
    const line = writeReport(rows([passRow]), meta()).split("\n").find((l) => l.startsWith("| 1 | POT1 thread beyond the face"))
    expect(line).toContain("thread, shaft chamfer, knurl")
    expect(line).toContain("can rear embossing")
  })

  test('"not run" and "no limit" rows are never counted as passes in the summary line', () => {
    const md = writeReport(rows([passRow, notRunRow, noLimitRow]), meta())
    const summary = md.split("\n").find((l) => /^\d+ rows: /.test(l))
    expect(summary).toContain("3 rows: 1 pass, 0 fail, 1 not run, 1 no limit")
  })

  test("a missing datum is listed among what blocks the checks", () => {
    expect(writeReport(rows([passRow, notRunRow]), meta())).toContain("alpha-rv16af41-15r1 datum min_pin_protrusion")
  })
})

describe("the drill-template decisions", () => {
  test("a line is kept only where every row bearing on it passes", () => {
    const [one] = decideDrill(HOLES, rows([passRow]), null)
    expect(one?.status).toBe("kept")
    const [again] = decideDrill(HOLES, rows([passRow, notRunRow]), null)
    expect(again?.status).toBe("undecided")
    expect(again?.settle.join(" ")).toContain("min_pin_protrusion")
  })

  test("a line is changed to the part's own stated hole only when the re-run clears its row", () => {
    const before = rows([ledShort(1.7)])
    expect(proposals(before).map((p) => [p.line, p.mm])).toEqual([[2, 7.7]])
    const cleared = decideDrill(HOLES, before, rows([ledShort(0)]))[1]
    expect(cleared?.status).toBe("changed")
    expect(cleared?.newDia).toBe(7.7)
    const still = decideDrill(HOLES, before, rows([ledShort(0.4)]))[1]
    expect(still?.status).toBe("undecided")
  })

  test("R21: a re-run row may be left only 'not run' for Tayda's drilled-diameter tolerance, nothing else", () => {
    const before = rows([ledShort(1.7)])
    const tolOnly: FitMeasurement = { ...ledShort(0), limit: { kind: "at most", value_mm: 0, valueSource: "A-660 needs 7.7", stack: ["tayda-drill-diameter"] } }
    const changed = decideDrill(HOLES, before, rows([tolOnly]))[1]
    expect(changed?.status).toBe("changed")
    expect(changed?.decidedBy.join(" ")).toContain("tayda-drill-diameter")
    const otherDatum: FitMeasurement = { ...ledShort(0), notRun: 'A-660 (led-bezel-5mm) has no datum "hole_needed"' }
    expect(decideDrill(HOLES, before, rows([otherDatum]))[1]?.status).toBe("undecided")
    const noLimit: FitMeasurement = { ...ledShort(0), limit: null }
    expect(decideDrill(HOLES, before, rows([noLimit]))[1]?.status).toBe("undecided")
  })

  test("no failing row is orphaned: a row with no hole goes to the lines of the parts it names, or to the unplaced list", () => {
    const pot: FitMeasurement = { ...passRow }
    const jack: FitMeasurement = { check: 4, subject: "J5 thread (hole 2)", measured_mm: 4, unit: "mm", hole: 2, note: "", limit: { kind: "at least", value_mm: 2, valueSource: "x", stack: [] } }
    const clearance: FitMeasurement = { check: 1, subject: "J5 to the nearest face part (POT1), build state", measured_mm: 0.05, unit: "mm", note: "", limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: ["a5165-general-0.0"] } }
    const nowhere: FitMeasurement = { check: 8, subject: "daisy-seed to the lid's inner face", measured_mm: 1, unit: "mm", note: "", notRun: "daisy-seed has no datum \"x\"" }
    const results = rows([pot, jack, clearance, nowhere])
    const placed = placeRows(results)
    expect(placed.byLine.get(1)?.map((r) => r.subject)).toContain(clearance.subject)
    expect(placed.byLine.get(2)?.map((r) => r.subject)).toContain(clearance.subject)
    expect(placed.unplaced.map((r) => r.subject)).toEqual([nowhere.subject])
    const drill = decideDrill(HOLES, results, null)
    expect(drill[0]?.status).toBe("undecided")
    const md = writeReport(results, meta({ drill }))
    const decision = md.slice(md.indexOf("## Drill template"), md.indexOf("## Count"))
    for (const r of results.filter((x) => x.verdict === "fail" || x.verdict === "not run")) expect(decision).toContain(r.subject)
  })

  test("a row naming several holes counts on each of them", () => {
    const spacing: FitMeasurement = { check: 2, subject: "template spacing: holes 1 from holes 2", measured_mm: 0.2, unit: "mm", hole: 1, holes: [1, 2], note: "", limit: null }
    const placed = placeRows(rows([spacing]))
    expect(placed.byLine.get(2)?.length).toBe(1)
  })

  test("a change stands only if the whole re-run has no new fail: on another line, or on no line", () => {
    const before = rows([ledShort(1.7), passRow])
    const otherLine: FitMeasurement = { ...passRow, measured_mm: 1 }
    const another = decideDrill(HOLES, before, rows([ledShort(0), otherLine]))
    expect(another[1]?.status).toBe("undecided")
    expect(another[1]?.settle.join(" ")).toContain("POT1 thread beyond the face")
    const nowhere: FitMeasurement = { check: 8, subject: "daisy-seed to the lid's inner face", measured_mm: -1, unit: "mm", note: "", limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: [] } }
    expect(decideDrill(HOLES, before, rows([ledShort(0), passRow, nowhere]))[1]?.status).toBe("undecided")
    expect(decideDrill(HOLES, before, rows([ledShort(0), passRow]))[1]?.status).toBe("changed")
  })

  test("the report carries the re-run's count and every row whose verdict it changed", () => {
    const before = rows([ledShort(1.7), passRow])
    const rerun = rows([ledShort(0), passRow])
    const md = writeReport(before, meta({ drill: decideDrill(HOLES, before, rerun), rerun }))
    const drill = md.slice(md.indexOf("## Drill template"), md.indexOf("## Count"))
    expect(drill).toContain("Re-run on the proposed template: 2 rows: 2 pass, 0 fail")
    expect(drill).not.toContain("..")
    expect(drill).toContain("LED1 bezel (A-660) in hole 2: fail → pass")
  })

  test("the report says which state the STEP and renders show, and lists the boxed bodies", () => {
    const md = writeReport(rows([passRow]), meta({ boxed: ["POT1", "K1"], stepState: "the build state the checks measured" }))
    expect(md).toContain("the build state the checks measured")
    expect(md).toMatch(/boxed[^\n]*POT1, K1/)
  })

  test("the owner's recorded build decisions are in the report, quoted", () => {
    const md = writeReport(rows([passRow]), meta({ decisions: [{ id: "G351", owner: "I'll remove the pot alignment tabs. dont worry about them", decides: "the pots are fitted without their anti-rotation tab", refs: ["POT1"] }] }))
    expect(md).toContain("G351")
    expect(md).toContain("I'll remove the pot alignment tabs. dont worry about them")
  })

  test("a contributor known to be missing makes a passing row not run, named in its MISSING list", () => {
    const r = rows([{ ...passRow, limit: { kind: "at least", value_mm: 2.2, valueSource: "x", stack: ["pcbway-hole-position"], stackMissing: ['dailywell has no datum "body_height"'] } }])[0]
    expect(r?.verdict).toBe("not run")
    expect(r?.missing).toContain('dailywell has no datum "body_height"')
    expect(r?.limitSource).toContain("MISSING")
  })

  test("a proposal without a re-run refuses", () => {
    expect(() => decideDrill(HOLES, rows([ledShort(1.7)]), null)).toThrow(/re-run/)
  })

  test("the proposed template changes only the proposed line's diameter, keeping its position text", () => {
    const text = proposedTemplate(TEMPLATE, HOLES, proposals(rows([ledShort(1.7)])))
    expect(text).toBe("A\t8.0\t-21.438\t9.378\nA\t7.7\t18.5\t-26.5\n")
    const dc: FitMeasurement = { ...ledShort(3.9), subject: "DC jack in hole 1", hole: 1, proposeDia: { mm: 12, cite: "12mm panel cutout" } }
    const b = "B\t8.1\t0.0\t7.0\n"
    expect(proposedTemplate(b, parseTaydaTemplate(b), proposals(rows([dc])))).toBe("B\t12.0\t0.0\t7.0\n")
  })

  // G353: a pot seated by its pins puts its shaft off the template's hole; its bushing against the
  // hole's wall proposes the hole at the shaft, positions only, through the same re-run rules
  const potHit: FitMeasurement = {
    check: 1,
    subject: "POT1 x enclosure-body",
    measured_mm: 2.5,
    unit: "mm3",
    hole: 1,
    note: "",
    overlap: { a: "POT1", b: "enclosure-body", volume_mm3: 2.5 },
    proposeAt: { x: -21.438, y: 8.078, cite: "G353: the shaft where its pins on their pads put it" },
  }

  test("a position proposal changes only the line's x and y, keeping every other byte", () => {
    const text = proposedTemplate(TEMPLATE, HOLES, proposals(rows([potHit])))
    expect(text).toBe("A\t8.0\t-21.438\t8.078\nA\t6.0\t18.5\t-26.5\n")
    // a coordinate whose value does not move keeps its text: 0.0 stays 0.0
    const mid = "A\t8.0\t0.0\t9.378\n"
    expect(proposedTemplate(mid, parseTaydaTemplate(mid), proposals(rows([{ ...potHit, proposeAt: { x: 0, y: 8.078, cite: "G353" } }])))).toBe("A\t8.0\t0.0\t8.078\n")
  })

  test("a moved hole is changed only when the re-run no longer has the collision and fails nothing new; a blocking row is named with its margin", () => {
    const before = rows([potHit, passRow])
    const after = rows([passRow])
    const moved = decideDrill(HOLES, before, after)[0]
    expect(moved?.status).toBe("changed")
    expect(moved?.newAt).toEqual({ x: -21.438, y: 8.078 })
    expect(moved?.newDia).toBeUndefined()
    expect(moved?.decidedBy.join(" ")).toContain("the collision is gone")
    expect(decideDrill(HOLES, before, rows([potHit, passRow]))[0]?.status).toBe("undecided")
    const blocked = decideDrill(HOLES, before, rows([{ ...passRow, measured_mm: 1 }]))[0]
    expect(blocked?.status).toBe("undecided")
    expect(blocked?.settle.join(" ")).toContain("POT1 thread beyond the face (hole 1): FAIL, 1 mm against 2.2")
    const md = writeReport(before, meta({ drill: decideDrill(HOLES, before, after), rerun: after }))
    expect(md).toContain("**moved** (-21.438, 9.378 → -21.438, 8.078)")
  })

  const potAxis = (off: number): FitMeasurement => ({
    check: 2,
    subject: "POT1 axis to hole 1 centre",
    measured_mm: off,
    unit: "mm",
    hole: 1,
    note: "",
    limit: { kind: "at most", value_mm: 0.5, valueSource: "radial play", stack: ["tayda-drill-position-face"] },
  })

  test("a changed line names every row that still fails at the new position, with its value, and says changed is not a pass", () => {
    const moved = decideDrill(HOLES, rows([potHit, potAxis(1.38)]), rows([potAxis(0.07)]))[0]
    expect(moved?.status).toBe("changed")
    const text = moved?.decidedBy.join(" ") ?? ""
    expect(text).toContain("still FAILS at the new position: check 2 POT1 axis to hole 1 centre: FAIL, 0.07 mm against 0")
    expect(text).toContain('"changed" is not a pass')
  })

  test("a collision missing from the re-run is not cleared when the re-run could not measure its body", () => {
    const noSolid: FitMeasurement = { check: 1, subject: "POT1 (no solid)", measured_mm: null, unit: "mm3", note: "", notRun: "POT1's model has open shells and no solid" }
    expect(decideDrill(HOLES, rows([potHit]), rows([noSolid]))[0]?.status).toBe("undecided")
  })

  test("the geometry pass refuses a body it was not given, rather than dropping its rows", () => {
    const g = { bodies: ["pcb", "enclosure-body"], shellOnly: [], overlaps: [], distances: [], probes: [] }
    expect(() => requireBodies(["pcb", "enclosure-body", "POT1"], g)).toThrow(/POT1/)
    expect(() => requireBodies(["pcb"], g)).not.toThrow()
  })

  test("a proposal with neither a diameter nor a position is refused, not written as NaN", () => {
    const bad: Proposal = { line: 1, cite: "x", subject: "y", check: 3 }
    expect(() => proposedTemplate(TEMPLATE, HOLES, [bad])).toThrow(/neither a diameter nor a position/)
  })

  test("the report labels the detail tables as measured on the original template, and gives the re-run's spacing rows", () => {
    const spacing: FitMeasurement = { check: 2, subject: "template spacing: holes 1 (POT4) from holes 2 (POT1)", measured_mm: 0.161, unit: "mm", hole: 1, note: "the template puts their holes 36.191 apart, the board puts their axes 36.352 apart", limit: null }
    const md = writeReport(rows([passRow]), meta({ rerun: rows([passRow, spacing]) }))
    expect(md).toContain("measured on the original template")
    expect(md).toContain("template spacing: holes 1 (POT4) from holes 2 (POT1): 0.161 mm")
    expect(md).toContain("36.191 apart")
  })

  // owner, 2026-12-20: "why would moving the mounting holes for the pots have any effect on the pots' geometry on the board?"
  // a pot's pins against its own pads: the part and the board alone, which no hole changes
  const jackToPot: FitMeasurement = {
    check: 6,
    subject: "POT1 pins to pads",
    measured_mm: 1.3,
    unit: "mm",
    note: "",
    limit: { kind: "at most", value_mm: 0.75, valueSource: "pad drill radius", stack: [] },
    boardFinding: "POT1's pins against its own footprint's pads",
  }

  test("a board finding holds no line: a pot line whose only failing rows are board findings is kept, and the rows have their own section", () => {
    const before = rows([passRow, jackToPot])
    const placed = placeRows(before)
    expect(placed.byLine.get(1)?.map((r) => r.subject)).toEqual([passRow.subject])
    expect(placed.board.map((r) => r.subject)).toEqual([jackToPot.subject])
    expect(decideDrill(HOLES, before, null)[0]?.status).toBe("kept")
    // nor does it block a change, even where it newly fails in the re-run
    const moved = decideDrill(HOLES, rows([potHit, passRow]), rows([passRow, jackToPot]))[0]
    expect(moved?.status).toBe("changed")
    const md = writeReport(before, meta({ drill: decideDrill(HOLES, before, null) }))
    const section = md.slice(md.indexOf("### Board findings: no change to the drill template affects these"))
    expect(section).toContain("POT1 pins to pads: FAIL")
    expect(md.split("\n").find((l) => /^\d+ rows: /.test(l))).toContain("1 fail")
  })
})
