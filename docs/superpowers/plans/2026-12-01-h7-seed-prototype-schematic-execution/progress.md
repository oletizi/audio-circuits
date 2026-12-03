# SDD ledger — plan: docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic.md

Spec: docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md (reachable). Start HEAD 6e486543.

## Preflight scan

| Rows | Produces / consumes | Finding |
| --- | --- | --- |
| T1 -> T4, T6 | withFootprints, footprintPadKinds, isThroughHole | consistent |
| T1 -> T2 | isThroughHole | consistent |
| T2 -> T10 | PopulationManifest, Alternative, AudioPaths, Waypoint | Waypoint has one `pin`, but the text speaks of "exit pin" and "entry pin" (finding A) |
| T3 -> T9, T10 | socketPads("prototype"), checkInterface("prototype"), PROTOTYPE_RESERVED_NETS | consistent |
| T4 -> T6 | CODEC_PATH_FOOTPRINTS must cover T6's ADC driver, diff amp, supply parts, which T6 creates later (finding B) |
| T4 -> T5,T7,T8,T9 | THT PartSpecs | consistent |
| T5 -> T9 | 3V3_PU required by T5 requirements and T9, missing from T5 Produces ports (finding C) |
| T6 -> T10 | codecPathBlock ports | consistent |
| T7/T8 -> T10 | audioInBlock, audioOutBlock, bypassBlock; selector ids | consistent |
| T9 -> T10 | panel/io/seed blocks: no Interfaces block naming functions/ports (finding D) |
| T10 -> T11 | drawingPages, perfboard.json | consistent |
| T1 self | tests vs code | consistent |
| T2 self | tests name Alternative etc | consistent apart from A |
| T3 self | consistent |
| T4 self | says "Use the part-researcher agent", but implementers may not dispatch subagents (finding E) |
| T5 self | C |
| T6 self | consistent (SMD assertion allows THT osc) |
| T7 self | levelReach/pinSafety signatures loose (path, network, trimSweep) (finding F) |
| T8 self | consistent |
| T9 self | D |
| T10 self | consistent |
| T11 self | needs owner verdicts: pauses for owner by plan design |
| T12 self | consistent |
| Review Focus 5 vs T9 | RF5 names old test name; T9 renamed it to include pull-ups (finding G) |

Ruling: A — a Waypoint is one pin; consecutive waypoints either share a net in the fitted network, or are two pins of the same fitted component (same unit where given), meaning the signal passes through that part — this reads the plan's entry/exit wording without changing the type — if wrong, T2 types change and T10 paths are rewritten.
Ruling: B — T4 footprints the reused blocks' parts and exports named SMD package constants for the op-amp, resistor, capacitor and regulator packages; T6 builds its own map entries from those constants and merges them — avoids T4 guessing T6 ids — if wrong, a small refactor of where map entries live.
Ruling: C — T5 powerBlock ports include 3V3_PU — the requirement and T9 need it — cost: none.
Ruling: D — T9 blocks expose ports named after the root nets they join (contract nets via contractNet(), rails by their T5 names); T10 binds each port to the root net of its own name, as T10 states — if wrong, port renames in T10.
Ruling: E — the T4 implementer does the part research itself (WebSearch/WebFetch), following the part-researcher agent's conventions as documentation — no nested subagents — cost: slower T4.
Ruling: F — T7 implementer defines concrete types for levelReach/pinSafety and exports them; T8 consumes them — the plan pins the behaviour, not the parameter types — cost: T8 adapts.
Ruling: G — T9's test name governs; RF5 is a stale summary — cost: none.
Ruling: execution record — CLAUDE.md requires a plan's record committed beside the plan; at finish this ledger and the reports are copied into docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/ before the workspace is deleted — the skill default would destroy it — cost: repo size.

