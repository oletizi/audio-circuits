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
 * THE r_s BOUND IS THE DATASHEET'S WORST CASE, PER THE OWNER'S RULING (docs/known-gaps.md G381). TI SLOS190H
 * (TLC2272, rev. March 2016) p. 5 section 6.1 Absolute Maximum Ratings gives output current IO +/-50 mA; its
 * electrical tables have no short-circuit (IOS) row, p. 5 note 4 allows the output shorted to either supply (duration
 * unlimited at or below 25 C), and the typical curves on p. 17 have current axes topping out at 16 mA (Fig. 20) and
 * 15 mA (Fig. 21). With the jack shorted, the output current is limited only by the op-amp, so the bound is 50 mA:
 * 0.05^2 x 100 = 0.25 W, which the tool doubles to 0.5 W, over a 1/4 W part. G381 settles it: R35/R43 are bought as
 * resistors rated at least 0.6 W (boards/h7-seed-stack-audio-out/bom.json), not held to 1/4 W by the earlier 30 mA
 * judgement.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { PartBound } from "../../../tools/bom/rail-bound.ts"
import type {
  BoardRequirements, BoardRequirementsExport, Constraint, PositionRequirement,
} from "../../../tools/bom/requirements.ts"
import {
  BLOCKS, G381_RATED_BASIS, VA_MAX_V, VREF_MAX_V, busPositions, constrained, envelope, footprintOnly, role, sig,
  stackBomConditions, boundedStackRequirements, tlc2272a,
} from "./conditions.ts"

/** TI SLOS190H p. 5 section 6.1 Absolute Maximum Ratings, output current IO +/-50 mA: the worst case, per G381. */
const TLC2272_MAX_OUT_A = 0.05
/** R35/R43's own rating, the owner's 0.6 W (G381): 0.05^2 x 100 = 0.25 W, doubled 0.5 W, inside it. */
const R_S_RATED_W = 0.6

/** The level stage's input resistor, through which the trimmer's whole current flows (block values). */
const R_OLIN_OHMS = 20e3
/** OLVL_IN is c_so (10 uF) away from the Seed's output pin: it can sit a whole Seed output swing (at most the Seed's
 * 3.3 V supply, taken at VREF_MAX_V) outside the 0 V..VA_PROTO range the inverting input is held in. */
const R_OLIN_MAX_V = VA_MAX_V + VREF_MAX_V
const OLVL_A = R_OLIN_MAX_V / R_OLIN_OHMS

