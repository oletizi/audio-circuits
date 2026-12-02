/**
 * Footprints for the board codec's path, which the Seed prototype carries but does not fit
 * (spec `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`, "The audio paths":
 * "Not fitted on the prototype; the footprints are there so the parts can be fitted later").
 *
 * Two exports, by Controller ruling B (docs/h7-seed-prototype/decisions.md, CR-SEED-CODEC-FOOTPRINTS):
 * - `CODEC_PATH_BLOCK_FOOTPRINTS`, one map per reused block (`codecBlock`, `codecSupBlock`,
 *   `saiIsoBlock`, circuits/h7-platform/pedal/), keyed by component id within the block, so each
 *   applies with `withFootprints` to its own block; `CODEC_PATH_FOOTPRINTS` is their union.
 * - `CODEC_PATH_PACKAGES`, named SMD package footprints for the parts Task 6 creates (the codec
 *   path's supply, ADC driver and difference amplifiers), whose ids do not exist yet.
 *
 * Every name was checked on disk under the installed KiCad footprint libraries, and
 * tests/circuits/h7-seed-prototype-parts.test.ts reads each file and asserts it is surface-mount.
 * An IC's footprint is its data sheet's package; a passive's is the size docs/h7-platform/ gives the
 * same role, where it gives one, and otherwise the ruling below says which documented size it follows.
 */

/** PCM3060PWR, U_CODEC: TI SLAS533B (March 2008) p. 7 "PW (TSSOP) package", p. 43 addendum TSSOP (PW) 28; https://www.ti.com/lit/ds/symlink/pcm3060.pdf */
const TSSOP28 = "Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm"
/** TPS7A2433DBVR (SBVS386E p. 22, SOT-23 (DBV) 5) and SN74LVC1G34DBVR (SCES519O p. 19, SOT-23 (DBV) 5). */
const SOT23_5 = "Package_TO_SOT_SMD:SOT-23-5"
/** TLV803EA29DBZR: TI SLVSES2J p. 28 addendum, SOT-23 (DBZ) 3; https://www.ti.com/lit/ds/symlink/tlv803e.pdf */
const SOT23_3 = "Package_TO_SOT_SMD:SOT-23-3"
/** AO3400A: Alpha & Omega AO3400A Rev 3.1 (July 2023) p. 1, SOT23; https://www.aosmd.com/res/datasheets/AO3400A.pdf */
const SOT23 = "Package_TO_SOT_SMD:SOT-23"
/** PMEG4005AEA,115: Nexperia PMEG4005AEA v.4 p. 1, "SOD323 (SC-76) very small SMD plastic package". */
const SOD323 = "Diode_SMD:D_SOD-323"
/** X1G0041710019 (SG-210STF): Epson SGxxxxCAN & SG-210STF Ver2.16 p. 2, SG-210STF 2.5 x 2.0 mm; https://download.epsondevice.com/td/pdf/brief/SG-210STF_en.pdf */
const SG210 = "Oscillator:Oscillator_SMD_SeikoEpson_SG210-4Pin_2.5x2.0mm"
/** SN74LVC3G34DCTR: TI SCES366L p. 1 "SM8 (8) 2.95 mm x 2.80 mm", p. 12 addendum SSOP (DCT) 8; https://www.ti.com/lit/ds/symlink/sn74lvc3g34.pdf */
const SSOP8_DCT = "Package_SO:SSOP-8_2.95x2.8mm_P0.65mm"
/** The codec domain's resistors are 0603 (analog.md:438-439, R_CRST and R_CBLD). */
const R0603 = "Resistor_SMD:R_0603_1608Metric"
/** The codec domain's 1 uF and 100 nF ceramics are 0603 (analog.md:440-441). */
const C0603 = "Capacitor_SMD:C_0603_1608Metric"
/** The 10 uF X7R ceramics docs/h7-platform/ names are 1206 (parts.md:57, :83). */
const C1206 = "Capacitor_SMD:C_1206_3216Metric"

