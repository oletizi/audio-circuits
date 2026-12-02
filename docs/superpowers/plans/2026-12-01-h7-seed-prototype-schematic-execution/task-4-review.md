### Spec Compliance

The brief's deliverables are all present: `circuits/h7-seed-prototype/parts.ts` (with `codec-footprints.ts` split out and re-exported), `docs/h7-seed-prototype/decisions.md`, and `tests/circuits/h7-seed-prototype-parts.test.ts`. Each of the brief's two Step 1 assertions is in the test (`isThroughHole` for every THT_PARTS footprint; every `CODEC_PATH_FOOTPRINTS` value resolves through `footprintPadKinds`).

Checks made, one each:

1. **Footprint names on disk.** I extracted every `Lib:Name` string from parts.ts, codec-footprints.ts and decisions.md and tested each against `/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints/<Lib>.pretty/<Name>.kicad_mod`. All 35 footprint names exist. The one miss, `Connector:USB_C_Receptacle_USB2.0_16P` (decisions.md CR-SEED-USB-C), is a symbol name, not a footprint, and it exists in `symbols/Connector.kicad_sym`. Separately, I confirmed that `Oscillator_DIP-8` has through-hole pads 1/4/5/8 matching the CTS pinout, that `Converter_DCDC_RECOM_R-78E-0.5_THT` has 3 pads, and that the DGN0008D footprint is all-SMD (9 pads plus 2 unnamed).
2. **Three citations, checked against the fetched PDFs** (pdftotext on the vendor URLs given in decisions.md):
   - **Relay coil vs coil supply.** Omron K106-E1-11, G6K single-side stable, 3 VDC: 33.0 mA, 91 Ω, must-operate 80 % max, max voltage 150 %. This matches the decisions entry. But Note 3 says *"The maximum voltage is the highest voltage that can be imposed on the relay coil instantaneously"*, so the 150 % is not a continuous rating (Minor 1). 3.3 V ±3 % (R-78E) is 3.20 to 3.40 V. That is inside the full design's own 3V3_P coil range of 3.274 to 3.513 V (bypass-relay.md:56), so the coil match holds.
   - **Op-amp supply vs stage supply.** TI SLOS190H (Feb 1997, rev. Mar 2016): §6.3 recommended ±2.2 to ±8 V; absolute maximum VDD+ 8 V / VDD− −8 V, referred to the midpoint. That makes **16 V total both the recommended maximum and the absolute maximum**. CM input VDD− to VDD+ − 1.5 V. TLC2272ACP is Active, PDIP (P) 8, in the addendum. The citation is accurate, but see Important 2 on headroom.
   - **Regulator vs load.** RECOM R-78E-0.5 REV. 9/2025 p. I-1: R-78E3.3-0.5 takes 6 to 28 V in, gives 3.3 V at 0.5 A, minimum load 2 %, output accuracy ±3.0 % typ. Note 3 reads *"recommend to use with more than 2% load, if not, the ripple of the product may exceeds the specification, but doesn't affect the reliability of the product"*. The citation is accurate.
