/**
 * THE h7 SEED BENCH BOARD'S CUSTOM DESIGN RULES, drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_dru, generated
 * from the approved placement-rules.json (h7 Seed bench board plan, Task 9 fix round 1, review I-1 and I-6).
 *
 * 1. G315's hand-assembly spacing: KiCad's courtyard_clearance at separation.part_to_part.min_gap_mm, exactly the rule
 *    text tools/pcb/courtyard-rule.ts writes (reported as courtyards_overlap), so the 2 mm is held by DRC as well as by
 *    the placer's --clearance.
 * 2. G312's "no copper, part or silkscreen may sit under the washer" (docs/standards/pcbway-fab-rules.md), for the
 *    silkscreen, which the washer rule areas do not cover: silkscreen at least (envelope - hole) / 2 from each mounting
 *    hole's NPTH pad, (7.0 - 3.2) / 2 = 1.9 from anchors.mounting_holes, so none reaches inside the 3.5 washer radius.
 *    KiCad reports it as silk_over_copper naming this rule. The condition takes every NPTH pad, and the board's only
 *    NPTH pads are the four mounting holes (tests/circuits/h7-seed-bench-drc-rules.test.ts holds that, and shows the
 *    rule firing on a fixture and silent clear of the washer).
 *
 *     bun circuits/h7-seed-bench/layout/drc-rules.ts --write    writes the file; without --write, verifies it
 */
import fs from "node:fs"
import path from "node:path"
import { courtyardRuleText } from "../../../tools/pcb/courtyard-rule.ts"
import { mountingHoleRule } from "../../../tools/pcb/mounting-hardware.ts"

export const WASHER_SILK_RULE = "no silkscreen under a washer"

const mm = (v: number): string => `${Number(v.toFixed(4))}mm`

/** The whole .kicad_dru for the bench board, from the approved rules. */
export function benchDruText(rules: unknown, where: string): string {
  const hole = mountingHoleRule(rules, where)
  const clearance = (hole.envelopeDiameterMm - hole.holeDiameterMm) / 2
  return [
    courtyardRuleText(rules, where),
    `(rule "${WASHER_SILK_RULE}"`,
    `\t(constraint silk_clearance (min ${mm(clearance)}))`,
    "\t(condition \"B.Pad_Type == 'NPTH, mechanical'\")",
    "\t(severity error)",
    ")",
    "",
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
