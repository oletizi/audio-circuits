/**
 * The h7 Seed stack audio-out board's parts-list conditions (`boards/h7-seed-stack-audio-out/perfboard.json`
 * `"bomConditions"`): the shared rails (`./conditions.ts`) and a bound for each part the 12.6 V rail alone refuses.
 * Values and topology are read from circuits/h7-seed-bench/blocks/audio-out.ts (the parts as the stack carries them).
 *
 * Refused by the rail, per channel (L and R are the same circuit):
 * - audio_out_r_s 100 ohm, below 1270 ohms: the common output stage's series resistor, carrying the follower's output
 *   current, which a shorted output jack drives to the op-amp's short-circuit current;
 * - audio_out_rv_olvl, the 20 kOhm level trimmer, wired as a rheostat (wiper on its cw end), so it takes a current bound.
 *
 * Not refused: every other resistor is 20 kOhm or more and is rated over the whole rail.
 *
 * THE r_s BOUND IS WITH THE OWNER (task-6 review C1), AND ITS VALUE IS NOT THE WORST CASE THE DATASHEET OFFERS. TI
 * SLOS190H (TLC2272, rev. March 2016) p. 5 section 6.1 Absolute Maximum Ratings gives output current IO +/-50 mA; its
 * electrical tables have no short-circuit (IOS) row, p. 5 note 4 allows the output shorted to either supply (duration
 * unlimited at or below 25 C), and the typical curves on p. 17 have current axes topping out at 16 mA (Fig. 20) and
 * 15 mA (Fig. 21). With the jack shorted, the output current is limited only by the op-amp, so the worst case the
 * datasheet offers is 50 mA: 0.05^2 x 100 = 0.25 W, which the tool doubles to 0.5 W, over the 1/4 W claim. The bound
 * still reads 30 mA, the earlier judgement (twice the typical curves' larger axis), pending the owner's ruling: a part
 * rated for 0.5 W on R35/R43, or a sustained shorted output ruled outside the design with his words here. A 1/4 W
 * claim holds r_s up to sqrt(0.125 W / 100 ohm) = 35.4 mA.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { PartBound } from "../../../tools/bom/rail-bound.ts"
import { VA_MAX_V, VREF_MAX_V, sig, stackBomConditions } from "./conditions.ts"

/** The earlier judgement, twice the 15 mA top of SLOS190H Fig. 21's axis, held pending the owner's ruling (review C1);
 * the datasheet's absolute maximum is +/-50 mA. */
const TLC2272_SHORT_A = 0.03

/** The level stage's input resistor, through which the trimmer's whole current flows (block values). */
const R_OLIN_OHMS = 20e3
/** OLVL_IN is c_so (10 uF) away from the Seed's output pin: it can sit a whole Seed output swing (at most the Seed's
 * 3.3 V supply, taken at VREF_MAX_V) outside the 0 V..VA_PROTO range the inverting input is held in. */
const R_OLIN_MAX_V = VA_MAX_V + VREF_MAX_V
const OLVL_A = R_OLIN_MAX_V / R_OLIN_OHMS

function seriesBound(side: string): PartBound {
  return {
    amps: TLC2272_SHORT_A,
    basis:
      `between audio_out_OUT_OA_${side} (U_OCOM's follower output) and audio_out_OUT_S_${side}, which reaches the jack ` +
      `through C_DC 22 uF, so it carries the op-amp's output current; with the output jack shorted, its short-circuit ` +
      "current. TLC2272 (TI SLOS190H): p. 5 section 6.1 Absolute Maximum Ratings gives output current IO +/-50 mA; " +
      "there is no IOS row, p. 5 note 4 allows the output shorted to either supply, and the typical curves' axes " +
      "(p. 17) top out at 16 mA (Fig. 20) and 15 mA (Fig. 21). At the 50 mA maximum r_s takes 0.25 W, 0.5 W after " +
      `doubling, over the 1/4 W claim: WITH THE OWNER (task-6 review C1). Held at ${TLC2272_SHORT_A * 1e3} mA, the ` +
      "earlier judgement (twice the larger typical axis), until he rules. In normal use it carries about 7.677 Vp-p / 2 " +
      "into 10 kOhm (analog.md:94), 0.38 mA",
  }
}

function olvlBound(side: string): PartBound {
  return {
    amps: OLVL_A,
    basis:
      `the level trimmer, a rheostat between audio_out_OLVL_FB_${side} and audio_out_SEL_OUT_SEED_${side} (the stage's ` +
      `output), in series with r_olf 36 kOhm in the inverting stage's feedback; OLVL_FB meets only r_olf and the ` +
      `trimmer, and OLVL_INV only r_olin, r_olf and the TLC2272's input (pA bias), so the trimmer carries r_olin's ` +
      `current. r_olin 20 kOhm runs from audio_out_OLVL_IN_${side}, which C_SO 10 uF couples to the Seed's output ` +
      `pin, to OLVL_INV (held between 0 V and VA_PROTO): OLVL_IN can sit up to a whole Seed output swing (at most ` +
      `${sig(VREF_MAX_V)} V, the Seed's 3.3 V supply at RAIL_MAX_V) outside that range, e.g. at power-up with C_SO ` +
      `uncharged, so at most (${sig(VA_MAX_V)} + ${sig(VREF_MAX_V)}) V / 20 kOhm = ${sig(OLVL_A * 1e3)} mA`,
  }
}

export const bomConditions: BomConditionsExport = (): BomConditions =>
  stackBomConditions("audio-out", {
    audio_out_r_s_l: seriesBound("L"),
    audio_out_r_s_r: seriesBound("R"),
    audio_out_rv_olvl_l: olvlBound("L"),
    audio_out_rv_olvl_r: olvlBound("R"),
  })