## Tasks
Task 1: dispatched (BASE 6e486543, implementer a5f85e5b475800b53, sonnet)
Baseline: tests/stripboard/temp-scratch.test.ts 'every mkdtemp site' fails on schgen-trial/comparator-controls.test.ts — pre-existing, file untouched by this plan; not a regression.
Task 1: minor (deferred): np_thru_hole and mixed tht+smd footprints untested in tests/kicad/footprint-pads.test.ts
Task 1: minor (deferred): footprint-pads.ts:83 positional pad.atoms[1] uncommented
Ruling: withFootprints is strictly exhaustive (every component must be in the map) — the brief says it throws for a component the map leaves without a footprint — cost: a later block whose parts already carry footprints must still list them in its map.
Task 1: complete (commits 6e486543..86b64ef3, review clean)
Task 2: dispatched (BASE 86b64ef3, implementer a1be4cfec1a826cf1, opus)
Task 1: REOPENED — full-suite run found regression: footprint-names sweep fails on Package_SO:No_Such_Footprint in tests/kicad/footprint-pads.test.ts (implementer and reviewer missed it). Fix round 1 dispatched to a5f85e5b475800b53.
Task 1: fix round 1/5 (1 addressed, 0 open — footprint sweep regression; commits 86b64ef3..a8815822)
Task 1: minor (deferred): negative-control footprint ids built by join() are a third exemption idiom beside the sweep's two sanctioned ones
Task 1: complete (commits 6e486543..a8815822, review clean after fix round 1)
Controller practice: run the full suite myself after each task's DONE, before review — the per-task gate missed a suite-level regression once.
Ruling: T2 adds AudioPaths.drivers: readonly Waypoint[] (pins never sharing a net) — one explicit list catches both selector sides joined and both oscillators fitted; T10 must supply it — cost: small T10 addition.
Ruling: T2 paths may not step through a connector-kind component — stops a path crossing a selector header regardless of shunt, or through the Seed socket; path authors must keep paths out of codec ICs by hand — cost: a codec-crossing path would not be caught mechanically.
Ruling: T2 fittedNetwork throws on usbLinks "fitted" (no link pin pairs in the manifest) — both planned configurations use "off"; a loud refusal per the no-fallback rule — cost: a later "links fitted" configuration needs the pin pairs added.
Task 2: minor (deferred): population.ts:311-332 an empty/incomplete drivers list passes silently
Task 2: minor (deferred): population.ts:294-300 rule (b) accepts the same pin twice
Task 2: minor (deferred): bypass-only control asserts only the path name
Task 2: minor (deferred): population.ts:198-202 dead continue after requireOnBoard
Task 2: minor (deferred): population.ts:325 fitted driver on no net skipped without a finding
Ruling: drivers-list completeness is carried into Task 10 — T10's test must assert a driver on each selector's seed-side and codec-side pin and on each oscillator output — the board-level list is where completeness can be judged — cost: if T10 omits it, the two-outputs check is hollow; flagged in the T10 dispatch.
Task 2: complete (commits a8815822..da0b4ce2, review clean)
Task 3: dispatched (BASE da0b4ce2, implementer a7e1e5e84d6bf7006, sonnet)
Task 3: minor (deferred): socket-pads.ts imports PROTOTYPE_RESERVED_NETS from the checker (builder depends on verifier; brief mandates the export location)
Task 3: minor (deferred): socket-pads.ts header comment stale for prototype
Task 3: minor (deferred): two near-duplicate wanted===undefined throws
Task 3: minor (deferred): test uses dynamic import where static would do
Task 3: complete (commits da0b4ce2..cc6a49c6, review clean)
Task 4: dispatched (BASE cc6a49c6, opus)
Ruling: through-hole oscillator — CTS MXO45HSLV-3C-12M288000 is legacy, 0 stock, MOQ 1000: not orderable, so it is recorded as found-but-not-orderable and NOT placed; the board has the SG-210STF only, the oscillator Alternative is dropped from T6/T10, and T6's THT-oscillator exception goes unused — the spec asks only that the builder look — cost: a board-codec build has no THT clock option.
Ruling: TLC2272 ±8 V absolute maximum on an unregulated VA_PROTO — T4 records the margin; T5 must keep VA_PROTO under 16 V with a cited through-hole clamp or regulator; decisions.md states the full design's 18 V input survival is not carried by the op-amp alone — cost: if T5's clamp is wrong, a high adapter kills op-amps.
Ruling: project footprints — new Task 4b, inserted before Task 5: a project footprint library (circuits/h7-seed-prototype/footprints.pretty, with an fp-lib-table if the tooling needs it) holding the RV16AF-41 pot and PJ-057AH DC jack footprints, each drawn from its data-sheet drawing with dimensions cited; footprintPadKinds/isThroughHole resolve project libraries; the footprint-names sweep accepts the project library; tests for each. If a data-sheet drawing can't be fetched, that footprint stays open and T10's through-hole check names it loudly. Plan 2 re-verifies pads against the physical parts — cost: a pad-geometry error reaches layout unless plan 2 catches it.
Ruling: jack ESD diodes stay open (full-design part is OWN-03, an owner decision); T8/T9 dispatches must carry it — cost: prototype jacks unprotected until settled.
Task 4: minor (deferred): G6K 150 % is instantaneous (Note 3), wording
Task 4: minor (deferred): R-78E 2 % minimum load — ripple only, no reliability effect; T5 should not add a dummy load out of habit (carry to T5)
Task 4: minor (deferred): DC-jack open item should record PJ-102AH/PJ-079BH looked at; pot item whether Alpha drawing fetched
Task 4: minor (deferred): no parts/*.json catalog entries; stock/price are dated prose
Task 4: minor (deferred): TN0702 lead-to-pad mapping open for the block (carry to T5/T8)
Task 4: fix round 1/5 (2 addressed, 0 open — oscillator not placed; op-amp margin recorded; commits 2a978af9..28d31d4a)
Task 4: minor (deferred): decisions.md CR-SEED-OPAMP "Why" line softer than zero-margin bullet; oscillator "matches" bullet superseded but left
Task 4: complete (commits cc6a49c6..28d31d4a, review clean after fix round 1; pot/DC-jack footprints moved to Task 4b, ESD open per OWN-03)
Plan amended: 2a978af9 (Task 4b inserted).
Task 4b: dispatched (BASE 28d31d4a, opus)
Carry to T10: population check must be passed PROJECT_FOOTPRINT_LIBRARIES (from T4b) or it throws.
Ruling: RV16AF-41 Ø7.5 and Ø3 holes are panel features (M7 bushing, anti-rotation tab), not board holes — the side view shows the board behind the body, mechanical-and-controls.md:50 puts the board 10.7 below the panel and :298 centres the button land on the pot axis — drop both NPTH pads from the footprint — cost: if wrong, plan 2 layout lacks clearance holes the part needs.
Task 4b: fix round 1/5 (1 addressed, 0 open — pot panel holes dropped; commits 613a4ba8..14f6803d)
Task 4b: minor (deferred): sweep misses a bare-string mistyped nickname (pre-existing for installed libs); shared test tooling defaults to the h7 prototype library map; footprintFilePath should use Object.hasOwn; jack PDF hash not cited
Task 4b: minor (deferred): pot pin order 1-2-3 read from circuit diagram; confirm on a fitted part (carry to T12 bring-up)
Task 4b: complete (commits 28d31d4a..14f6803d, review clean after fix round 1)
Task 5: dispatched (BASE 14f6803d, opus)
Task 5: implementer finished (commit 3d9da59a pushed, report written) but its hand-back was lost when the previous session ended; resumed from ledger + git.
Ruling: 9 V adapter leaves the output op-amp 0.98 dB short of 7.677 Vp-p on guaranteed TLC2272 figures — the prototype's bring-up notes name a 12 V adapter (S-1 allows 9-12 V) for full output level; on 9 V the prototype is full-function, only its top ~1 dB of output swing is not guaranteed — a bench-adapter choice, not a circuit change, so no owner question now; reported to the owner in the next update — cost: if the owner wants 9 V, the op-amp or the stage gain changes.
Carry to T7: keep the full design's 0.4 input divider ahead of the follower. Carry to T7/T8: at most three more TLC2272 duals on VA_PROTO, <= 1 mA per channel, output stage sink <= 500 uA. Carry to T9: LED <= 20 mA each, MIDI loop 8.46 mA, Q_MIDI gate pull-up 22.18 mA; 3.3 V capacitance <= 220 uF total.
Task 5: minor (deferred): tests/draught/draw.test.ts timed out once under full-suite load (passes alone) — watch on later full runs.
Ruling: T5 review minors 1-3 are load-bearing for T7/T8 (allocations they build on, and a bound test that cannot fail), so they join fix round 1 with the Important — VA_PROTO allocation is five TLC2272 duals (counting T8's common output stage), the <= 500 uA sink allocation goes into decisions.md, vaProtoMax computes the tracking case from VIN_9V's max instead of returning a constant — cost: slightly larger fix round.
Task 5: minor (deferred): 0.2 V dropout row used at ~24 mA tracking (say so in the headroom table); no-dummy-load check orientation-specific; 3V3_D scan unit pins only; 9.27 V threshold rounding; C-grade temperature range unrecorded
Ruling: vaProtoMax credits no diode drop (implementer deviation from my instruction) — only maximum drops are published, so subtracting one would understate a maximum; conservative and correct — cost: none.
Task 5: fix round 1/5 (4 addressed, 0 open — dropout quiescent allowance, five-dual allocation, sink allocation recorded, vaProtoMax computed; commits 3d9da59a..6e351f72)
Task 5: minor (deferred): VA_PROTO load "~25 mA" in supplies.ts:50 vs "~29 mA" in decisions.md:568
Controller full-suite run after T5 fix: 3612 pass, 1 fail (pre-existing mkdtemp only).
Task 5: complete (commits 14f6803d..6e351f72, review clean after fix round 1)
Task 6: dispatched (BASE 6e351f72, opus)
Task 6: implementer NEEDS_CONTEXT — my dispatch put the difference amps on 5V_A, contradicting analog.md:138 (U_OUT on VIN_A) and §7.1 (R_G to VMID_x); 5V_A would clip 3.7 dB below the §7.2 level. My dispatch was wrong.
Ruling: T6 difference amps (SMD OPA1688, unfitted) run on VA_PROTO with R_G returned to VMID_PROTO, the prototype's buffered mid-rail (power.ts, U_VMID-style follower through 10 kΩ) — so both outer pins of each output selector sit at exactly the same DC level (Review Focus 1), and the shared node is a low-impedance follower output, not the high-impedance shared node analog.md:150 argues against; the departure from per-channel VMID_x is recorded in decisions.md. The ADC driver stays on 5V_A from the full design's LDO (ldo5v(VIN_9V,"5V_A") + R_5VA) with per-channel VBIAS_x as analog.md §6. T6's test checks the VA_PROTO budget with the board-codec configuration's OPA1688 dual added, using T5's exported budget figures and the 1.5x rule — cost: if the shared follower couples channels audibly on the board-codec build, per-channel VMID followers are added later (SMD, unfitted, cheap).
Carry to T8: common output stage input impedance >= 10 kΩ (OPA1688 0.35 V edge guaranteed only into 10 kΩ).
Carry to T10: U_OUT OPA1688 dual is a sixth VA_PROTO package on the board-codec build only.
Task 6: minor (deferred): VA budget test weak (one tautological expectation); TPS7A4901 dissipation not re-checked at 12.6 V; VMID_PROTO follower allocation not revisited for R_G currents; decisions.md figures in prose not asserted exactly; offset term uses noise gain 2 (conservative, leave it)
Carry to T7: C_AC polarity in the ADC driver (+ toward CODEC_IN_x, VBIAS ~2.51 V other side) assumes the input selector's codec side sits at VMID_PROTO; T7 must hold it there and test it.
Task 6: complete (commits 6e351f72..71d1460e, review clean)
Task 7: dispatched (BASE 71d1460e, opus)
Task 7: implementer DONE_WITH_CONCERNS (893a2db7); review dispatched (opus)
Ruling: T7 levelReach/pinSafety take (LevelPath, trims) instead of (path, network, trimSweep) — Ruling F let T7 define concrete types for T8 — cost: none.
Ruling: T7 Rev7 DC hazard — add a through-hole series coupling capacitor between each Seed-side input level stage and SEED_AUDIO_IN_x, so our VMID_PROTO never reaches the Seed's pin whatever Rev7's unpublished network is; pinSafety then uses the Seed's own bias; bring-up adds the unpowered DC-resistance measurement pin 16/17 to codec input before a Rev7 is seated — a safety change the unknown network forces — cost: one cap per channel and a low-frequency corner to keep below 20 Hz with the Seed's input impedance bounds.
Ruling: T7 overdrive into the Seed codec pin — accept with a computed bound: a test computes worst-case pin current through R_S with the stage at its rails, the figure is recorded in decisions.md as unrated by the WM8731/PCM3060 data sheets, and bring-up says trims start at minimum and the input is not overdriven; reported to the owner — cost: a Seed codec input could be stressed by sustained gross overdrive.
Task 7: minor (deferred): op-amp budget test circular; output-current test AC-only (~0.87 mA with DC, under 1 mA); WM8731 source should note third-party mirror, not cross-checked to current revision; Rev5 AVDD nominal vs Rev7 low bound; Rev5 2.2 µF cap rating unknown and ~0.5 V power-up transient; node T parasitic passband re-check deferred; selector DC test uses ?? fallback
Task 7: fix round 1/5 (4 addressed, 0 open — C1 stocked, 22M Vishay with data sheet, Seed-input coupling cap + 1M bleed, overdrive bound with R_S 2.2k; commits 893a2db7..7f25e3a6)
Task 7: minor (deferred): swing test only on Rev5 load (Rev7 7k needs 4.91 Vp-p vs 6.81 guaranteed); no stability note for in-loop R_S with stray C (~3.6 MHz pole at 20 pF); C1 25 V rating DC-only with no jack ESD clamp; Rev7 overdrive 5.73 mA with Seed unpowered (under 10 mA); Rev7 bleed-pull arithmetic in prose only
Task 7: complete (commits 71d1460e..7f25e3a6, review clean after fix round 1)
Ruling: T8 Seed output side gets the mirror of T7's coupling — a bipolar series cap at the input of each Seed-side output level stage so our bias never reaches Seed pins 18/19, whatever Rev7's output network — same unknown-network reason as T7 — cost: one cap per channel.
Task 8: dispatched (BASE 7f25e3a6, opus)
Task 8: implementer DONE_WITH_CONCERNS (ca7b26c4, 46c50a24); review dispatched (opus)
Ruling: T8 follower added in the common output stage (AC-coupled, biased 0.421 VA_PROTO) accepted — without it the passive network + jack loads the stage at 9.19 kΩ, under the OPA1688's 10 kΩ; non-inverting; listed for the owner as overridable — cost: one dual already in the allocation.
Ruling: T8 relay drive short above ~70 °C coil temperature accepted for a bench prototype, recorded — cost: relays may not pull in in a very hot enclosure.
Ruling: T8 TN0702 pads 1 S / 2 G / 3 D consistent with the data sheet outline; settled at bring-up by a diode test before fitting — cost: a swapped part if wrong, caught on the bench.
Ruling: polarity — each path inverts twice (input once, output once), so the firmware passes samples unnegated on both paths — cost: none.
Task 8: fix round 1 dispatched (pop bound computed for this board; flyback breakdown at matching temperature).
Task 8: fix round 1/5 (2 addressed, 0 open — this board's power-down step computed; flyback breakdown at -40 °C; commits 46c50a24..a862ad75)
Task 8: minor (deferred): pop test hardcodes 0.0015 instead of TLC2272.vioMax; flyback 0.45 V cold margin thin, rests on typical curve read 0.925; test pins the constant not the reading
Task 8: complete (commits 7f25e3a6..a862ad75, review clean after fix round 1)
Task 9: dispatched (BASE a862ad75, opus)
Task 9: implementer DONE_WITH_CONCERNS (9727913d); review dispatched (opus)
Ruling: T9 MIDI buffer on V_MIDI kept (it removes the pin-38 back-feed); the new back-feed (Seed powered by ST-Link/USB with the board off: TX high into the unpowered HC125's input clamp, feeding 3V3_PROTO) is bounded by a series resistor TX→1OE sized against VIL and the HC125's ±20 mA clamp limit, and recorded — cost: one resistor.
Ruling: T9 C_SHLD switched to the Vishay Z5U 2000 VDC 4700 pF (12.0 mm) on the installed C_Disc_D12.5mm footprint, if orderable; else a project footprint — Z5U's capacitance drift is irrelevant for a shield bleed — cost: none.
Carry to T10: put the usb_links cross-shunt hazard and pin 11 USB_EN_N note where the builder sees them (page note / bring-up); T10's board test runs the 64 control-fit combinations in each configuration.
Task 9: minor (deferred): no floor on MIDI OUT loop current; HC125 interpolated VIH/VOL at 3.3 V for bring-up; run-on sentence decisions.md:1196
Task 9: fix round 1/5 (3 addressed, 0 open — R_TXS bounds back-feed, C_SHLD 12 mm Z5U, negative control drives trace; commits 9727913d..26e31cbf)
Task 9: minor (deferred): decisions.md:1229 R_TXPU 0.19 mA now 0.18 mA (conservative)
Controller full-suite run after T9: 3847 pass, 1 fail (pre-existing mkdtemp only); verify.sh 17 PASS.
Task 9: complete (commits a862ad75..26e31cbf, review clean after fix round 1)
Task 10: dispatched (BASE 26e31cbf, opus)
Task 10: implementer DONE_WITH_CONCERNS (d7ce48db, ff358db1). Controller full-suite run: 3878 pass, 1 fail (pre-existing only).
Ruling: board-codec build's U_ISO_M and C_ISO_M on 3V3_D (Seed pin 38) accepted — the contract designs the SAI buffer's module side onto 3V3_D (module-interface.json:210, U_ISO_M on 3V3_D), and the load is the buffer's supply current plus decoupling; "nothing on pin 38" is stated for seed-default only, and board-codec's designed load is recorded — cost: a small unrated load on the Seed's 3V3 in the board-codec build.
Ruling: drawingPages() refusal (190 of 299 parts without a KiCad symbol; TLC2272/MCP6002 need symbolPins; MIDI TRS pins unnumbered; SN74HC125N single-unit vs multi-unit stock symbol) — new Task 10b inserted before Task 11: assign a verified stock KiCad symbol to every part, with pin maps, and make drawingPages() lower all pages; the test.failing becomes a passing test — the plan gave no task this work — cost: one more task.
Ruling: T10 drivers test asserts each OUTPUT selector's pin-1/pin-3 drivers and each INPUT selector's centre driver — input selectors' pins 1 and 3 feed R_LIN and C_AC and have no driver, so my literal instruction could not be met truthfully; recorded in CR-SEED-BOARD — cost: none.
Task 10: minor (deferred): drivers completeness loop not exercised against a deficient list; designator letter fallback "J" instead of refusal; projectLibraries default {}; feedback parts off the chains by design (stage gain not path-checked)
Task 10: minor (carried to T10b): test.failing comment and decisions.md "Open: symbols" should name Task 10b
Task 10: complete (commits 26e31cbf..ff358db1, review clean)
Task 10b: dispatched (BASE 60840b49, opus)
Task 10b: implementer DONE_WITH_CONCERNS (069a90b6); review dispatched (opus)
Task 10b: minor (deferred): unit-placement test counts single-pin port nets copperhead drops; stand-in symbols' datasheet links point at the stand-in part; fixture departure (component-id.pin not REF.PIN) needs one sentence in CR-SEED-SYMBOLS; TN0702 citation should say it combines p.1 photo with p.5 numbering; panel.ts:32 comment says AO3400A; MCP6002, LP0701, G6K NC/NO side not re-checked
Task 10b: complete (commits 60840b49..069a90b6, review clean)
Task 11: phase A (draft + repair 13 pages, no verdicts) dispatched (BASE 069a90b6, opus). Phase B: controller sends each page to the owner, render first, question only; verdicts recorded verbatim.
Task 11: phase A DONE_WITH_CONCERNS (069a90b6..03fd096a, 11 commits). Concerns: audio_out crossings 1->5; panel/io bottom outside group rect; codec page carries CR-PEDAL-POPULATION note; two heredocs with '#'. Review dispatched (opus) -> task-11-review.md. Phase B waits on review (a page changed after review would void a verdict bound to its sha256).
Task 11 review: spec PASS, quality APPROVED; 0C/1I/3M (task-11-review.md).
Ruling: codec page keeps the pedal's CR-PEDAL-POPULATION note (no sheet change); bind it in this board's PAGE_NOTES with a test and record in docs/h7-seed-prototype/decisions.md that the codec blocks are the pedal's, included unchanged, so the note travels with them and cites docs/h7-platform/decisions.md — the note is true of this model and changing the sheet would void its sha256 binding — if wrong, the owner sees pedal history on the codec page and can say so in that page's verdict; dropping it is a one-page redraft.
Fix round 1 (sonnet): PAGE_NOTES binding + test, decisions.md entry, round-trip test comment order (line 108), root blank sha256 into RECORD.md. No .kicad_sch byte may change. Heredoc breach: recorded, no remedy needed (no artifact affected).
Phase B started in parallel: fix round touches no sheet, so verdicts bind to current sha256s.
Verdict, power.kicad_sch: owner said "approved" (verbatim). To write into RECORD.md and docs/schematic/verdicts.md after fix round 1 lands.
Fix round 1: cee09b34; controller re-review of diff inline (5 files, 29 lines): all four findings addressed, no sheet byte changed. Codec note lines now in NOTES for Task 12 — accepted. layout.py:119 stale comment parked (replay input; not worth touching).
Task 11 phase A complete (069a90b6..cee09b34). Phase B in progress: power approved; seed sent.
Verdict, seed.kicad_sch: owner said "approved" (verbatim).
Owner asked (before bypass verdict): "explain again why we need a relay instead of a simple switch" — answered from OWN-01 / bypass-relay.md.
Verdict, bypass.kicad_sch: owner said "ok, good. approved" (verbatim).
Verdict, audio_in.kicad_sch: owner said "approved" (verbatim).
Verdict, audio_out.kicad_sch: owner said "approved" (verbatim).
Verdict, codec.kicad_sch: owner said "approved" (verbatim).
Verdict, codec_sup.kicad_sch: owner said "approved" (verbatim).
Verdict, sai_iso.kicad_sch: owner said "approved" (verbatim).
Verdict, adc_drv.kicad_sch: owner said "approved" (verbatim).
Verdict, supply.kicad_sch: owner said "approved" (verbatim).
Verdict, diff.kicad_sch: owner said "approved" (verbatim).
Verdict, panel.kicad_sch: owner said "approved" (verbatim).
Verdict, io.kicad_sch: owner said "approved" (verbatim). Root sheet sent next (every drawing is shown).
Verdict, root h7-seed-prototype.kicad_sch: owner said "approved" (verbatim).
Verdicts committed: 8567b7f7. Task 11: complete (069a90b6..8567b7f7); all 14 sheets approved.
Task 12: dispatched (BASE 8567b7f7, opus); carried list at task-12-carried.md.
Task 12: DONE_WITH_CONCERNS (8567b7f7..080b73d8). Concerns 2-4 are errors in my carried list (70 C coil not ambient; oscillation item sources; MIDI floor already closed in T9) — implementer followed the sources, accepted. Concern 1: no trimmer position in the model; doc states targets and travel ranges — accepted. Review dispatched (opus).
Task 12 review: spec PASS, quality CHANGES NEEDED; 0C/1I/8M (I1: bolded 26 V input rule; Seed VIN 17 V and S-1 9-12 V must lead). Fix round 1: implementer resumed with all nine.
Task 12 fix round 1: 6448e515. Rulings: (a) CR-SEED-BENCH-9V — board follows R-50's 9 V-first order — measurement cheap, Seed switch-on unbounded — cost one adapter swap; recorded in decisions.md. (b) pinSafety reports first failing corner not worst — parked for final review (doc says 'or lower'). (c) 70 C (power.md:448) and R_S stability stay as cited in bring-up.md, no new ruling — sources exist.
Task 12 re-review 1: all nine addressed; 1 new Minor (bring-up.md:51 stale 'no ruling'), fixed by controller to cite CR-SEED-BENCH-9V. Task 12: complete.
Final whole-branch review dispatched (opus, 6e486543..3353254a) -> final-review.md.
Final review: fixes needed; 0C/1I/5M. I1 = parked pinSafety first-corner item promoted (Rev7 pin -1.06 V not -0.66 V). One fix dispatch (opus) for I1+M1-M5 -> final-fix-report.md.
Final fix round: 3353254a..412e1e19 (fdbdbdd3 I1, cec2b3af M2+M5, a0c17842 M4, 7b2f89ff M3 pin21 + CR-SEED-PIN21-LOAD, 412e1e19 M1). Scoped re-review dispatched (opus) -> final-rereview.md.
Final re-review: all six addressed; 0C/0I/4M.
Ruling: N2+N3 fixed by controller — bring-up 7.2 is now one record-only reading with the Seed seated (no unsourced threshold, no mismatched supply routes); decisions.md CR-SEED-PIN21-LOAD settlement line matched — cost: none.
Ruling: N1 parked — pin21.ts peak takes max not sum of charging currents; same result today (U_EXP unit B idle) — cost if wrong: a later use of unit B undercounts peak; noted for plan 2.
Ruling: N4 parked — regex limit test fails loudly on change or reorder; structural read and maxTransientS comparison are refinements — cost: copied limits could drift, caught by the test.
Final review complete. Workspace copied to execution dir.
Amended: N1 fixed by controller instead of parked (pin21.ts sums per-unit charging terms; 9.39 mA unchanged, tests green). Final suite: 3916 pass / 1 allowed fail; verify.sh 17 PASS.
