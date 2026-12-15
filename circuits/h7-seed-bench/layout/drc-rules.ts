/**
 * THE h7 SEED BENCH BOARD'S CUSTOM DESIGN RULES, drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_dru, generated
 * from the approved placement-rules.json (h7 Seed bench board plan, Task 9 fix round 1, review I-1 and I-6).
 *
 * 1. The part spacing, owner decision G341 (docs/h7-seed-bench/decisions.md CR-BENCH-PART-SPACING-COURTYARD): KiCad's
 *    courtyard_clearance at separation.part_to_part.min_gap_mm, 0 on this board, so courtyards may touch and never
 *    overlap (reported as courtyards_overlap at error). Until G341 this was G315's 2 mm, written with
 *    tools/pcb/courtyard-rule.ts's text; that writer refuses a zero gap because for pt2399-core a zero there would be a
 *    spacing nobody ruled, so the bench writes its own rule, under its own name, from the same field. KiCad's built-in
 *    courtyards_overlap check asks the same at min 0; the rule is written anyway so the approved figure is stated in the
 *    file the run binds. MEASURED (integration/circuits/h7-seed-bench-drc-rules.test.ts): KiCad 10 fails a gap it measures as
 *    0.0000, touching included, and passes 0.05, so DRC holds a positive gap; raised to 1 mm in a scratch copy the rule
 *    is quoted by name in every finding, which shows it is the rule KiCad applies.
 * 2. G312's "no copper, part or silkscreen may sit under the washer" (docs/standards/pcbway-fab-rules.md), for the
 *    silkscreen, which the washer rule areas do not cover: silkscreen at least (envelope - hole) / 2 from each mounting
 *    hole's NPTH pad, (7.0 - 3.2) / 2 = 1.9 from anchors.mounting_holes, so none reaches inside the 3.5 washer radius.
 *    KiCad reports it as silk_over_copper naming this rule. The condition takes every NPTH pad, and the board's only
 *    NPTH pads are the four mounting holes (integration/circuits/h7-seed-bench-drc-rules.test.ts holds that, and shows the
 *    rule firing on a fixture and silent clear of the washer).
 *
 * 3. G339, the owner's "You should use standard footprints": copper inside ONE standard footprint is judged by that
 *    footprint's own geometry, not by the board's 0.25 mm clearance, 0.2 mm ring and 0.5 mm hole-to-hole. Pads of one
 *    part may sit 0.15 mm apart (J19 USB4085; U15 DGN0008D too, until G343 took the codec path off the board); the
 *    rule is generic and the rule file's bytes do not change with it. The component-hole rings of J19 and the TO-92_Inline
 *    transistors Q1, Q3, Q4, Q5 may be 0.15 mm; J19's own holes may be 0.45 mm apart. The rule text and its checks
 *    (A.Parent == B.Parent means "both pads belong to one part", shown both ways) are in
 *    docs/h7-seed-bench/footprint-question/FACTS.md, "The rule option (ii)". The 0.15 mm rings depart from
 *    docs/standards/pcbway-fab-rules.md's 0.254 mm component-ring line, recorded there.
 *
 *     bun circuits/h7-seed-bench/layout/drc-rules.ts --write    writes the file; without --write, verifies it
 */
import fs from "node:fs"
import path from "node:path"
import { mountingHoleRule } from "../../../tools/pcb/mounting-hardware.ts"
import { partGapMm } from "./part-gap.ts"

export const WASHER_SILK_RULE = "no silkscreen under a washer"

/** G341's rule name, which KiCad quotes back in every courtyards_overlap it reports. */
export const COURTYARD_RULE = "courtyards touch, never overlap (G341)"

/** G339: the parts whose standard footprints carry 0.15 mm component-hole rings (FACTS.md, "The rule option (ii)"). */
export const THIN_RING_PARTS = ["J19", "Q1", "Q3", "Q4", "Q5"] as const

/** G339: the part whose standard footprint puts its holes 0.45 mm apart. */
export const CLOSE_HOLE_PART = "J19"

const mm = (v: number): string => `${Number(v.toFixed(4))}mm`

/** G339's three rules, blank-line separated: copper inside one standard footprint judged by its own geometry. */
function standardFootprintRules(): readonly string[] {
  const rings = THIN_RING_PARTS.map((ref) => `A.memberOfFootprint('${ref}')`).join(" || ")
  return [
    '(rule "pads inside one standard footprint are judged by its own geometry (G339)"',
    "\t(constraint clearance (min 0.15mm))",
    "\t(condition \"A.Type == 'Pad' && B.Type == 'Pad' && A.Parent == B.Parent\")",
    ")",
    "",
    '(rule "component-hole rings of the USB-C receptacle and the TO-92 transistors (G339)"',
    "\t(constraint annular_width (min 0.15mm))",
    `\t(condition "A.Type == 'Pad' && (${rings})")`,
    ")",
    "",
    '(rule "holes inside the USB-C receptacle (G339)"',
    "\t(constraint hole_to_hole (min 0.45mm))",
    `\t(condition "A.Parent == B.Parent && A.memberOfFootprint('${CLOSE_HOLE_PART}')")`,
    ")",
    "",
  ]
}

/** The version line and G341's courtyard rule, at the approved separation.part_to_part.min_gap_mm. */
export function benchCourtyardRuleText(rules: unknown, where: string): string {
  return [
    "(version 1)",
    "",
    `(rule "${COURTYARD_RULE}"`,
    "\t(constraint courtyard_clearance",
    `\t\t(min ${mm(partGapMm(rules, where))}))`,
    "\t(severity error)",
    ")",
    "",
  ].join("\n")
}

/** The whole .kicad_dru for the bench board, from the approved rules. */
export function benchDruText(rules: unknown, where: string): string {
  const hole = mountingHoleRule(rules, where)
  const clearance = (hole.envelopeDiameterMm - hole.holeDiameterMm) / 2
  return [
    benchCourtyardRuleText(rules, where),
    `(rule "${WASHER_SILK_RULE}"`,
    `\t(constraint silk_clearance (min ${mm(clearance)}))`,
    "\t(condition \"B.Pad_Type == 'NPTH, mechanical'\")",
    "\t(severity error)",
    ")",
    "",
    ...standardFootprintRules(),
  ].join("\n")
}

const DIR = path.resolve(import.meta.dir, "../../../drafted/h7-seed-bench/h7-seed-bench")
const RULES = path.join(DIR, "placement-rules.json")
const DRU = path.join(DIR, "h7-seed-bench.kicad_dru")

if (import.meta.main) {
  const text = benchDruText(JSON.parse(fs.readFileSync(RULES, "utf8")), RULES)
  const mode = process.argv[2]
  if (mode === "--write") {
    fs.writeFileSync(DRU, text)
    console.log(`wrote ${DRU}`)
  } else if (mode === undefined) {
    if (!fs.existsSync(DRU) || fs.readFileSync(DRU, "utf8") !== text) throw new Error(`${DRU} is not what ${RULES} generates; rewrite it with --write`)
    console.log(`${DRU} matches ${RULES}`)
  } else {
    throw new Error(`unrecognised argument ${JSON.stringify(mode)}; only --write is accepted`)
  }
}
