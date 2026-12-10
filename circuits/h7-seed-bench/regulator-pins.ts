/**
 * The regulators' supply pins, by MPN (CR-BENCH-TEST-POINTS; `supplyNets` in `./test-points.ts`).
 *
 * Each entry's pin numbers were read from that part's data sheet, fetched on 2026-12-07 and cited in `source` with its
 * document, revision and URL. The model numbers a regulator's pins as the data sheet does, so the table is keyed by the
 * pin number the model uses. Only the supply input(s) and the output are listed; EN, FB, NR/SS and the rest are not supply
 * nets. A regulator whose MPN is not here is not found by `supplyNets`, and a regulator in the model whose data sheet could
 * not be fetched must be refused by name rather than given guessed pins.
 *
 * Why the TPS7A4901's pin 5 (EN) is not an input here: EN is a control pin. The model ties it to the input net, so the net
 * is found through pin 8 (IN) regardless.
 */
export interface RegulatorPins {
  /** Supply input pin numbers, as the data sheet's pin table gives them. */
  readonly inputs: readonly string[]
  /** The regulated output pin number. */
  readonly output: string
  /** Document, revision, page and URL the pins were read from. */
  readonly source: string
}

export const REGULATOR_PINS: Readonly<Record<string, RegulatorPins>> = {
  "R-78E3.3-0.5": {
    inputs: ["1"],
    output: "3",
    source: "RECOM R-78E-0.5, REV.: 9/2025, page I-3 Pin Connections (1 +Vin, 2 GND, 3 +Vout), https://recom-power.com/pdf/Innoline/R-78E-0.5.pdf",
  },
  "LM2940CT-12/NOPB": {
    inputs: ["1"],
    output: "3",
    source: "TI SNVS769J (March 2000, revised December 2014), page 3 Pin Functions, NDE column (IN 1, GND 2, OUT 3, GND 4), https://www.ti.com/lit/ds/symlink/lm2940-n.pdf",
  },
  "TPS7A4901DGNR": {
    inputs: ["8"],
    output: "1",
    source: "TI SBVS121E (August 2010, revised May 2015), page 4 Pin Functions, 8-pin HVSSOP (IN 8, OUT 1, EN 5, FB 2, NR/SS 6, GND 4), https://www.ti.com/lit/ds/symlink/tps7a49.pdf",
  },
  "TPS7A2433DBVR": {
    inputs: ["1"],
    output: "5",
    source: "TI SBVS386E (August 2019, revised September 2022), page 3 Table 5-1 Pin Functions, DBV fixed column (IN 1, GND 2, EN 3, NC 4, OUT 5), https://www.ti.com/lit/ds/symlink/tps7a24.pdf",
  },
}