function seriesBound(side: string): PartBound {
  return {
    amps: TLC2272_MAX_OUT_A,
    basis:
      `between audio_out_OUT_OA_${side} (U_OCOM's follower output) and audio_out_OUT_S_${side}, which reaches the jack ` +
      `through C_DC 22 uF, so it carries the op-amp's output current; with the output jack shorted, its short-circuit ` +
      "current. TLC2272 (TI SLOS190H): p. 5 section 6.1 Absolute Maximum Ratings gives output current IO +/-50 mA; " +
      "there is no IOS row, p. 5 note 4 allows the output shorted to either supply, and the typical curves' axes " +
      `(p. 17) top out at 16 mA (Fig. 20) and 15 mA (Fig. 21). Taken at the ${TLC2272_MAX_OUT_A * 1e3} mA absolute ` +
      "maximum, the owner's ruling (docs/known-gaps.md G381): r_s takes 0.25 W, 0.5 W after doubling, so it is bought " +
      "as a resistor rated at least 0.6 W. In normal use it carries about 7.677 Vp-p / 2 " +
      "into 10 kOhm (analog.md:94), 0.38 mA",
    rated: { watts: R_S_RATED_W, basis: `${G381_RATED_BASIS}; R35/R43 at the 0.6 W the owner named` },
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

// ---- Parts-selection requirements (plan Task 9; spec sections 2, 2b) ------------------------------------------------

const B = `${BLOCKS}/audio-out.ts`
const NON_POLAR = (source: string): Constraint => ({
  kind: "dielectric", allowed: ["C0G", "film", "bipolar-electrolytic"], source,
})
const OUT_PATHS = "circuits/h7-seed-bench/output-paths.ts"

function channel(x: "l" | "r"): Readonly<Record<string, PositionRequirement>> {
  const ch = x === "l" ? "left" : "right"
  return {
    [`audio_out_c_so_${x}`]: constrained("audio-coupling", `${B}:98-99: C_SO 10 uF, coupling the Seed's ${ch} output pin to the level stage`, [
      NON_POLAR(`${B}:98-99 (CR-SEED-SEED-OUT-COUPLING): "bipolar, so our VMID_PROTO never reaches the Seed's output pin ` +
        "and no polarity rests on Rev7's unpublished pin bias\""),
    ]),
    [`audio_out_r_so_bleed_${x}`]: role("audio-coupling", `${B}:100: holds the Seed pin's side of C_SO at 0 V; bias only`),
    [`audio_out_r_olin_${x}`]: role("audio-precision", `${B}:101: the output level stage's input resistor, which sets its gain (${B}:11-12)`),
    [`audio_out_r_olf_${x}`]: role("audio-precision", `${B}:102: the output level stage's fixed feedback, which sets its gain (${B}:11-12)`),
    [`audio_out_rv_olvl_${x}`]: envelope("PT6KV-203A2020",
      `${B}:103-104: the ${ch} output level trimmer, a 20 kOhm rheostat in the gain feedback, Piher PT6 on the RM-065 ` +
        "pattern (circuits/h7-seed-bench/parts.ts:204)", true),
    [`audio_out_sel_out_${x}`]: footprintOnly(
      `${B}:105-106: the ${ch} output selector, a 1 x 3 header taking a 2.54 mm shunt; pins, rows and pitch are all it needs`),
    [`audio_out_r_cobias_${x}`]: role("audio-coupling", `${B}:107-108: holds the codec-side pin at VMID_PROTO; bias only`),
    [`audio_out_r_obias_${x}`]: role("audio-coupling", `${B}:109-110: holds the selector centre at VMID_PROTO with no shunt; bias only`),
    [`audio_out_c_oin_${x}`]: constrained("audio-coupling", `${B}:111-112: C_OIN 10 uF, coupling the selector centre to the follower`, [
      NON_POLAR(`${B}:111-112 (CR-SEED-AUDIO-OUT): "bipolar, since the sign across it reverses as the rails come up"`),
    ]),
    [`audio_out_r_ocbias_${x}`]: role("audio-coupling", `${B}:113: biases the follower at VBIAS_OUT; bias only`),
    [`audio_out_r_s_${x}`]: role("audio-coupling",
      `${B}:114: R_S 100 ohm after the feedback tap, the output impedance and RF filter (analog.md:211); its rating is ` +
        "the G381 bound above, not its tolerance"),
    [`audio_out_c_o_${x}`]: constrained("audio-precision",
      `${B}:115: C_O 220 pF to GND at the R_S / C_DC node, the output's RF filter in the audio path (7.2 MHz, analog.md:211)`, [
        { kind: "dielectric", allowed: ["C0G"], source: `${B}:115 and analog.md:211 (section 7.4): C_O 220 pF C0G` },
      ]),
    [`audio_out_c_dc_${x}`]: constrained("audio-coupling",
      `${B}:116-117: C_DC 22 uF aluminium, + toward the op-amp, the output DC block (analog.md:207)`, [
        {
          kind: "tolerance", maxPercent: 20,
          source: "analog.md:207 and :211 (the corner and Zout at C_DC -20 %) and analog.md:215 (section 7.5): the " +
            "output passband's worst corner takes C_DC +/-20 %",
        },
      ]),
    [`audio_out_r_b_${x}`]: role("audio-coupling", `${B}:118: R_B 100 kOhm holds the jack at 0 V DC (analog.md:207)`),
  }
}

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  boundedStackRequirements({
    ...channel("l"),
    ...channel("r"),
    audio_out_u_olvl: tlc2272a(`${B}:135-137: the two Seed output level stages`),
    audio_out_u_ocom: tlc2272a(`${B}:139-141: U_OCOM, the two common output followers`),
    audio_out_c_uolvl_hf: role("supply", `${B}:124: U_OLVL's V+ 100 nF (PWR-11)`),
    audio_out_c_uolvl_bulk: role("supply", `${B}:125: U_OLVL's V+ 10 uF (PWR-11)`),
    audio_out_c_uocom_hf: role("supply", `${B}:124: U_OCOM's V+ 100 nF (PWR-11)`),
    audio_out_c_uocom_bulk: role("supply", `${B}:125: U_OCOM's V+ 10 uF (PWR-11)`),
    audio_out_r_vbo_top: role("precision-reference",
      `${B}:143: VBIAS_OUT's divider, 24 / 57 of VA_PROTO, which balances the follower's two clipping limits; 1 % ` +
        `because the output headroom is computed with its spread (${OUT_PATHS}:131-146, biasedFollowerVpp; supplies.ts:88)`),
    audio_out_r_vbo_bot: role("precision-reference",
      `${B}:144: VBIAS_OUT's lower leg; 1 % as r_vbo_top (${OUT_PATHS}:131-146; the power-down step, :148-155)`),
    audio_out_c_vbo: role("supply", `${B}:145: VBIAS_OUT's filter, 10 uF into 13.9 kOhm (1.1 Hz)`),
    ...busPositions("audio_out"),
  }, [])
