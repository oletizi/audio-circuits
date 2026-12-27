Task 7 report: LM2940CT-12/NOPB out of stock (research 2026-12-25)

Model's reasons (circuits/h7-seed-bench/supplies.ts, parts.ts, blocks/power.ts, decisions CR-SEED-VA-PROTO)
- VA_PROTO clamp from VIN_9V (adapter 9-12 V +5 %, less a 1N5819 drop), output must stay 11.40-12.6 V and under the TLC2272's 16 V.
- Low dropout: model credits dropout max 0.2 V at 100 mA (p. 7 sec 6.7); load is well under 100 mA. The part runs in dropout on 9 V adapters.
- Input 6-26 V (vinMax 26); 1 A rated; 5 mA minimum load (2.2 k load resistor).
- Dropout quiescent current allowance 50 mA (typical Fig. 5), to be measured at bring-up.
- COUT: at least 22 uF with ESR 0.1-1 ohm over temperature (p. 15). Board uses Nichicon UPJ1V101MPD 100 uF 35 V, ESR max 0.26 ohm at 20 C, 0.65 ohm at -10 C: inside the window (the ESR floor of 0.1 ohm is not proven by a max figure; unchanged by any alternative below, since the same die and same COUT apply).
- Pins: NDE TO-220 pin 1 IN, 2 GND, 3 OUT, tab (pin 4) GND (SNVS769J p. 3).
- Reverse-battery/load-dump: not a stated reason in the model (reverse polarity is handled by the series 1N5819; datasheet gives -50 V min reverse polarity rating).

LM2940 order codes (bun run parts lookup, 2026-12-25; lead times are not reported by the tool)
- LM2940CT-12/NOPB: Mouser 926-LM2940CT-12/NOPB stock 0, $2.54 at 1; Digi-Key LM2940CT-12/NOPB-ND stock 0, $2.52 at 1. TI's datasheet addendum (SNVS769J, 17-Sep) lists it Active, TO-220 NDE, tube 45, 0 to 125 C. TI store page fetch gave no stock figure.
- LM2940CT-12 (no /NOPB): Digi-Key LM2940CT-12-ND stock 9553, $2.42 at 1, $1.792 at 10, $1.5556 at 45, $1.4358 at 135. Mouser 926-LM2940CT-12 lists no stock and no price (not orderable). Digi-Key parameters: TO-220-3, 12 V, 1 A, input max 26 V, protections over-current, over-temperature, reverse polarity, short circuit. Same datasheet family (TO-220-3, LM2940C). Third-party sites (Radiolocman) call this older code NRND with /NOPB as the replacement; the code is not in TI's current addendum table, so I did not confirm its lead finish or die from TI. Treat it as the same device in an older ordering code, to be confirmed against the Digi-Key datasheet link before use.
- LM2940T-12 and LM2940T-12/NOPB, LM2940CT-12.0/NOPB: no exact match at either supplier.
- LM2940T-12.0/NOPB (LM2940-N grade, -40 to 125 C, in the same datasheet, TO-220 NDE, same pinout): Mouser 926-LM2940T-12.0NOPB stock 0, $2.64; Digi-Key LM2940T-12.0/NOPB-ND stock 125, $2.77 at 1.
- LM2940T-12.0 (no /NOPB): Digi-Key LM2940T-12.0-ND stock 1312, $2.38 at 1; Mouser 926-LM2940T-120 no stock or price listed.

Candidates, same-part first (all TO-220 NDE, pins IN, GND, OUT, tab GND, 12 V fixed, 1 A, 26 V input, datasheet SNVS769J)
All share: dropout typ 0.5 V, max 1 V at 1 A, 0.2 V max at 100 mA (12 V table, p. 7); COUT at least 22 uF, ESR 0.1-1 ohm; board COUT 100 uF with ESR 0.26-0.65 ohm passes. Differences are only temperature grade and ordering code. The datasheet says LM2940-N has a 60 V (100 ms) positive transient and LM2940C 45 V (1 ms) in absolute maximum, both above the 12 V adapter.
1. LM2940CT-12 (Digi-Key LM2940CT-12-ND, 9553 in stock, $2.42 at 1; not at Mouser). Exact device family and grade as the model's part, different order code. Trades: not in TI's current orderable table (older code, reported NRND by a third party), Digi-Key only, so a one-site order. Needs the model's mpn changed or an alias, and the catalog evidence redone for that code.
2. LM2940T-12.0 (Digi-Key LM2940T-12.0-ND, 1312 in stock, $2.38 at 1; not at Mouser). LM2940-N grade, -40 to 125 C, same pinout and electricals (the 12 V table gives the same output and dropout limits; the -N row has slightly looser load regulation 200 mV and quiescent 20 mA vs 15 mA, irrelevant here). Trades: same older-code concern, Digi-Key only, different grade name.
3. LM2940T-12.0/NOPB (Digi-Key LM2940T-12.0/NOPB-ND, 125 in stock, $2.77 at 1; Mouser 926-LM2940T-12.0NOPB stock 0, $2.64). In TI's current Active table. Trades: only 125 at Digi-Key, none at Mouser, costs more.
4. Wait for LM2940CT-12/NOPB restock: model unchanged, no catalog change; both sites at 0, restock not shown by the tool.

Not chosen as alternatives (not researched to candidate level): other 12 V LDOs (e.g. 7812-type needs 14.5 V in and fails the 9 V dropout reason; other low-dropout 12 V parts have different COUT and ESR rules and would reopen CR-SEED-VA-PROTO). No second-source TO-220 low-dropout 12 V part was checked against the datasheet; none is needed while items 1-3 are in stock.

Ranking: 1 (stock deep, cheapest of the family, identical device family) if the owner accepts an older order code; 3 as the only in-current-table code with stock, at 125 units; 2 as the cheapest -40 C grade. Recommendation: item 1 for a one-board build; the integration step must record which mpn is fitted, since the model names LM2940CT-12/NOPB.

Sources: SNVS769J, https://www.ti.com/lit/ds/symlink/lm2940-n.pdf (pins p. 3, tables p. 7, COUT p. 15, addendum); bun run parts lookup output of 2026-12-25. TI direct sale: the product page fetch showed an "Order now" link only; no stock figure obtained.
