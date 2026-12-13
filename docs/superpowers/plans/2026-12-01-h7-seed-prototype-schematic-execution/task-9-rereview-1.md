Task 9 re-review 1 (26e31cbf vs 9727913d)

1. HC125 back-feed: ADDRESSED. circuits/h7-seed-prototype/blocks/io.ts:128-136 (R_TXS TX->MIDI_TX_BUF, R_TXPU on buffer side), panel-io-figures.ts midiTxSeries, decisions.md:1205-1225 (false "same jack" sentence replaced). Recomputed: 3.6/(1000*0.99)=3.636 mA; low node 0.4+2.999*1010/18830+1uA*955=0.562 V vs VIL 0.5+1.201*0.85/2.5=0.908 V; VIH at 3.399 V = 2.423 V; 1OE high at Seed VDD 2.78 V = 2.434 V. All match. Doc says 2.78 V, test asserts under 2.9 V: consistent.
2. C_SHLD: ADDRESSED. parts.ts:209 S472M47Z5UP63K7R on C_Disc_D12.5mm_W5.0mm_P7.50mm; footprint file exists in installed KiCad libs; 12.0 mm body inside 12.5 mm outline; rationale at decisions.md:1272-1285. Digi-Key only is stated.
3. Negative control: ADDRESSED. Test asserts both the sweep and the "switch pull-up ... is fed from" trace message; pin38.ts:154-176 re-keys the MIDI TX pull-up on the HC125 pin 1 net.
Focus doubt (CA-033 timing): holds. Edge RC is about 1 kOhm x HC125 Ci (single-digit pF) = roughly 10 ns against a 31.25 us bit and CA-033's 2 us rise/fall. TX Hi-Z at boot: 18k+1k pulls 1OE to V_MIDI, above VIH, buffer disabled, R_MGP holds Q_MIDI off, line idle. Not worse than before.
Test run: tests/circuits/h7-seed-prototype-panel-io.test.ts 79 pass, 0 fail.
New Critical/Important: none. Minor: decisions.md:1229 budget still says R_TXPU 0.19 mA (now 0.18 mA through 19 kOhm; conservative, harmless). Clamp case credits no diode drop (worst case, stated).
