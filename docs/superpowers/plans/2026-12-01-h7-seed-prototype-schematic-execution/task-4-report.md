Task 4 report: through-hole part choices and codec-path footprints

Status: DONE_WITH_CONCERNS

Commit: 2d920807 "h7 Seed prototype: through-hole part choices and codec-path footprints" (pushed to feature/digital-pedal-platform).

Files
- circuits/h7-seed-prototype/parts.ts (166 lines): THT_PARTS (24 entries, each PartSpec with mpn + footprint, kind, replaces, ruling), named PartSpec exports, THT_PASSIVE_FOOTPRINTS, OPEN_PART_CHOICES; re-exports the codec footprints.
- circuits/h7-seed-prototype/codec-footprints.ts (112 lines): split out of parts.ts by function (codec path vs THT parts) and re-exported from parts.ts, so `import { CODEC_PATH_FOOTPRINTS } from ".../parts.ts"` works as the brief says. Exports CODEC_PATH_BLOCK_FOOTPRINTS {codec, codecSup, saiIso}, CODEC_PATH_FOOTPRINTS (their union, throws on a duplicate id), CODEC_PATH_PACKAGES (Task 6 constants).
- docs/h7-seed-prototype/decisions.md (new): one "### CR-SEED-..." entry per ruling, each "Controller ruling (the owner may override)", with replaced part, data sheet (number, revision, page, URL), footprint as found on disk, one orderable source.
- tests/circuits/h7-seed-prototype-parts.test.ts.

