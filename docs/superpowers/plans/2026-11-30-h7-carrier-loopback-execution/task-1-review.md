Task 1 review: the carrier loopback rulings (04705fd2..a5ff37d9)

Reviewer: task reviewer (read-only). Inputs: task-1-brief.md, task-1-report.md (including Fix 1), global-constraints.md, review-04705fd2..a5ff37d9.diff.

## Spec Compliance

✅ Spec compliant. It reflects both controller rulings from the ledger: CR-CARRIER-CODEC-SUPPLY's input is VIN_IN ahead of F1, with the cost recorded, and designators are numbered from the highest in use upward.

What was checked against the brief, item by item:

- Files. All three listed files are created or modified, plus the test: `circuits/h7-platform/carrier-rulings.ts` (new, 184 lines), `tests/circuits/h7-carrier-rulings.test.ts` (new, 261 lines), `docs/h7-platform/decisions.md` (+94, additions only), `docs/h7-platform/open-items.md` (one line changed in place).
- Interfaces.
  - `LOOPBACK_ATTENUATOR` carries the topology, the per-channel values and the ADC peak at DAC full scale (carrier-rulings.ts:50-99).
  - `CARRIER_CODEC_SUPPLY` carries `inputNet` and `outputNet` (:119-158).
  - `CARRIER_PF_TRIP_NET` (:161-166), `UNUSED_DAC_LEG` (:102-111) and `CARRIER_BLOCKS` (:169-173) are present.
  - Two extras, `LOOPBACK_FORM` and `CARRIER_DESIGNATORS`, are one-to-one with rulings the brief asks for. They are not scope creep.
- The seven rulings are present as headings at decisions.md:2360, 2371, 2394, 2405, 2422, 2432 and 2442. All seven sit before "## What this document does not carry" (decisions.md:2454).
  - Each carries "Label: Controller ruling (the owner may override)" and a "Costs if wrong" line. The test enforces both (test.ts:62-71).
- Nothing existing moved.
  - `git diff 04705fd2 a5ff37d9 -- decisions.md open-items.md` removes exactly one line: the open-items CARRIER-LOOPBACK-FORM row, replaced on the same line (50).
  - In decisions.md, the hunk (`@@ -2350,20 +2350,114`) adds lines only, after the last existing entry. Fix 1's amendments stay inside the appended CODEC-SUPPLY entry.
- Owner decisions D2, O-2/D20, D21 and D22 are cited as standing, not revisited:
  - LOOPBACK-FORM at decisions.md:2365;
  - D2 keeps the pedal's MODE at :2380;
  - D22's order at :2414;
  - D21 at :2427.
- "Chosen and drawn is not electrically shown." The open-items row's status is "form chosen (CR-CARRIER-LOOPBACK-FORM); the gain conditional until bring-up", and its criterion column is unchanged, so the row is not closed.
  - The ATTENUATOR entry says the row "closes on a bring-up reading of the loopback level, not on this ruling" (decisions.md:2388).
  - The constant carries `status: "conditional until bring-up measures it"` (carrier-rulings.ts:85).
- CODEC-SUPPLY after Fix 1: the input is VIN_IN ahead of F1 (decisions.md:2413), and the amendment is labelled and dated in place.
  - The cost is recorded at :2418: "a fault in the codec branch ... is limited only by the bench supply's current limit, not by F1".
  - F1 is restated for the module alone, 674 and 729 mA against 750 mA (:2417).
  - The test reads cut one's `f_vin` pins as VIN_IN then VIN_MOD (test.ts:200-207). I confirmed this against `carrier-board.ts:138`.
  - The minimum bench VIN from SBVS121E dropout is recorded as a bring-up note (decisions.md:2415).
- Designators: 35 included designators, with no collision with cut one and no duplicates (test.ts:244-248). nextFree is derived, not typed: the test recomputes it from both maps (test.ts:250-260).
- Commit messages (both): no Co-Authored-By, no Claude-Session, no AI footer.

⚠️ Cannot verify from the diff alone:

- SBVS121E (TPS7A49) was not fetched by this reviewer, because the brief limited the fetch to SLAS533B.
  - The 600 mV/150 mA dropout and the 36 V IN absolute maximum are corroborated by the repository's own power.md:474.
  - The ILIM 220 mA minimum, the accuracy condition (VOUT(nom) + 1 V) and IGND 800 µA at 100 mA rest on the implementer's report only.
