# SDD ledger — plan: docs/superpowers/plans/2026-12-25-bom-every-board.md

Spec: docs/superpowers/specs/2026-12-25-bom-every-board-design.md (owner "approved" 2026-12-25), extending
docs/superpowers/specs/2026-09-30-bom-design.md. Execution: subagent-driven (owner: "yes. use sub agents").
Plan commit 10d1fad8.

## Pre-flight scan

| Tasks | Shared file / interface | Found |
| --- | --- | --- |
| 1 | own text | Diode rating "requiredCapacitorVolts' rail figure, unrounded" is awkward wording; TO-92 for kind ic: existing to92 reads PIN_NUMBERS["bjt"] |
| 2 | own text | consistent |
| 3 | own text | consistent |
| 4 | own text | "make/bom-set.mk gives a set directory make bom and nothing else" |
| 5 | own text | "the check hook (checkBoardBom, and a set equivalent)" |
| 6 | own text | extras name catalog ids that exist only after Task 7: Step 4 already expects exit 1 |
| 7, 8 | own text | consistent |
| 1-2 | needs.ts rating inputs (highestRailVolts) vs conditions | no conflict: Task 2 leaves highestRailVolts as is |
| 3-4 | bulk.ts buyItems (exclusions not bought) vs set summation of bought items | consistent |
| 4-5 | make/bom-set.mk; run-set.ts | CONFLICT: Task 4 says bom-set.mk has bom and nothing else, Task 5 needs a set check |
| 4-6 | bom-set.json shape | consistent |
| 2-6 | bomConditions path, PartBound | consistent |
| 6-7 | unchosen list | consistent |
| 5-8 | upload files, check | consistent with ruling below |
| all | freeze guard | circuits/h7-seed-stack/bom/ is outside ':(glob)circuits/h7-seed-stack/*.ts' (top level only); verify at Task 6 with freeze-check.sh |

- Ruling: a diode's required reverse voltage is the board's highest rail magnitude in volts, not rounded to a capacitor series — the plan's intent; "unrounded" says it — cost if wrong: a rule constant.
- Ruling: a TO-92 part of kind ic gets its pin order from PIN_NUMBERS for its own kind when declared, else refuses naming what to add, as the bjt rule does — refuse rather than guess — cost if wrong: one refusal message.
- Ruling: Task 5 adds `check` to make/bom-set.mk; Task 4's "nothing else" means no layout or pcb verbs — Task 5 needs a set check for Review Focus 5 — cost if wrong: one make target.
- Task 1: dispatched (BASE 10d1fad8)
  implementer a884dbfa2f66e1dda (opus)
- Task 1: implementer DONE_WITH_CONCERNS, commit 3fdd7567 (claims focused 46 pass, bom 252, unit 4569/6/3 baseline). Scope: render.ts/run.ts for nothing-to-buy, two header catalog entries gained package/rows, needs.ts split to line-input.ts + switch-contacts.ts.
- Ruling: TO-92 of non-bjt kind is matched on specs.type, no pinout compared (overrides pre-flight ruling) — its pin assignment is fixed by the order code the model names; the frozen io/bypass modules declare no PIN_NUMBERS[ic] and pins are named 1/2/3 anyway — cost if wrong: a substitute with another pinout, prevented since type must equal model mpn.
- Ruling: a diode whose part.symbol is a D_Zener symbol has no rail reverse-voltage rule; matched on type (zener voltage is in the type) — a zener conducts in reverse by design — cost if wrong: one rule.
- Ruling: test-loop line key drops the net label — a label is not a purchase fact — cost if wrong: none.
- Parked: jack under switch rule (concern 4), relay coil voltage not derived (concern 5): not on the six boards; controls board will raise jacks.
- Task 1: fix round 0 (pre-review) sent for concerns 1-3 to a884dbfa2f66e1dda
- Task 1: fix round 0 committed 077f2fea (claims 257 pass, unit 4575/6/2). Review next.
- Task 1: reviewer a899d35e75610575f (opus) on review-10d1fad8..077f2fea.diff
- Task 1: review ✅ spec, Changes requested: 0 C / 2 I / 6 M (task-1-review.md). Round 1 sent: I1 polarity on radial-capacitor fit; I2 require part.mpn for kind ic.
- Task 1: minor (deferred): M1 Jack_ module pattern beyond brief
- Task 1: minor (deferred): M2 footprints.ts comment names a project library (h7_seed_stack) in tools/
- Task 1: minor (deferred): M3 to92PinOrder const kind = bjt indirection
- Task 1: minor (deferred): M4 minVolts from first grouped input; zener and plain diode with same mpn+footprint group order-dependently
- Task 1: minor (deferred): M5 module comment overstates 'one manufacturer's own body'
- Task 1: minor (deferred): M6 named zener symbols (1N47xx, BZX84) keep rail rule; say so in diodeInput comment
- Task 1: cannot-verify resolved by controller: bypass 1N5242B parts are on Device:D_Zener (scratch probe); other diodes on Diode:1N5819/BAT43/1N4148 keep the rail rule.
- Task 1: round 1 committed fc6b434b (claims 261 pass, unit 4578/6/3). Re-reviewer accc25d4c3f1693c9 (sonnet) on review-077f2fea..fc6b434b.diff
- Task 1: fix round 1/5 (2 addressed, 0 open; commits 077f2fea..fc6b434b)
- Task 1: minor (deferred): Vishay evidence note cites revision 11-Dec-2026 against Rev. 05-Sep-2025 elsewhere in the same entry
- Task 1: minor (deferred): an ic with only part.value (no mpn) now refuses — behaviour change, intended by I2
- Task 1: complete (commits 10d1fad8..fc6b434b, review clean after 1 round, 8 minors deferred)
- Task 2: dispatched (BASE fc6b434b)
  implementer ae5f6823c4c84b442 (opus)