3. **Every full-design part in the brief's table is chosen or explicitly open:**
   - Op-amps: TLC2272ACP.
   - Relays: G6K-2P-Y-DC3.
   - Relay driver: TN0702N3-G with 1N4148-TAP + 1N5242B.
   - Footswitch: B3F-1000.
   - LED switch: TN0702N3-G. The brief's row names "AO3401A / 2N7002", but the full design's LED switches are AO3400A (h7-platform decisions.md CR-PEDAL-LED-MOSFET). The implementer followed the full design, which is correct, and the brief is imprecise.
   - MIDI IN / OUT: H11L1M; SN74HC125N + LP0701N3-G.
   - MIDI jacks: SJ1-3523N.
   - USB-C: USB4085-GF-A.
   - DC jack: open (CR-SEED-OPEN-DC-JACK).
   - Seed sockets: MODULE_SOCKET + PinSocket_1x20.
   - Selector, link and spare headers: TSW-10x.
   - Regulators: R-78E3.3-0.5, with VA_PROTO/VMID_PROTO ruled regulator-free.
   - Reverse diode: 1N5819RLG.
   - Expression parts: MCP6002-I/P, BAT43-TAP. The LM66100 cost is named.
   - Kept: WP7113ID, NMJ6HCD2, TC-6610 (confirmed THT) with footprints. The RV16AF-41 footprint is open.
   - Jack ESD (PESD12VL1BA, not in the brief's table but a full-design part on the jacks): open.
   - Codec path: all 13 + 11 + 11 block ids are mapped, and `withFootprints` exhaustiveness is tested both ways. Task 6 package constants are present.
4. **Open items recorded.** All three are in `OPEN_PART_CHOICES` (parts.ts:147-166) with headings in decisions.md, and none is stood in for. Judgement on each is in the Issues below.
5. **Oscillator orderability.** See Important 1.
6. **R-78E 2 % minimum load vs what it feeds.** See Minor 2.

⚠️ The diff cannot show whether the per-entry supplier figures (stock, price, distributor part numbers) were read from the `parts` tool as claimed. No `parts/*.json` catalog entry was written for any new part (Minor 4), so nothing in the repository re-derives them.

### Strengths

- Every data-sheet claim I checked matches the PDF at the cited URL, including revision strings and the specific figures.
- Footprint names are all real. The test reads each file and checks pad kinds, rather than trusting names.
- The LM66100 → Schottky substitution is honest about what it costs: a 330 mV drop at the top of the expression range, and Q_REFEN/R_ENG/R_CE losing their purpose.
- The DGN0008B-vs-DGN0008D note catches a real wrinkle: thermal vias would make the footprint read as part through-hole.
- The oscillator's unorderability is recorded rather than hidden.
- The per-block codec maps plus a union that throws on a duplicate id are a sound shape for ruling B, and the exhaustiveness test via `withFootprints` catches drift in the reused blocks.
- The CTS pinout, H11L1M polarity and SN74HC125-as-open-drain wiring are all argued from the function tables cited.

### Issues

#### Critical

None.

#### Important

1. **The through-hole oscillator does not meet "one orderable source"** (parts.ts:86-91 `OSCILLATOR_12M288_THT`, parts.ts THT_PARTS entry; decisions.md CR-SEED-OSCILLATOR, approx. lines 297-322).
   - **What:** The CTS MXO45HSLV-3C-12M288000 is legacy ("not recommended for new design activity"). Both Mouser and Digi-Key show 0 stock with a 1,000-piece first break.
   - **Why it matters:** Step 3 requires every ruling to name one orderable source. For a one-off bench board this part is not orderable. It sits in `THT_PARTS` beside parts that are, so Task 10 will build the `Alternative` on a part nobody can buy. Existence (what the spec asks) is established. Orderability is not, and the record should not read as a choice.
   - **Fix:** either
     - (a) move it to `OPEN_PART_CHOICES` as "exists, footprint known, not orderable at prototype quantity", keeping the DIP-8 footprint as the alternative's pads; or
     - (b) extend the search to authorized-distributor full-size DIP-14 12.288 MHz 3.3 V HCMOS cans (`Oscillator:Oscillator_DIP-14` is installed) and record what was found either way.

2. **TLC2272 has zero absolute-maximum headroom on an unregulated, unprotected supply, and the ruling does not say so** (parts.ts:38-39; decisions.md CR-SEED-OPAMP and CR-SEED-SUPPLIES "VA_PROTO ... need no regulator part").
   - **What:** SLOS190H gives ±8 V as both the recommended maximum and the absolute maximum, so 16 V total is the destruction limit. VA_PROTO is the adapter voltage less one Schottky, with no clamp (spec: "no protection or power-fail circuits").
   - **Why it matters:** S-1 says 9 to 12 V, but an unregulated "12 V" adapter routinely exceeds 16 V off-load. The full design survives 18 V on VIN_A (analog.md:142, on a 36 V OPA1688). That survival property is silently dropped. The ruling says only "inside the TLC2272's 16 V".
   - **Fix:** record the margin and its cost in CR-SEED-OPAMP / CR-SEED-SUPPLIES. Then either:
     - (a) require a regulated adapter in the build notes; or
     - (b) have Task 5 regulate or clamp VA_PROTO below 16 V; or
     - (c) note that the full design's 18 V survival row is not carried.

   This is a ruling to make visible, not necessarily a part change.

3. **Plan-level gap: the pot and DC-jack footprints have no owner in plan 1** (parts.ts:147-160; decisions.md CR-SEED-OPEN-POT, CR-SEED-OPEN-DC-JACK). Plan-mandated.
   - **What:** Both open items are genuine for Task 4. Keeping PJ-057AH is justified by the enclosure-hole basis (mechanical-and-controls.md:165), and no installed Alpha RV16AF footprint exists. Neither can be closed without a project footprint, and the repository has no `.pretty` library.
   - **Why it matters:** plan 1 Task 10 asserts every seed-default fitted part is through-hole by reading its footprint. That will fail for the pots and J_DC. No task in this plan creates a project footprint library, and "shared tooling may gain a capability" has not been invoked for it.
   - **Fix:** this is the controller's to rule before Task 10. Either:
     - add a task, or a shared-tooling capability with its own test, for project footprints drawn from the Alpha and Same Sky drawings; or
     - rule how Task 10 treats a fitted part whose footprint is open (it must fail loudly, never skip).

#### Minor

1. **The G6K 150 % figure is instantaneous** (decisions.md CR-SEED-RELAY, the sentence "under the 150 % maximum"). K106-E1-11 Note 3 defines it as *"the highest voltage that can be imposed on the relay coil instantaneously"*. The conclusion is unaffected, since 3.40 V maximum is inside the full design's continuous 3V3_P range. Reword it and point the continuous claim at power.md §6.1.
2. **The R-78E 2 % minimum-load hand-off to Task 5 should carry Note 3's consequence** (decisions.md CR-SEED-SUPPLIES, "Task 5 should also check the 2 % (10 mA) minimum load").
   - In bypass (coils off), with LEDs off and MIDI idle, the rail's load is roughly the 3V3_PU pull-ups, which is likely under 10 mA.
   - Note 3 says the only consequence is ripple above the 50 mVp-p specification, with no reliability effect.
   - Every load (coils, LEDs, MIDI loop, button pull-ups) is ripple-tolerant, so deferring is acceptable. Recording that sentence would stop Task 5 adding a dummy load reflexively.
3. **The DC-jack open item rejects only one installed alternative** (decisions.md CR-SEED-OPEN-DC-JACK). `Connector_BarrelJack.pretty` also holds CUI PJ-102AH and PJ-079BH (through-hole). The keep-PJ-057AH reason (enclosure hole) probably rules them out too, but the record should say they were looked at. Similarly, CR-SEED-OPEN-POT says "this task read no Alpha drawing" without saying whether one was fetchable. Say which.
4. **No `parts/*.json` catalog entries.** Ruling E pointed at `.claude/agents/part-researcher.md`, whose procedure writes a catalog entry with evidence per spec. The evidence lives only in decisions.md prose, and the dated stock and price figures are measurements in prose (CLAUDE.md: "A measurement goes in a tool or a test that re-runs it"). The brief's Step 3 asked only for decisions.md, so this is not a compliance failure. The controller may want catalog entries before plan 2 builds a BOM.
5. **The TN0702 lead-to-pad mapping is left to the block** (decisions.md CR-SEED-NFET). Its data sheet draws S-D-G without lead numbers, and `TO-92_Inline` numbers pads 1-2-3. This is correctly recorded as open for the block. It is noted here so the block's review checks it, since a wrong mapping swaps gate and source.
6. **Jack ESD (CR-SEED-OPEN-ESD).** This is genuinely open: PESD12VL1BA is an owner decision (OWN-03) for the full pedal, and low-capacitance THT bidirectional TVS parts are scarce. Leaving the choice to Tasks 8/9 or the owner is right. No change needed beyond making sure Tasks 8/9 actually pick it up.

### Assessment

**Task quality: Needs fixes.**

The task is close. The transcription discipline is real: every citation I spot-checked matches its PDF and every footprint is on disk. Coverage of the brief's table is complete, with three honestly-recorded open items.

Two rulings cannot be trusted as written:
- The oscillator alternative is presented in `THT_PARTS` as a chosen part without an orderable source (Important 1).
- The op-amp/VA_PROTO ruling leaves the TLC2272 at its destruction limit on an unprotected supply without recording it (Important 2).

Both are fixed by changing a record (and possibly one part list entry), not by rework.

Important 3 is plan-mandated and needs a controller ruling before Task 10, not an implementer fix in this task.