- Full-suite, typecheck and port-verifier results are taken from the report (not re-run, per instructions).

## Data-sheet verification (SLAS533B, fetched by this reviewer)

- Fetch: https://www.ti.com/lit/ds/symlink/pcm3060.pdf, one attempt, 709,659 bytes (the same size the implementer reports). Saved to `/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/review1-dl/pcm3060/`.
- Read with `pdftotext -layout` per page. No Python was run on it.
- The header on every page read is "SLAS533B – MARCH 2007 – REVISED MARCH 2008".

Every cited figure matches its page:

| Cited | Found |
| --- | --- |
| p. 2 Abs Max: VINL, VINR, VCOM, VOUTx −0.3 to VCC + 0.3 V; input current ±10 mA | yes |
| p. 2 Rec. Op.: output load AC 5 kΩ, DC 10 kΩ minimum | yes; also "Analog input level 3 Vpp" max, not cited (see Minor 5) |
| p. 3 ADC: full scale 0.6 VCC Vp-p; centre 0.5 VCC; input impedance 10 kΩ typ only; gain error ±2 typ / ±8 max % FSR | yes |
| p. 4 DAC: output single-ended 0.8 VCC, differential 1.6 VCC; centre SE 0.5 VCC, diff 0.48 VCC; load AC 5 / DC 10 kΩ; gain error ±6 max; ADC HPF 0.019 fS/1000 | yes |
| p. 8 Table: VOUTx− "must be open in single-ended mode"; MODE 220 kΩ to DGND = H/W mode, differential VOUTX | yes |
| p. 23: "0.6-VCC Vpp input with 10-kΩ input resistance, typically"; "each capable of driving 0.8-VCC Vpp (1.6-Vpp in differential) ... with a 10-kΩ dc-coupled load" | yes |
| p. 24 Mode Control: pulldown to DGND = 3-wire parallel control, differential VOUTX | yes |
| p. 40 Figure 34(a) VCOM-biased buffer, R3 1 kΩ into VINX; (c) R1 10 kΩ on VOUTX+ | yes |
| p. 41 VINL/VINR: series resistor, "9.1 kΩ gives 2 Vrms full-scale with about 10% gain error"; VOUTx− open in single-ended mode | yes; p. 41 also recommends a 4.7 µF AC coupling capacitor at VINx (see Minor 1) |

## The attenuator arithmetic, recomputed independently

Every figure below matches the ruling and the constant. The test recomputes each one from the constants' data-sheet fields, so a changed figure fails it.

| Figure | Recomputed | Matches |
| --- | --- | --- |
| DAC leg full scale | 1.6 × 5.024 / 2 = 4.0192 Vp-p | yes |
| ADC full scale (analog.md:73 reads "3.014 Vp-p") | 0.6 × 5.024 = 3.0144 Vp-p | yes |
| Divider limit | 0.75 | yes |
| Nominal | 10.2 ∥ 10 = 5.0495 k; G = 0.33113; 1.3309 Vp-p; 0.4415 FS; −7.10 dBFS | yes |
| Bound | (10.302 + 1.0) / (10.098 + 10.302 + 1.0) = 0.52813; 2.1227 Vp-p; 0.7042 FS; × 1.06 × 1.08 = 0.8061 FS | yes |
| Sensitivity ("a third") | (Ra / (Ra + P)) × (Rb / (Rb + Rin)) = 0.669 × 0.505 = 0.338 | yes |
| DAC minimum load | 10.2 k × 0.99 = 10.098 k ≥ 10 k, input-resistance independent | yes |
| DC level | 2.41152 + 0.10048 × 10.2 / 21.4 = 2.45941 V; −52.6 mV; 1.74 % of range | yes |
| Swing plus offset | 1.114 V < 1.507 V | yes |
| VINx absolute maximum | Thevenin 10.098 ∥ 11.097 = 5.287 k; 5.324 / 5.287 = 1.007 mA < 10 mA | yes |
| Power-down | τ = 10 ms; 2.512 / 10.098 k = 0.25 mA | yes |
| Supply sum | 36 + 17.15 + 0.12 + 2.512 + 0.40 + 0.8 = 56.98 mA | yes |
| F1, module alone | 674 and 729 < 750 | yes |
| F1, through-fuse case kept for the record | 729 + 56.98 = 785.98 | yes |