- Task 2: implementer DONE_WITH_CONCERNS, commit 16b5ed15 (claims focused 80/0, unit 4597/6/3). Concern 1 (refuse when both a bomConditions module and the circuit export one) checked: no stack circuit module exports bomConditions; the refusal is the 'one place per fact' rule, accepted. Concern 2: pots carry no minWatts, as the parts-list design already holds (trimmer fit has no watts). Concern 3: a volts bound above the rail is conservative (higher figure); dual-gang pots not on the six boards — deferred minor.
- Task 2: minor (deferred): dual-gang pot gets one bound and one rheostat test across all units
- Task 2: reviewer a5c21fbfed70e3d9f (opus) on review-fc6b434b..16b5ed15.diff
- Task 2: review ✅ spec, Changes requested: 0 C / 1 I / 5 M. Round 1 sent: I1 rheostat with an NC end.
- Task 2: minor (deferred): pot figure checked against resistor ratedWatts, not carried to the pot's line; record beside the code
- Task 2: minor (deferred): divider-wired pot volts rule assumes negligible wiper current; say so in module doc
- Task 2: minor (deferred): no test for a pot bound exceeding ratedWatts
- Task 2: minor (deferred): a bound with an unknown extra key is accepted
- Task 2: minor (deferred): rail-bound refusals name only the conditions module even when the fault is in the circuit
- Task 2: round 1 committed 890a3de4 (claims rail-bound 23/0, unit 4599/6/3). Side effect (pot ends read from kind names ccw/cw) checked: lib/model/kinds.ts:36 declares potentiometer pins ccw, wiper, cw — safe direction. Re-review dispatched (sonnet).
- Task 2: fix round 1/5 (1 addressed, 0 open; commits 16b5ed15..890a3de4). unitPins export verified at lib/model/kinds.ts:104.
- Task 2: minor (deferred): one over-long comment line in rail-bound.ts
- Task 2: minor (deferred): pot with both ends on one net and wiper elsewhere not detected as able to reach 0 ohms (out of scope of the fix; rare wiring)
- Task 2: complete (commits fc6b434b..890a3de4, review clean after 1 round)
- Task 3: dispatched (BASE 890a3de4)
  implementer a7b79eedde2068803 (sonnet)