/** Named SMD packages for Task 6's parts; each cites the data sheet or line that gives the package. */
export const CODEC_PATH_PACKAGES = {
  /** OPA1688IDR (parts.md:105): TI SBOS724A (June 2022) p. 3 Table 6-1, D (SOIC) 8; https://www.ti.com/lit/ds/symlink/opa1688.pdf */
  opampSoic8: "Package_SO:SOIC-8_3.9x4.9mm_P1.27mm",
  /**
   * TPS7A4901DGNR, the full design's 5V_A LDO (parts.md:86): TI SBVS121E (May 2015) p. 24 addendum HVSSOP (DGN) 8,
   * pp. 33-35 outline DGN0008D; https://www.ti.com/lit/ds/symlink/tps7a49.pdf. The variant without thermal vias,
   * because the vias are plated holes and would make the footprint read as part through-hole.
   */
  ldoDgn8: "Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm",
  /** EEE-FT1E220AR, the ADC driver's 22 uF coupling capacitor (parts.md:108): Panasonic FT series ABA0000C1240 (10-Feb-26) p. 4, size code B, 4.0 x 5.8 mm. */
  electrolyticFtB: "Capacitor_SMD:CP_Elec_4x5.8",
  resistor0603: R0603,
  /** 0.1 % 0805 resistors: analog.md:163 (R1, R2, "0.1 %, 0805"). */
  resistor0805: "Resistor_SMD:R_0805_2012Metric",
  capacitor0603: C0603,
  /** 100 nF and 10 nF 50 V X7R 0805 (parts.md:43, :82, :84). */
  capacitor0805: "Capacitor_SMD:C_0805_2012Metric",
  capacitor1206: C1206,
} as const

/** `codecBlock()` (circuits/h7-platform/pedal/codec.ts), keyed by component id. */
const CODEC: Readonly<Record<string, string>> = {
  u_codec: TSSOP28,
  c_vcc_hf: C0603, c_vdd_hf: C0603, c_vcom_hf: C0603,
  c_vcc_bulk: C1206, c_vdd_bulk: C1206, c_vcom_bulk: C1206,
  r_mode: R0603, r_fmt: R0603, r_demp: R0603,
  r_bck: R0603, r_lrck: R0603, r_dout: R0603,
}

/** `codecSupBlock()` (circuits/h7-platform/pedal/codec-sup.ts); packages from analog.md:432-441 (section 13.6). */
const CODEC_SUP: Readonly<Record<string, string>> = {
  u_cvdd: SOT23_5,
  c_cvddin: C0603, c_cvddout: C0603,
  d_cvcl: SOD323,
  r_cbld: R0603,
  u_xo: SG210,
  c_xo: C0603,
  u_crst: SOT23_3,
  c_crst: C0603,
  r_crst: R0603,
  q_pfr: SOT23,
}

/** `saiIsoBlock()` (circuits/h7-platform/pedal/sai-iso.ts). */
const SAI_ISO: Readonly<Record<string, string>> = {
  u_iso_m: SSOP8_DCT,
  u_iso_c: SOT23_5,
  r_bias_dout: R0603, r_bias_lrck: R0603, r_bias_bck: R0603, r_bias_din: R0603,
  r_iso_dout: R0603, r_iso_lrck: R0603, r_iso_bck: R0603,
  c_iso_m: C0603, c_iso_c: C0603,
}

export const CODEC_PATH_BLOCK_FOOTPRINTS = { codec: CODEC, codecSup: CODEC_SUP, saiIso: SAI_ISO } as const

function union(maps: ReadonlyArray<Readonly<Record<string, string>>>): Readonly<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const map of maps) {
    for (const [id, fp] of Object.entries(map)) {
      if (out[id] !== undefined) {
        throw new Error(
          `CODEC_PATH_FOOTPRINTS: component id "${id}" appears in two reused blocks' maps ` +
            "(circuits/h7-seed-prototype/codec-footprints.ts); a flat map keyed by id cannot hold both, so rename or split it",
        )
      }
      out[id] = fp
    }
  }
  return out
}

/** Every reused codec-path component's footprint, keyed by component id within its block. */
export const CODEC_PATH_FOOTPRINTS: Readonly<Record<string, string>> = union([CODEC, CODEC_SUP, SAI_ISO])
