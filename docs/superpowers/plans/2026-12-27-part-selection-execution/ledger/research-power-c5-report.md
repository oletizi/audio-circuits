Research report: h7-seed-stack-power, line C5 (power_c_va_out)

Result: NO candidate written. No datasheet I could read states a TYPICAL or MINIMUM ESR for a 100 uF radial part that fits the footprint, so none can show the 0.1 ohm lower bound. This goes to the owner. No parts/ file changed; no commit made.

Requirement (from the board's real derivation, scripts in the session scratchpad research-power-c5/lines.ts)
- key: capacitor 100uF CP_Radial_D8.0mm_P3.50mm [supply esr>=0.1,<=1]; quantity 1; designator C5; componentIds power_c_va_out.
- role supply; esr constraint 0.1 to 1 ohm (LM2940 SNVS769J p.15 section 8.1); minVolts 16; physical radial-electrolytic maxDiameterMm 8, leadSpacingMm 3.5; bodyHeightMaxMm 13.6.
- Coupling with u_va (LM2940-12): needs cout-esr min/max; the capacitor needs esrMaxOhms and esrTypOhms or esrMinOhms.
- Candidates before: 0 at both sites (the existing KEMET ESL entry states only esrMaxOhms 0.12, so it fails the lower bound). After: 0.

Reuse check
- parts/electrolytic-100uf-50v-radial-8x11.5mm-3.5mm-esl-esr.json (KEMET ESL107M050AGMAA; Mouser 80-ESL107M050AGMAA and Digi-Key 399-15742-ND, both active/normally-stocked as the tool wrote them): fits everything but the lower ESR bound. Its ESR column in the ESL datasheet (A4074_ESL Table 1, "ESR (Ohm) 100 kHz 20 C") is not labelled maximum, typical or minimum anywhere in the document (I grepped the whole text: only "Typical applications", the ESR formula and the 100 kHz column header). I left esrMaxOhms as the earlier researcher recorded it and did NOT move it to esrTypOhms: the datasheet does not call it typical. Owner may decide whether an unlabelled datasheet ESR figure counts.

What I checked (datasheet text read, via pdftotext of the fetched PDF)
- KEMET ESL (A4074): ESR column unlabelled, see above. ESL107M063AG8AA 63 V, Digi-Key shows 170 mOhm @100 kHz: same column, same problem.
- KEMET EST (A4010): Table 1 has "Z 100 kHz 20C" and "ESR 100 kHz 25C"; the two columns are equal (EST107M050AG3: 0.630 / 0.63, 8x11, 50 V). Unlabelled basis, so no typ/min stated. Not written. Also 0.63 ohm is within the window only if one accepted an unlabelled figure.
- KEMET ESG, ESS, ESE, ESK, ESH, ESZ: no ESR column for these (impedance Z or none). ESC/ESH/ESY/ESW already in sourcing notes as Z.
- Wurth WCAP-ATLI 860080574007, WCAP-ATUL 860040674004, WCAP-ATLL 860160574013 (datasheets read): electrical table has DF 120 Hz typ and Impedance 100 kHz max only. No ESR.
- TDK/EPCOS B41858 (read) and B41888 (read): ESRmax column (B41858C7107M000 0.274 ohm at 10 kHz, 35 V, 8x11.5, 3.5 mm; C6107M000 50 V 0.646). Maximum only. Digi-Key lists the 35 V parts at stock 0 and B41858 is end-of-life dated (2024). Rejected: maximum only.
- TDK B41851 and B41888A (Digi-Key "ESR 1.7 to 2.3 ohm @120 Hz"): above 1 ohm; datasheet B41851 URL not fetchable. Rejected: figure at 120 Hz exceeds 1 ohm.
- Cornell Dubilier / Illinois 107RSS, 107SAK, 107CKR, 107CKS: ESR stated only at 120 Hz, 1.66 to 2.49 ohm, above 1 ohm (Mouser's datasheet link blocked automated fetch; Digi-Key parameter used, consistent with the sourcing note). Rejected.
- Vishay 142 RHS (MAL2142...): datasheet says ESR "Calculated from tan delta max. and CR". Vishay 150 CRZ (MAL2150...): ESR calculated from tan delta; the only "typical ESR" is ESR0 at 100 Hz, the base of a multiplier chart, not a stated per-part value. Rejected: derived.
- Nichicon UPJ/UPW/UPS/UVR/UVZ/UVK/UVY, Rubycon YXF/ZLH/ZLJ/PX, Panasonic EEU-FC/FM/FR and ECA-M, Elna ROB/RBD, NIC NRWC: Digi-Key shows ESR "-" and at most impedance; I did not find ESR in their datasheet listings (Elna datasheet link blocked automated fetch). Not written.
- Polymer and hybrid parts: below 0.1 ohm by nature and not at this footprint; not pursued.

About 65 supplier calls (Digi-Key 25 searches, Mouser 5 searches, a few lookups). Digi-Key search returned 59 Rubycon, 30 Nichicon, 12 Wurth, 12 KEMET, 9 Panasonic, 3 Elna, 3 CDE, 2 Vishay, 2 NIC listings at 8 mm / 3.5 mm / 100 uF; none has a stated typ/min ESR. Mouser's search output carries no ESR parameter at all.

Specs I could not confirm
- Any typical or minimum ESR for any 100 uF 8 mm / 3.5 mm part: none stated in any datasheet read.
- KEMET ESL107M050AGMAA: the basis (max, typ or min) of its 0.120 ohm is not stated by the datasheet.

Audio-path tier-2 candidates needing a check: none (this is a role line).

Concern: the line may have no qualifying part under the tool's ESR rule. The owner may want to (a) accept an unlabelled-basis datasheet ESR column (KEMET ESL 0.12 ohm, EST 0.63 ohm) as evidence, (b) change the position's constraint, or (c) ask a manufacturer for a typical ESR figure. Nothing in bom.json, requirements, or layout was touched.
