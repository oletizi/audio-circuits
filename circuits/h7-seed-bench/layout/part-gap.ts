/**
 * THE BENCH BOARD'S APPROVED PART GAP, read from placement-rules.json separation.part_to_part.min_gap_mm.
 *
 * 0 under the owner's G341 (courtyards may touch, never overlap; docs/h7-seed-bench/decisions.md
 * CR-BENCH-PART-SPACING-COURTYARD), which replaced G315's 2 mm on this board. The zone-fit bounds (./zone-fit.ts),
 * the generated .kicad_dru (./drc-rules.ts) and the size search's lower bound (./board-geometry.ts) all take it from
 * here, so the figure has one reader. Zero is accepted, unlike tools/pcb/courtyard-rule.ts's minPartGapMm, because
 * touching is this board's rule.
 */

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

/** Refuses a missing or negative figure: a defaulted gap would be a spacing nobody ruled. */
export function partGapMm(rules: unknown, where: string): number {
  const separation = isRecord(rules) ? rules["separation"] : undefined
  const partToPart = isRecord(separation) ? separation["part_to_part"] : undefined
  const value = isRecord(partToPart) ? partToPart["min_gap_mm"] : undefined
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${where}: no non-negative separation.part_to_part.min_gap_mm. The bench's zone-fit bounds and its .kicad_dru courtyard rule read it from the approved rules rather than default it, because a defaulted gap is a spacing nobody ruled.`)
  }
  return value
}
