Task 10b report: boards/transistor-preamp-staged

Status: DONE_WITH_CONCERNS. Commit a14f8ce4 on feature/digital-pedal-platform (pushed): 20 new parts/*.json plus 4 Lessons bullets in docs/parts/sourcing-notes.md. `bun test tests/bom tests/suppliers` 579 pass; `bun run typecheck` clean; loadCatalog loads 221 entries. Both freeze guards exit 0.

MAIN CONCERN. Mouser's API hit its per-DAY cap (HTTP 403, `MaxCallPerDay`) after the first survey. Every Mouser call failed from then on. All 20 new entries therefore have a Digi-Key `standard` source only, written by `parts source` (status from the tool). No Mouser source was added, so Mouser counts did not move. Whether Mouser lists the new parts (other than the parts it already lists in existing entries) was not checked. Next step: when the cap resets, run `bun run parts source <mpn> --supplier mouser --use standard` for each new entry and append the result. Existing entries could not be refreshed at Mouser, so their Mouser statuses are as last written. New entries were refreshed at Digi-Key (all unchanged). Each new entry's `why` states the Digi-Key-only reason.

Lines with zero candidates before and after: none (every line had at least one candidate at each site Mouser/Digi-Key, except the two pots at Digi-Key, below).

Per-line table (candidate counts Mouser/Digi-Key, before then after; cheapest at 100, from the catalog, USD)

| line (qty) | label | before M/D | after M/D | cheapest at 100 |
|---|---|---|---|---|
| capacitor 220uF CP_Radial_D8.0 P3.50 (1) | audio-coupling | 1/1 | 1/2 | M 0.161 existing; D 0.1532 new ESK227M035AG3AA |
| capacitor 10uF D5.0 P2.00 (5) | audio-coupling | 3/2 | 3/3 | M 0.063 existing ESH; D 0.0634 new ESK106M035AC3AA |
| capacitor 100uF D6.3 P2.50 (1) | supply | 1/1 | 1/3 | M 0.133 existing; D 0.1025 new ESL107M035AE3AA |
| capacitor 22uF D5.0 P2.00 (1) | audio-coupling | 3/3 | 3/3 | M 0.077; D 0.0729 (existing) |
| capacitor 470uF D10.0 P5.00 (1) | audio-coupling | 1/1 | 1/2 | M 0.295 existing; D 0.2786 at 50 (no 100 break; 0.22245 at 200) new ESK477M035AH2AA |
| connector 1x02, 1x03 headers | footprint | 1/1, 2/3 | unchanged | not touched (headers were not in my brief; counts are healthy) |
| bjt 2N3904 (3) | envelope 2N3904 | 1/1 | 1/2 | M 0.074; D 0.0543 (existing Diotec) |
| resistor 820K (1) | audio-coupling | 1/1 | 1/3 | M 0.027; D 0.0174 new CF14JT820K |
| resistor 270K (1) | audio-coupling | 1/1 | 1/3 | M 0.027; D 0.0174 new CF14JT270K |
| resistor 2.7K (1) | audio-coupling | 3/3 | 3/3 | 0.027 / 0.0268 existing |
| resistor 1.5K (2) | audio-coupling | 1/1 | 1/3 | M 0.033; D 0.0174 new CF14JT1K50 |
| resistor 100K (3) | audio-coupling | 4/5 | 4/5 | 0.018 / 0.0174 existing |
| resistor 15K (1) | audio-coupling | 3/3 | 3/3 | 0.027 / 0.0268 existing |
| resistor 5.6K (1) | audio-precision (1%) | 1/1 | 1/3 | M 0.027; D 0.0268 |
| resistor 1.2K (1) | audio-precision (1%) | 1/1 | 1/3 | M 0.033; D 0.0268 |
| resistor 22R (1) | audio-precision (1%) | 1/1 | 1/3 | M 0.038; D 0.0268 |
| potentiometer 25K (2) | envelope, audioPath | 1/0 | 1/1 | M 1.33 existing Alpha; D 3.1878 new Bourns |
| potentiometer 1K (1) | envelope, audioPath | 1/0 | 1/1 | M 1.33 existing Alpha; D 11.4578 new TE |

(Before and after survey outputs: scratchpad/research-transistor-preamp-staged/before.txt, after.txt, after-price.txt.)

Entries added (all Digi-Key source only, status active/normally-stocked as the tool wrote it)
- bjt-2n3904-to-92-onsemi-bu: onsemi 2N3904BU, DK 2N3904FS-ND, 0.118 at 100 (stock 247161). Tier 1, specs.device 2N3904. E-B-C pinout, 40 V, 625 mW, TO-92 lead-formed CASE 135AR with 2.40 to 2.80 mm lead spacing, all from onsemi 2N3904/D Rev. 3 (page 1 and page 8 drawing).
- potentiometer-25k-linear-panel-pot-bourns-pdb241-gtr02: Bourns PDB241-GTR02-253B0, DK 118-PDB241-GTR02-253B0-ND, 3.1878 at 100 (stock 518). Datasheet Rev. 07/25: configuration 2 plain shaft, drawn 6.35 DIA; code 253 = 25k; B0 taper chart is a straight line. param:shaft-diameter-mm 6.35, shaft-type "solid round" (datasheet says "plain"; "solid" is read from the drawing, stated in the evidence note). 24 mm body, solder lugs.
- potentiometer-1k-linear-panel-pot-te-tw1102ka: TE TW1102KA (wirewound 1 W), DK A105861-ND, 11.4578 at 100 (stock 460). Digi-Key: Round, 6.35 mm, Linear; Rapid Online's copy of TE's data: "Shaft Style Plain", "Shaft Size 6.35 x 25 mm"; TE's page for sister TW1502KA says the same.
- resistors, 1% metal film 0207, Yageo MFR (audio-precision lines): resistor-5k6-metal-film-frf52-0207 (MFR-25FRF52-5K6, 0.0268), -fte52 (MFR-25FTE52-5K6, 0.0268); resistor-1k2-metal-film-frf52-0207 (0.0284), -fte52; resistor-22r-metal-film-frf52-0207 (0.0268), -fte52.
- resistors, 5% carbon film 0207 (audio-coupling lines, Digi-Key): Yageo CFR-25JB-52 for 820K, 270K, 1K5 (0.0233 each); Stackpole CF14JT820K, CF14JT270K, CF14JT1K50 (0.0174 each; specs rest on Digi-Key parameters because seielect.com answers HTML).
- electrolytics: electrolytic-10uf-35v-radial-5x11mm-2mm-esk (ESK106M035AC3AA, 0.0634); -100uf-35v-radial-6.3x11mm-2.5mm-esl (ESL107M035AE3AA, 0.1025); -100uf-...-esc (ESC107M035AE3AA, 0.1211); -220uf-35v-radial-8x11mm-3.5mm-esk (ESK227M035AG3AA, 0.1532); -470uf-35v-radial-10x15mm-5mm-esk (ESK477M035AH2AA, 0.2786 at 50). Datasheets KEMET A4004_ESK, A4074_ESL, A4006_ESC (dimension table size codes C3/E3/G3/H2: D, L, P; tolerance M = +-20 percent; ratings rows; polarity). Each records parameters.body-height-mm with evidence (12.5, 12.5, 12.5, 12.5, 17.0 mm; the 470 uF is L 15 +-2). No ESR constraint on this board, so no esrOhms.

Reused unchanged (existing entries that already meet the line): all 22 uF, 100K, 15K, 2.7K, 10 uF 35 V Panasonic/ESH, the headers, Diotec 2N3904, and the Alpha RV16AF-10-15R1-B25K/B1K-3CLA pots (Mouser only).

Lines still thin
- Digi-Key pots: the 25K has one Digi-Key part (Bourns, dear) and the 1K has one (TE wirewound, 11.46 at 100). The cheap Taiwan Alpha 6.35 mm parts at Digi-Key (5942-RV24AF-10-15R1-B1K-3-100-ND, 1.49 at 100, "Round", 6.35 mm) are Jameco Marketplace offers, which `source` refuses.
- Mouser side of every line is unchanged for the reason above. Mouser pots worth adding later (seen in a search before the cap): Alpha RV16AF-10-15R1-B25K-3LA (313-1000F-25K, 0.898 at 100), RV16AF-10-20R1-B25K-LA (31JN025-F, 1.11) and -B1K-LA (31JN301-F, 1.11), RV24AF-40-15R1-B25K-3LA / -B1K-3LA (1.22, vertical PC mount, Mouser's description states "metal 6.35mm dia round / solid shaft" for the sibling 104-RV24AF4015R1A1K3). Not written: they need Alpha's catalog re-read and a Mouser `source`. Bourns PDB241-GTR02-253B0 is at Mouser too (652-PDB241GTR02253B0, 2.58 at 100), and Mouser lists 2N3904BU style parts per earlier notes (unverified today).

Parts seen and rejected
- Digi-Key pots: Bourns PDB181 and Piher PC16 and TT P160 (6.0 mm or knurled shafts); CTS 450T328S and Bourns 53AAD-B28 (slotted); CTS 450T328F, TT P230-3FA25BR1K, Honeywell 380017M8768 (flatted); Ohmite CMU/CU/CCU, Bourns PDA241, CTS 450D102PR16 (6.35 round but 0 stock); Precision Electronics RV4 (slotted, 22 USD); Piher T16SH (4 mm).
- 2N3904: onsemi 2N3904TA/TFR (tape forms of the same device, not written; the BU is the bulk form), EVVO 2N3904 (no datasheet read), MCC 2N3904-AP (0.26), onsemi/ST bulk listings (0 stock), Digi-Key Marketplace listings (refused by `source`; GOODWORK's is also SOT-23).
- Electrolytics: ESK107M035AE3AA, ESH227M035AG3AA, ESC477M035AH2AA (0 stock at Digi-Key); ESH477M035AH2AA (0.54 at 1, no 100 break); Nichicon UVR1V471MPD (0.61 at 1, no 100 break) and its UVK/UPW cousins, Rubycon 35PK470/35ZLH220/35YXJ100 (cheap, but datasheets not read); Würth 8600x (dearer).

Audio-path different-device candidates needing a check: none. The pots are tier 2 only through the envelope's `alt` check (`no-model` check already declared in the requirements for each named device); both new pots carry specs.device equal to the envelope's `named`, so they are tier 1 and need nothing from the controller.

Values not found stated
- Pot "solid": neither Bourns ("plain shaft") nor TE ("Plain") uses the word; evidence notes say 'solid round' is read from plain/round.
- TE TW1102KA: TE's datasheet PDF was unreadable (HTML); taper and shaft rest on Digi-Key's stated parameters, Rapid Online's listing and TE's page for the sister TW1502KA.
- Stackpole CF14JT: ohms, tolerance, power, body from Digi-Key parameters; datasheet unreadable (as for the existing CF14JT100K).
- ESC and ESL: datasheet columns are Z (ESC) and ESR (ESL); neither recorded as esrOhms since nothing here needs it.

Allowances: no existing allowance covers or matches any new part; no new part exceeds a footprint D (5.0 mm can on D5.0, 6.3 on 6.3, 8.0 on 8.0, 10.0 on 10.0; KEMET's D tolerance is +-0.5 mm, but the existing entries record nominal, the same basis as every other electrolytic in the catalog).

Lessons added to docs/parts/sourcing-notes.md: Mouser's daily cap; Digi-Key's 6.35 mm panel pots (Alpha is Marketplace); onsemi 2N3904BU lead pitch; KEMET 35 V electrolytics at the larger sizes.