- Task 3: implementer DONE_WITH_CONCERNS, commit b945b845 (claims bom 277/0, unit 4607/6/3). Concern (pt2399-core make bom exits 1, 12 unchosen) checked by controller in a temp worktree at 10d1fad8: same 12 unchosen before this plan; pre-existing, not a regression.
- Task 3: reviewer a33451f31b2d70e3f (sonnet) on review-890a3de4..b945b845.diff
- Task 3: review ✅ spec, Approved, 0 C / 0 I / 5 M.
- Task 3: minor (deferred): dead '?.why ?? ""' fallback in render.ts renderNotBoughtHere (no-fallbacks rule)
- Task 3: minor (deferred): stale excluded key skipped silently in render (report flags it as removed)
- Task 3: minor (deferred): parseBoardBom doc comment long line
- Task 3: minor (deferred): render test does not assert excluded line absent from Totals
- Task 3: complete (commits 890a3de4..b945b845, review clean)
- Task 4: dispatched (BASE b945b845)
  implementer a858f28922ca0bc3a (opus)
- Ruling: shrinkage applies once to a set's summed need, not per member — one spare margin per order is what the design's rule means for one purchase — cost if wrong: a few spare parts.
- Ruling: a set's BOM.md lists members' excluded and nothing-to-buy designators by board — Review Focus 1 at set level — cost if wrong: a longer file.
- Task 4: implementer DONE_WITH_CONCERNS, commit 30237b83 (claims unit 4627/6/3; two committed BOM.md byte-identical). Concerns accepted: run-mode purchasing in a set must say boards 1 (else double multiply); mixed spares folded with margin on spares share, one rounding; extra 'Not chosen' section (needed so an incomplete member's lines are visible); make test in its own file.
- Task 4: reviewer a0b0861fe431eaad6 (opus) on review-b945b845..30237b83.diff
- Task 4: review ✅ spec, Approved, 0 C / 0 I / 5 M. Cannot-verify resolved by controller: regenerated pt2399-core and transistor-preamp-staged BOM.md, git shows no change.
- Task 4: minor (deferred, relevant before Task 8): a member extra naming an unknown catalog id appears nowhere in the set's BOM.md (member still named incomplete)
- Task 4: minor (deferred, relevant before Task 8): a complete set prints no stale-price warnings
- Task 4: minor (deferred): CLI checks perfboard.json on the real fs but bom-set.json on the injected one; that refusal untested
- Task 4: minor (deferred): members with the same directory name under different parents share a sheet name
- Task 4: minor (deferred): 'sets multiplies the need' run test does not check exit code
- Task 4: complete (commits b945b845..30237b83, review clean)
- Task 5: dispatched (BASE 30237b83)
  implementer a902a012b82b281fe (opus)
- Ruling: an entry with two sources at the same supplier refuses in the upload rather than picking — refuse rather than guess — cost if wrong: one catalog edit.
- Ruling: a supplier file is written only when an item has a source there; boards without such sources write none and BOM.md says so — no empty files — cost if wrong: none.
- Task 5: implementer NEEDS_CONTEXT: neither supplier documents a fixed upload header; both map columns on upload (Digi-Key myLists page 2026-12-25; Mouser help blocked to automation, snippets say mapping).
- Ruling: upload CSVs use the column names third-party reports give for Digi-Key's mapper and plain matching names for Mouser, provenance stated honestly in upload.ts, BOM.md tells the reader to check the mapping screen — both sites map columns, so the criterion is an unambiguous CSV the upload reads — cost if wrong: the owner maps columns by hand once; the owner is told to check on first upload (Task 8).
- Task 5: implementer DONE_WITH_CONCERNS, commit c7a8fc87 (claims unit 4638/6/3, 313 bom+cli). Concerns: headers unconfirmed until a real upload (tell owner, Task 8); Digi-Key label prints ~48 chars of customer ref, not truncated (right: no silent drop); empty mpn cell possible (no current entry) — reviewer to judge; no repo-wide check runs sets (make -C set check) — note for Task 8; bom --check on a board refuses and points to make check.
- Task 5: reviewer a0e5eae2449e248f1 (opus) on review-30237b83..c7a8fc87.diff
- Task 5: review ✅ spec, Changes requested: 0 C / 2 I / 6 M. Round 1 sent: I1 partial order files; I2 per-supplier quantity test.
- Ruling: upload files are written only for a complete board or set; an incomplete one writes none, removes stale ones, and BOM.md and make bom say why — an upload file is uploaded without reading BOM.md, so a partial order must not exist as one — cost if wrong: owner waits for a complete list to get files.
- Task 5: minor (deferred): empty mpn cell (mpn ?? "") uncommented/untested; no current entry lacks mpn (reviewer scanned 35 parts)
- Task 5: minor (deferred): set check not run by any repo-wide check
- Task 5: minor (deferred): items and buy plan computed twice
- Task 5: minor (deferred): stale comment in render.ts
- Task 5: minor (deferred): blank line printed on failed set check
- Task 5: minor (deferred): unclear unknown-flag message
- Task 5: round 1 committed 58fcf7fe (claims unit 4641/6/3, 316 bom+cli; pt2399-core upload files removed). Re-review next.
- Task 5: fix round 1/5 (2 addressed, 0 open; commits c7a8fc87..58fcf7fe); 2 cosmetic minors in fix diff deferred (task-5-rereview.md)
- Task 5: complete (commits 30237b83..58fcf7fe, review clean after 1 round)
- Pre-Task 6 check: freeze-check.sh guards circuits/h7-seed-bench, drafted/h7-seed-bench, circuits/h7-seed-prototype, drafted/h7-seed-prototype; the second guard the stack top-level *.ts, drawing/, footprints.pretty, .kicad_sch. circuits/h7-seed-stack/bom/ and boards/ are outside both.
- Task 6: dispatched (BASE 58fcf7fe)
  implementer a80c1407261872067 (opus)
- Ruling: every Task 6 bound shows its arithmetic from the circuit and takes the worst case where judgement is needed; a part over 1/4 W stops the task for the owner — the bound is a claim a reviewer checks, not a pass switch — cost if wrong: a review round.
- Ruling: DIP socket extras use ids following parts/socket-dip16-open-frame-tin-7.62mm (e.g. socket-dip8-open-frame-tin-7.62mm); unknown until Task 7 creates them — cost if wrong: renaming ids.
- Task 6: implementer DONE_WITH_CONCERNS, commit 8793e932 (23 bounds, max 0.178 W after doubling, RA 130R MIDI; unit at baseline). Concerns: audio-out R35/R43 100R bounded at 30 mA by judgement (TI gives typical 15 mA only); MIDI IN 220R assumes a standard transmitter; a pcb board's make check never runs the BOM check (Review Focus 5).
- Task 6: reviewer a89d061fcff49efdf (opus) on review-58fcf7fe..8793e932.diff
- Task 6: review spec ✅ structure, Changes requested: 1 C / 1 I / 5 M. C1: TLC2272 abs-max output ±50 mA puts audio-out R35/R43 100R at 0.25 W (0.5 W after doubling) — over 1/4 W, goes to the owner per ruling. I1: io_r_rc ignores MIDI OUT patched into another transmitter (~0.29 W before doubling).
- Ruling: pcb boards' make check runs the BOM check for a board with bom.json — Review Focus 5; Task 8 step 2 would otherwise be vacuous — cost if wrong: one make prerequisite.
- Task 6: fix round 1 sent to a80c1407261872067: I1 honest bound (owner if over), C1 basis text corrected without changing its value, pcb make check runs BOM check.
- Task 6: minor (deferred): VBUS 5.5 V vs platform docs 5.555 V
- Task 6: minor (deferred): 16 V capacitor rule understates stress on jack-side capacitors (external signals)
- Task 6: minor (deferred): raBound returns an inline type instead of PartBound
- Task 6: minor (deferred): 130R figure uses nominal resistance while link currents use -1%
- Task 6: round 1 committed 40623c53. R127 io_r_rc 10R: MIDI out-to-out mis-patch with ideal remote buffer, 3.465/20 = 173 mA, 0.300 W, 0.600 W doubled — over, io board and set now refuse (correct). R35/R43 text corrected, value 30 mA left for owner (abs-max 50 mA gives 0.5 W doubled). R120 now at Seed 3.6 V max (0.013 W). pcb make check runs bom --check (pcb-bom). Controller verified TLC2272 SLOS190H abs-max IO ±50 mA, short duration unlimited (ti.com datasheet, pdftotext).
- Task 6: fix round 1/5 (3 addressed, 0 open; commits 8793e932..40623c53); 2 minors in fix diff deferred (long comment in make/perfboard.mk; duplicate check on perfboard boards)
- Task 6: complete (commits 58fcf7fe..40623c53), with C1 (R35/R43) and I1 (R127) put to the owner 2026-12-25: 0.6 W parts or keep 1/4 W on judgement. io board and set refuse until answered.
- Task 7: started while the owner decides R35/R43 and R127 (those two lines held back). Ruling: research runs as 5 parallel part-researcher batches by part family that write only parts/ files and a mapping file, no bom.json edits, no commits; one integration implementer writes bom.json, runs make bom, commits — parallel agents editing shared bom.json or the index would collide — cost if wrong: a re-run of a batch.
- Task 7: research batches dispatched (sonnet, part-researcher): R1 a7b4d00c3c9deecc6, R2 a3f45b842d954fbe6, C a362cd3cf0f1c0219, A a2ba6c267f82efeb5, K a31557378a225b4d1. Held back: 10R io R127, 100R audio-out R35/R43 (owner).
- Task 7: batch R2 done: 12 new entries, both suppliers, no substitutes (10M is Vishay VR25, low stock). Mouser rate-limited when batches overlap.
- Task 7: batch R1 done: 10 new, 3 reused (1K, 15K, 100K) with parts refresh changing their Mouser breaks and dates — integration must regenerate any committed board using them (transistor-preamp-staged) so its check stays clean. 1M5 out of stock at Mouser today.
- Task 7: batch C done: 3 reused, 5 new fitting, 4 new MISFIT (model parts vs footprint): C315C101 and C320C111/C326C161 lead spacing 2.54 vs 2.50 (C320/C326 also body 5.08 vs 5.0); FG16C0G1H473 body 5.5 vs 5.0 (audio-in C10, C15). UPJ1V220MDD Mouser only; S472M 0 stock at Mouser.
- Task 7: controller measured audio-in courtyard gaps (scratch neighbours script on runs/8 board): C9/C10/C14/C15 have >=2.5 mm to the nearest courtyard along the lead axis and >=3.5 mm across; C16 (C320, +0.04 mm per side) 0.97 mm to C20. The 4 misfit parts physically fit the approved layout.
- Ruling: fit treats lead spacing within 0.05 mm as equal (2.54 and 2.50 are both the 0.1 inch pitch; KiCad names metric) — a general rule with a test — cost if wrong: none at 0.04 mm.
- Ruling: a body larger than the footprint's D is accepted only through a per-line allowance in bom.json naming the measured clearance on the board's layout, shown in BOM.md — the body rule protects neighbour clearance, which is measurable per board — cost if wrong: a wrong measurement, caught in review.
- Task 7a (tool): dispatched to implement both rulings before integration.
- Task 7: batch K done: 6 new, 1 reused (pin-header-3position, refreshed), 3 TE 1-2199298 ladder-frame tin sockets (~0.27 USD). Mill-Max 801-43-020 Mouser only (Digi-Key 0 stock, no price). Several specs rest on supplier parameters, stated in evidence.
  Task 7a implementer a8cddd77f4fb1da28 (opus)
- Task 7: batch A done: 13 new entries, both suppliers, no substitutes. LM2940CT-12/NOPB 0 stock at Mouser and Digi-Key 2026-12-25 (owner to know). G6K now Aratas brand, Digi-Key Z2658-ND. TN0702 pinout not in specs (not compared). Appended one dated lesson to docs/parts/sourcing-notes.md (beyond brief rule 1, harmless; integration commits it).
- Task 7a: DONE, commit 20cb22df (bom 327/0; unit 4659/6/6 = 3 known + 3 from uncommitted research entries: VR25 10M/22M no divergence record, 0R jumper fails an MFR-25 check — integration to resolve). Allowance on an excluded line accepted (minor).
- Task 7: the 3 unit failures from new entries come from tests/kicad/lead-span-parts.test.ts (catalog DIN0207 resistors must be a recorded maker or in DIVERGENT with reason): VR25 (Vishay) and ZOR-25 need records — integration step.
  Task 7a reviewer abe0b2ebdc4f4ef0c (sonnet)
- Task 7a: review ✅ spec, Approved, 0 C / 0 I / 4 M (task-7a-review.md): checkAllowances runs twice; allowance on excluded line accepted and rendered; others in file. Task 7a complete (40623c53..20cb22df).
- Task 7: integration dispatched (BASE 20cb22df)
  integration implementer a38263727a2d5e1bb (opus): mappings to bom.json, allowances measured by committed script, lead-span DIVERGENT records, preamp regen, commit.
- Task 7: integration DONE_WITH_CONCERNS, commits e7630d10, edafcef6. power, seed, bypass complete with upload files (seed Mouser only); audio-out only the held 100R line; io written, unverified until owner (scratch deriveNeeds/compareBom: only R127 unchosen, nothing unmet). Allowances: C320 0.219 mm (C16 to TP17), C326 1.315 mm (C17 to R12). C315 fits. Lead-span test: per-maker records by mpn prefix, ZOR-25 and VR25 added. Unit 4662/6/3.
- Task 7: OPEN: audio-in 47nF FG16C0G1H473JNT00 (C10, C15) left unchosen: pads 3.5 mm apart, body 3.5 mm thick (Digi-Key figure), the two bodies touch. Researcher dispatched for a C0G 47nF on 2.5 mm pitch with body <= 5.0 mm wide and thin enough to clear; then owner if none.
- Task 7: minor (deferred): ZOR-25 entry records nominal 2.3 mm diameter; worst case 2.6 mm vs footprint 2.5
- Task 7: minor (deferred, Task 8): stale prices on ceramic-100nf, electrolytic-10uf, 22uf Mouser — refresh before hand-off
- Task 7: reviewer aa11d00597a5f34ca (opus) on review-20cb22df..edafcef6.diff; 47nF substitute researcher a6c914eaab7897828 (sonnet, findings only).
- Task 7: 47nF finding: TDK dims unreachable; substitute KEMET C315C473J3G5TA (47 nF C0G 5% 25 V, 2.54 pitch, 3.81 x 2.54 mm max, ~0.96 mm gap), Mouser 80-C315C473J3G5TA stock 216 0.74 USD; Digi-Key 0 stock. Put to owner with the resistor question.
- Task 7: review ✅ spec, Approved, 0 C / 1 I / 8 M (task-7-review.md). Important: LM2940CT-12/NOPB 0 stock at both on 2026-12-25 yet on power upload files — owner to know (researching alternatives). Reviewer re-ran the allowance script: figures reproduce; layout sha matches LAYOUT-APPROVAL.md.
- Task 7: minor (fix in Task 8): C315/C320/C326 catalog why text still says fit reports misfits now resolved
- Task 7: minor (deferred): VR25 'metal glaze' vs 'metal film'; script float equality; allowance names file by path not sha; lead-span.ts comment 'nine Yageo files'; stock flag uneven on expensive ceramics; Mill-Max evidence from a Digi-Key Value-Add listing; ZOR-25 nominal diameter
- Task 7: complete for research and integration (commits 20cb22df..edafcef6); open for the owner: R35/R43/R127 rating, C10/C15 substitute KEMET C315C473J3G5TA, LM2940CT-12 stock.

Owner ruling G381 (ce6cb0bc): 0.6 W parts on R35/R43/R127.
Task 7b: complete (commits ce6cb0bc..111588d1, review clean). Added PartBound.rated. R127 is 1 W CPF1 (need 0.60031 W); 5% PR01 offered to owner.
Deferred minors (7b): min 0.6 W display hides 0.60031; rated already covered by board accepted silently; rated on pots untested.
Open owner questions: KEMET 47nF for C10/C15; LM2940CT-12 substitution (recommended yes to both).
Task 7c: complete (commits 899540c8..353555a1, review clean). substitutions field; set complete. DK 189.33/58, Mouser 212.53/61.
Ruling: keep TDK FG16 catalog entry - it records why the model's own part misfits and a committed measurement script cites it - cost if wrong: one unused file.
Deferred minors (7c): M2 substitution on unchosen line not refused; M3 no test for no-mpn refusal; M4 report count.
Task 8: complete (commits 353555a1..25f5b06a). Integration 1286/10/11; the six stack DRC-parity failures reproduce at pre-plan 10d1fad8 (controller ran it in a temp worktree), so pre-existing; seed board's are 'No corresponding pin found in schematic' on J2/TP14 pin 18 and J39 51-54.
Controller live stock check 2026-12-27 of mouser-upload.csv: short at Mouser S472M47Z5UP63K7R (C87, stock 0) and MFR-25FBF52-1M5 (R13/R22, stock 0); Digi-Key has both (5868, 1874). Keystone 5001 not checked (lookup ambiguous). Gap: the tool does not check live stock against buy quantity before writing upload files - record in spec open items.
Final review: ready with fixes; fix wave 59f01b24..d2b4b7eb; re-review APPROVED (final-fix-review.md).
