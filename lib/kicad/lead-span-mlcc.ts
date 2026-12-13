/**
 * The radial-leaded MLCC family's geometry, and why `C_Disc_D5.0mm_W2.5mm_P2.50mm`
 * carries it although its name says disc.
 *
 * **ITS OWN FILE FOR THE REASON `./lead-span-sources.ts` IS: `./lead-span.ts` is
 * at this repository's 500-line ceiling.** The seam is the same one that file
 * states - nothing here is a citation, and nothing in `./lead-span.ts` is a
 * dimension this long an argument is needed for. **A THIRD SPLIT ALONG THIS SEAM
 * SHOULD NOT HAPPEN:** the next formable family that needs more than a line of
 * reasoning is the point at which the geometries move into one file together
 * rather than one file each.
 *
 * ---
 *
 * **THIS FOOTPRINT WAS IN `UNSOURCED` UNTIL 2026-12-12, AND THE REMEDY ITS OWN
 * REFUSAL NAMED IS NOT AVAILABLE.** That entry said: *"name the part actually
 * fitted to the 0.01uF and 0.1uF positions - which are very likely multilayer
 * (monolithic) ceramics rather than discs, in which case the footprint is the
 * thing to change"*. The first half was right and is now answered. The second
 * half cannot be done and should not be:
 *
 * - **No ceramic disc exists at this pitch for these values**, which
 *   `parts/ceramic-100nf-50v-x7r-radial-2.5mm.json` records from a supplier
 *   search rather than from reasoning: at 0.1uF and 2.5mm lead spacing Mouser
 *   returns only radial-dipped MLCCs, and Walsin's disc family reaches 0.1uF
 *   only at 5mm lead spacing. A radial-dipped MLCC is what this pitch is sold
 *   at, so there is no part a disc-shaped footprint would be more honest about.
 * - **The part fits the footprint on the dimension anything here checks.** The
 *   body is 4.0mm across the lead axis against the footprint's 5.0mm D, and its
 *   0.50mm leads pass through 0.8mm drills at 2.50mm pitch. Its 2.6mm maximum
 *   thickness is 0.1mm over the footprint's nominal W, and inside the 2.74mm
 *   body outline the `.kicad_mod` actually draws; `tools/bom/footprints.ts`
 *   captures `W` and discards it, because nothing compares a thickness.
 * - **And the footprint is the one on a board already fabricated.** Changing the
 *   model's assignment would put it at odds with the operator's own
 *   `circuits/pt2399-core/pt2399-core.kicad_pcb`, which
 *   `tools/pcb/board-model-check.ts` reports as a `footprintMismatch` per part.
 *   The footprint name is the one thing here that is not an agent's to move.
 *
 * **ONE ENTRY COVERS TEN POSITIONS THOUGH ONLY ONE VALUE LINE HAS A CHOSEN
 * PART, and that is a property of the datasheet rather than a convenience.**
 * `boards/pt2399-core/bom.json` chooses `K104K15X7RF53L2` for the five .1uF
 * positions; `boards/pt2399-core/BOM.md` has 560pF (C6, C11), 5600pF (C8, C12)
 * and .01uF (C9) as "not chosen". It does not matter for the span, because every
 * figure the arithmetic reads is stated once for the whole K series and not per
 * size code - the 0.5mm lead wire, the 30mm bulk lead length, the 2.5mm L2
 * spacing - while the Wb/H/T table that does vary by size is read by nothing: a
 * radial part stands above the board, so `deriveSpanHoles` never touches a body
 * dimension on this record. A smaller size code is a smaller block on the same
 * leads.
 *
 * **WHAT IS THEREFORE STILL UNVERIFIED, stated rather than left to be found.** If
 * a part from another manufacturer is chosen for 560pF, 5600pF or .01uF, its lead
 * length is a different number and this record does not cover it. That is
 * `MBB0207`'s posture in `./lead-span.ts` for the nine Yageo resistors, and
 * `tests/kicad/lead-span-parts.test.ts` is where it gets noticed:
 * `PACKAGE_FOOTPRINTS` maps this package to this footprint, so a part file
 * naming a manufacturer this geometry has not heard of fails by name.
 */
import type { FormableGeometry } from "./lead-span-model.ts"
import { VISHAY_K_SERIES } from "./lead-span-sources.ts"

/**
 * **BOTH TOLERANCED DIMENSIONS ARE RECORDED AT THE END THAT SHORTENS THE REACH**,
 * which is the convention `FormableGeometry.leadLengthMm` states ("a datasheet
 * minimum, or nominal less tolerance") extended to the wire:
 *
 * - `leadLengthMm` 25.0 is 30 - 5, the bottom of the bulk tolerance. A span both
 *   leads have to reach is bounded by the shorter lead.
 * - `leadDiameterMm` 0.55 is 0.50 + 0.05, the TOP of the wire tolerance, and it
 *   is the worst case rather than the best: a thicker lead turns through a larger
 *   bend radius, so each of the four bends in a splayed radial part eats more
 *   lead than the outward reach the larger radius gives back.
 *
 * The body figures are size code 15's, the one the chosen part has. Neither is
 * read on this record - see the file comment - and they are recorded because the
 * interface requires them and because a size-15 block is what is in the drawer.
 * This is the gap `./lead-span-sources.ts` already names in its own header: no
 * check requires a `location` to cover the dimensions its entry carries.
 */
export const K_SERIES_L2: FormableGeometry = {
  kind: "formable",
  mpn: "Vishay BCcomponents K series, size code 15, lead style L2, bulk (K104K15X7RF53L2)",
  mounting: "radial-vertical",
  bodyLengthMm: 4.0,
  bodyDiameterMm: 2.6,
  nominalPitchMm: 2.5,
  leadLengthMm: 25.0,
  leadLengthBasis:
    "BULK (ordering digit 13 = 3), at the bottom of the stated tolerance: \"Bulk packed types " +
    "have a standard lead length L = 30 mm +- 5 mm\", so 25.0mm. A TAPED or AMMO part (digits " +
    "T and U) has its leads cut by the tape and is NOT covered by this: the taping section " +
    "states tape geometry, not a free lead length.",
  leadDiameterMm: 0.55,
  manufacturerMinPitchMm: null,
  source: VISHAY_K_SERIES,
}

/** Why the ceiling is the tool's and not the lead's, with the arithmetic to check. */
export const MLCC_MAX =
  "MOUNTING: STANDING, as the minimum - a radial part has only the one. 25.0mm of worst-case " +
  "lead less 4.99mm of dog-leg overhead leaves 20.0mm of outward run per lead, which with the " +
  "two bend offsets gives 45.8mm of pitch: 18 steps, 19 holes, so VeroRoute's 16-hole ceiling " +
  "is what binds and 16 is what is recorded.\n" +
  "TOOL-LIMITED RATHER THAN LEAD-LIMITED, AND STABLE ACROSS THE WHOLE TOLERANCE. The thickest " +
  "wire at the shortest lead reaches 45.8mm and the thinnest at the longest 66.2mm, and 16 " +
  "holes is 38.1mm, so every corner of the +-5mm length and +-0.05mm wire tolerances is past " +
  "the clamp. tests/kicad/lead-span-mlcc.test.ts walks those corners rather than asserting it. " +
  "That is what makes this record safe for positions whose size code nobody has chosen: there " +
  "is no nearby figure for a different K-series size to land on."