- The control sweep (test.ts:151-168) is a real complex-impedance calculation. It shows the bound's magnitude peaks at DC, which justifies using the DC figure as the band bound.
- I ran `bun test tests/circuits/h7-carrier-rulings.test.ts`: 26 pass, 0 fail, 190 expect() calls.

## Strengths

- Every data-sheet figure is a structured field with a `cite` string naming the document, revision, page, table and URL. A regex enforces that form (test.ts:79-81), and I confirmed every cited page against the PDF.
- The bound is chosen to need no figure SLAS533B does not give: the input resistance is taken as open, and any finite input resistance only lowers the gain. That avoids leaning on the typical-only 10 kΩ, and the nominal case is labelled as the typical-dependent one.
- The ruling noticed and handled a non-obvious fact: in differential mode the DAC leg centres at 0.48 VCC, not 0.5 VCC. It quantified the offset and showed the HPF removes it.
- Fix 1 is surgical. It amends only the appended entry, labels and dates the amendment, keeps the through-F1 figure for the record, and the test reads the real fuse's pins rather than asserting a string.
- The tests can fail. Arithmetic, citations, heading uniqueness (`entry()` throws on zero or repeated headings) and the designator derivation are all recomputed rather than restated.
- The module comment explains why it imports no board model (an import cycle).
- No casts, no `any`, no `@ts-ignore`. Imports are relative and end in `.ts`. Both files are under 300 lines.

## Issues

### Critical (Must Fix)

None.

### Important (Should Fix)

None.

### Minor (Nice to Have)

1. **decisions.md:2379 and :2388: the departure from AIO-11 and analog.md:144 is not named as a departure.**
   - Where AIO-11 points (schematic-checklist.md:161): "no series resistor at VINx".
   - Its reason (analog.md:144): a series resistor forms "an unspecified divider with the codec's '10 kΩ typical' input resistance".
   - SLAS533B p. 41 also recommends an AC coupling capacitor at VINx.
   - The ruling puts a 10.2 kΩ series resistor at VINx and DC-couples it. This is what the brief asked for, and the bound and the conditional gain answer the "unspecified divider" concern.
   - The problem is how the entry is worded. "No series resistor or clamp beyond these (AIO-11, line 161, applied to the parts the loopback adds)" reads as compliance with AIO-11, when the entry is a deliberate, bounded departure from it.
   - Why it matters: this project asks for a disagreement to be recorded so its cost is visible.
   - Fix: one sentence saying the loopback departs from AIO-11's no-series-resistor rule, and why the bound makes that acceptable. Optionally note that it departs from p. 41's AC coupling in favour of Figure 34(a) and analog.md:144.
2. **test.ts:213: stale wording after Fix 1.** The test is named "the minimum VIN_MOD for regulation", but the input is now VIN_IN. The report's Fix 1 text and decisions.md:2415 say VIN_IN; the test name does not.
3. **test.ts:177: the headroom check is not the worst case.** "Swing plus offset" uses `boundGain` without the DAC and ADC gain errors. With them it is 1.215 + 0.053 = 1.27 V, still under 1.507 V, so the conclusion stands, but the asserted check is not the worst case.
4. **test.ts:143 and decisions.md:2384: the bias Thevenin is taken at nominal.** The bound takes the bias Thevenin as a nominal 1.0 kΩ rather than at +0.1 %. The effect is about 2e-5 on the gain, which is immaterial, but the entry calls it "its largest magnitude".
5. **SLAS533B p. 2 "Analog input level 3 Vpp" is not cited or checked.** This recommended maximum applies at the pin. The bound gives 2.123 × 1.06 = 2.25 Vp-p at VINx, so it is met; it is worth a line beside the absolute-maximum argument.
6. **decisions.md:2413-2415: LDO dissipation from VIN_IN up to 18 V is not stated for the carrier.** It is covered a fortiori by power.md:477's analysis at 60.75 mA, against 56.98 mA here, but the entry does not say so.
7. **test.ts:216: the contract's `minV` is hard-coded as `7.93`** instead of being read from power.md:236 or the contract.

## Assessment

**Task quality:** Approved

**Reasoning:** The rulings are correctly placed, labelled and costed, and every SLAS533B figure checks out against the fetched data sheet. All the arithmetic recomputes, both by hand and in a test that would fail on a changed value, and Fix 1 cleanly reflects the controller's VIN_IN ruling with its cost recorded. The remaining items are wording and test-tightening, not correctness.