Choices (all controller rulings, details and evidence in decisions.md)
- Op-amp (replaces OPA1688IDR): TI TLC2272ACP, PDIP-8, RRO, 4.4-16 V (SLOS190H p. 5, p. 31). DIP-8_W7.62mm. Digi-Key 296-7109-5-ND.
- Expression: MCP6001 -> MCP6002-I/P (DS20001733L); LM66100 and PMEG4005AEA -> Vishay BAT43-TAP Schottky (85660 Rev 2.2; VF <= 330 mV at 2 mA). The LM66100 substitution costs a diode drop on the ring reference; Q_REFEN/R_ENG/R_CE become purposeless with a plain diode - left to the expression block.
- Relays (replaces G6K-2F-Y DC3): G6K-2P-Y-DC3, same family THT, 3 V coil 33.0 mA / 91 ohm (K106-E1-11 PDF p. 3). Coil on 3.3 V = 110 % of rated, as the full design's 3V3_P (bypass-relay.md:56). Relay_THT:Relay_DPDT_Omron_G6K-2P-Y. Mouser only.
- N-FET (AO3400A, 2N7002): Microchip TN0702N3-G, TO-92, RDS(on) 2.5 ohm max at VGS 3.0 V.
- MIDI OUT: SN74LVC1G07 -> SN74HC125N wired open-drain (A=GND, OE=TX; SCLS104F Table 8-1); AO3401A -> LP0701N3-G (RDS(on) 2 ohm at -3 V; TP0606/TP2104 rejected: only specified at -5/-10 V).
- MIDI IN: onsemi H11L1M, PDIP6, VCC 3-15 V, IF(on) 1.6 mA max.
- Diodes: 1N4148-TAP (D_BF), 1N5242B 12 V Zener (D_BZ; BZX79's data sheet URL returned HTML, so not chosen), 1N5819RLG reverse-polarity (DO-41).
- Footswitch: Omron B3F-1000, 4.3 mm (same height as LSH build B).
- MIDI jacks: Same Sky SJ1-3523N. USB-C: GCT USB4085-GF-A (USB 2.0, all-THT footprint, 20 THT pads). Seed sockets: MODULE_SOCKET (Mill-Max 801-43-020-10-012000, 14.68 USD each) with PinSocket_1x20. Headers TSW-103-07-G-S / TSW-102-07-G-D / TSW-107-07-G-S; shunts SNT-100-BK-G (accessory, no footprint, recorded in decisions only).
- Supplies for Task 5: RECOM R-78E3.3-0.5 (6-28 V in, 3.3 V 0.5 A, minimum load 2 %) for V_COIL, V_LED, V_MIDI and 3V3_PU (all 3.3 V like the full design's 3V3_P). VA_PROTO/VMID_PROTO: ruled to need no regulator part, following the full design's unregulated VIN_A (analog.md:142) and op-amp-buffered mid-rail; Task 5 rules the filtering and divider.
- C_DC: catalog UPJ1V220MDD. Passive families: MFR-25 0207 axial, Vishay K-series 2.5 mm ceramic, RM-065 trimmer (footprints only; MPN per value by the block).
- Kept: WP7113ID -> LED_THT:LED_D5.0mm (it is a 5 mm lamp, not 3 mm - Kingbright DSAF0012 V.14A p. 1); NMJ6HCD2 -> its own footprint; TC-6610-17-100G is THT (HCTL drawing, 6.5 x 4.5 mm, 4 x 1.0 mm holes) -> Button_Switch_THT:SW_PUSH_6mm; orderable only at LCSC C2845265.
- Oscillator: a THT 12.288 MHz 3.3 V HCMOS part exists, CTS MXO45HSLV-3C-12M288000 (008-0278-0 Rev L), footprint Oscillator:Oscillator_DIP-8, supply and output match. BUT: CTS marks it legacy/not for new designs, and Mouser and Digi-Key both show 0 stock with a 1,000-piece first price break. Stocked THT alternatives were Digi-Key Marketplace only (refused by the sourcing rules; their data sheets not read). It is in THT_PARTS as OSCILLATOR_12M288_THT so Task 6/10 can place it as the Alternative.
- Codec path (ruling B): every id of codecBlock (13), codecSupBlock (11), saiIsoBlock (11) mapped. IC footprints from data sheet packages (TSSOP-28, SOT-23-5, SOT-23-3, SOT23, SOD-323, SG210, SSOP-8 DCT). Undocumented passive sizes ruled to the nearest documented role: 100 nF and resistors 0603 (analog.md:438-441), 10 uF bulk 1206 (parts.md:57, :83). CODEC_PATH_PACKAGES: opampSoic8, ldoDgn8 (TPS7A4901, DGN0008D outline, no-thermal-via variant - note the repo's pin table names the DGN0008B thermal-via footprint, which reads tht 6 / smd 15), electrolyticFtB (EEE-FT1E220AR size B 4.0 x 5.8 -> CP_Elec_4x5.8), resistor0603/0805, capacitor0603/0805/1206.

Open (never stood in for; in OPEN_PART_CHOICES and decisions.md)
1. CR-SEED-OPEN-POT: RV16AF-41 B10K kept, but no installed KiCad footprint and no Alpha drawing read. Needs a project footprint before layout.
2. CR-SEED-OPEN-DC-JACK: PJ-057AH kept (THT, the full design's mechanical basis, Mouser 490-PJ-057AH), no installed KiCad footprint. PJ-063AH (installed) is "shielded", which conflicts with the isolated plastic jack requirement (layout-carry-forward.md:73), so not substituted.
3. CR-SEED-OPEN-ESD: PESD12VL1BA jack ESD has no THT substitute found with comparable capacitance; THT TVS vs rail clamps vs none is open for Tasks 8/9 or the owner.

Tests and TDD
- RED: `bun test tests/circuits/h7-seed-prototype-parts.test.ts` failed: "Cannot find module '../../circuits/h7-seed-prototype/parts.ts'".
- GREEN: 58 pass, 0 fail. Asserts: every THT_PARTS entry has an MPN and isThroughHole footprint, names a replaced part and a ruling present as a heading in decisions.md; passive footprints THT; OPEN_PART_CHOICES each have a ruling heading and are not in THT_PARTS; every CODEC_PATH_FOOTPRINTS and CODEC_PATH_PACKAGES value resolves on disk with tht 0 / smd > 0; withFootprints applies each block map to its block without throwing (exhaustive both ways); flat map = union with no overlap; THT oscillator alternative THT, u_xo SMD.
- bun run typecheck: clean.
- Full bun test: 3571 pass, 1 fail - the pre-existing tests/stripboard/temp-scratch.test.ts on schgen-trial/comparator-controls.test.ts. footprint-names sweep passes.
- verify.sh: 17 PASS.

Concerns
- The three open items above; Task 10's "every fitted part is through-hole" check will need footprints for the pot and DC jack (a project footprint, probably plan 2's).
- The oscillator alternative is not practically orderable today.
- Mill-Max sockets are 14.68 USD each; kept because the mechanical Seed-in-socket figures rest on them.
- Symbols are deliberately not set on new parts; blocks must choose and pin-check them. USB4085 pad names vs Connector:USB_C_Receptacle_USB2.0_16P pins unchecked.
- TN0702 lead order is drawn (S, D, G) but not numbered in its data sheet; the block must rule the pad mapping.
- Data sheets read by me directly (pdftotext + page images); all page numbers are PDF pages unless stated.

Fix round 1 (commit 28d31d4a, pushed)

Changes
- Oscillator: OSCILLATOR_12M288_THT removed from parts.ts (its PartSpec and its THT_PARTS entry). Added to OPEN_PART_CHOICES under CR-SEED-OSCILLATOR: found, not orderable (legacy per CTS 008-0278-0 Rev. L p. 1; 0 stock and a 1,000-piece first break at Mouser and Digi-Key, 2026-12-01), not placed. decisions.md CR-SEED-OSCILLATOR keeps the evidence; its footprint bullet is replaced by the ruling that the SG-210STF is the only oscillator and there is no oscillator Alternative.
- TLC2272 margin: CR-SEED-OPAMP now records that SLOS190H p. 5 gives 16 V (+/-8 V) as both the section 6.1 absolute maximum and the section 6.3 recommended maximum. It also records that the op-amp alone does not carry the full design's 18 V survival (power.md:68), and that Task 5 must hold VA_PROTO under 16 V with a through-hole clamp or regulator cited from its data sheet. CR-SEED-SUPPLIES' VA_PROTO bullet is revised from "needs no regulator part" to state that Task 5 obligation. The OPAMP_DUAL comment in parts.ts says the same. The op-amp choice is unchanged.

Covering test
- tests/circuits/h7-seed-prototype-parts.test.ts: the oscillator test now asserts that u_xo is SMD only, that THT_PARTS has no OSCILLATOR_12M288_THT, and that OPEN_PART_CHOICES holds it under CR-SEED-OSCILLATOR with "not orderable" in its reason. The existing open-choices test checks that the ruling heading exists.

Command and output
- bun test tests/circuits/h7-seed-prototype-parts.test.ts tests/kicad/footprint-names.test.ts: 64 pass, 0 fail.
- bun run typecheck: clean.
