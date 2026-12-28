# SDD ledger — plan: docs/superpowers/plans/2026-12-27-part-selection.md

Spec: docs/superpowers/specs/2026-12-27-part-selection-design.md (approved, G384). Plan commit 0dda54f1.
Execution record to commit at docs/superpowers/plans/2026-12-27-part-selection-execution/ (CLAUDE.md rule).

## Pre-flight scan

| Tasks | Shared file / interface | Finding |
| --- | --- | --- |
| 1 -> 2 | SourceStatus, Lifecycle, Stocking | consistent |
| 1 -> 4,5 | Specs.dielectric/esrOhms, parameters, Source.status | consistent |
| 3 -> 4,9 | BoardRequirements, requirementLabel, declaredRequirements | consistent |
| 4 -> 11 | deriveNeeds 4th param; misfits | CONFLICT: changing deriveNeeds/misfits in T4 breaks evaluate() for the 8 real boards, which have no bomRequirements until T9 and no new bom.json until T11 (root make check, run tests on real boards) |
| 4 -> 9,10 | requirementMisfits, deriveNeeds with requirements | T9 test and T10 research need the required-needs path before T11 |
| 5 -> 6,7,8 | Candidate, SiteName | consistent |
| 6 -> 11 | sumSetParts reads bom.lines as Record<string,string> | T11 changes bom.lines form; T11 must update buyItems/sumSetParts and assignmentCost's member construction |
| 7 -> 8 | searchAssignment, couplings shape | consistent |
| 8 -> 11,12 | SitePlan | consistent |
| 11 -> 12 | BOM.md regenerated in both | consistent (T12 regenerates after T11) |
| per task | 1 | self-consistent |
| per task | 2 | needs network for capture (Step 1); allowed via bun run parts |
| per task | 3 | ROLES audio-coupling tolerance written 100 with why; consistent |
| per task | 4 | see conflict row |
| per task | 5-8 | self-consistent; T7 test-only `{consolidate}` option is explicit in plan |
| per task | 9,10 | judgement; reviewer dispatched by controller |
| per task | 11 | large; select needs network |
| per task | 12,13 | self-consistent |

Ruling: T4 adds the new path beside the old one - `deriveRequiredNeeds(circuit, highestRailVolts, dissipation, requirements): readonly RequiredLine[]` where `RequiredLine = BomLine & { componentIds; requirement }`, and `requirementMisfits` as a separate function; existing `deriveNeeds`, `misfits` and evaluate() are untouched until T11, which switches evaluate over and deletes the old path (supersede means delete, same plan) — keeps real boards and make check green between tasks — cost if wrong: brief duplication T4..T11.
Ruling: T11 updates buyItems/sumSetParts for the new bom.lines form and assignmentCost's member construction accordingly — the plan's T6 interface builds bom.lines from the assignment — cost if wrong: rework in T11.

## Tasks
Task 1: dispatched (base 0dda54f1, implementer ae200b38420e1b6c1, sonnet)
Task 1: complete (commits 0dda54f..1b107e1, review clean; minors parked: orphan param: evidence accepted, untested param-name/negative ESR/catalog-level bad status - carry to final review)
Task 2: dispatched (base 1b107e10, implementer a540686c6bbe92e87, opus - credentials handling)
Task 2: implementer DONE_WITH_CONCERNS (e3462737). Controller rulings on its concerns, to go into the fix round with the review's findings:
Ruling: Mouser "New Product"/"New At Mouser" with "<n> In Stock" map to active (a newly introduced line is active) — spec qualifies active normally-stocked parts and a new part is not lifecycle-unknown — cost if wrong: a new part could be chosen that Mouser later drops; the live check still guards stock.
Ruling: parseSourceStatus accepts text "" (the site stated nothing) — the brief mandates text "" for unstated status; refusing it stops refresh — cost if wrong: none (unknown never qualifies).
Ruling: refresh rewrites status for no-price sources from the offer, and for not-listed sources sets status unknown/unknown with today's seen date and empty text — a stale "active" on a delisted source would qualify a dead part — cost if wrong: small.
Ruling: live strings ("Discontinued at DigiKey", Mouser "NRND") followed over the brief's spellings — brief says the test follows the capture — accepted.
Task 2: review Approved (no Critical/Important). Minors deferred to final review: live fixture prices (deviation from "invented" constraint, no test asserts them); capture assumes JSON bodies.
Task 2: controller-ruled changes sent to implementer (empty text, refresh no-price/not-listed status, New Product active, 0 In Stock unknown, Non-Stocked mapped, inferred-stocking header) - fix base e3462737
Task 2: fix round 1/5 (6 addressed, 0 open; commits e346273..6f326f9)
Task 2: minor (deferred): refresh.ts inline comment near no-price branch still says "left untouched"
Task 2: complete (commits 1b107e1..6f326f9, review clean). Note for Task 10: refreshCatalog now takes a required today: () => string.
Task 3: dispatched (base 6f326f91, implementer a29ff4658dc2f69ff, sonnet). Ruling: canonical JSON sorts keys recursively, keeps array order — reordering constraints is a reviewable change — cost if wrong: a spurious re-review.
Task 3: complete (commits 6f326f9..f75d21e, review clean)
Task 3: minor (deferred): isDielectric guard duplicated in requirements.ts (export one from catalog.ts); unsatisfiable bounds accepted (esr min>max, envelope min>max, non-positive tolerance); sha256 hand-rolled in test and code (export requirementsSha256); canonical key-order test weak; unit empty-string expression; shared PRECISION_CAPACITOR object
Ruling: coupling regulator/capacitor ids must name positions the circuit has — carried into Task 4 (deriveRequiredNeeds refuses an unknown id in positions or couplings) — cost if wrong: none
Task 4: dispatched (base f75d21e1, implementer a0ea0cf74aeab27e0, sonnet) with the pre-flight ruling (deriveRequiredNeeds/RequiredLine/requiredMisfits beside the old path) and the coupling-id ruling
Ruling: ESR min bound compared with the datasheet's stated (max) ESR — the catalog holds one ESR figure; the spec's coupling uses it the same way; recorded as an approximation for BOM.md wording later — cost if wrong: a capacitor whose real ESR is below its stated max could pass a min-ESR check
Task 4: review Needs fixes (3 Important: label collision overwrite; panel-pot header inherits pot envelope; resistor volts constraint unchecked). Fix round 1 sent (fix base 0bc691e6).
Ruling: same-key positions must have identical requirements (canonical JSON without why/source) or refuse — silent overwrite drops bounds — cost if wrong: a declaration needs splitting.
Ruling: new PositionRequirement kind "footprint" (physical checks only), declarable for pin-header/socket-strip lines, implied for a panel pot's header input — the footprint is the criterion there, no agent-authored one — cost if wrong: a header position could take a part that fits physically but differs otherwise (nothing else to differ).
Ruling: volts constraint on a resistor is refused.
Task 4: minor (deferred): unreachable ?? 0 narrowing in resistorMisfits; no-part-footprint position accepted silently; role line carries partType from first input
Task 4: fix round 1/5 (5 addressed, 0 open; commits 0bc691e..8cd2d43)
Task 4: complete (commits f75d21e..8cd2d43, review clean). Implementer's addition (footprint declared on the panel pot itself refused) judged correct by re-review.
Task 5: dispatched (base 8cd2d431, implementer add6c7c4bca955ed0, sonnet). Ruling: candidatesFor takes RequiredLine and an exists() passed to requiredMisfits.
Ruling: struck sources removed before the active-vs-nrnd decision — an out-of-stock active part leaves nrnd as the only fit, which is the spec's 'only when nothing else fits' — cost if wrong: an nrnd part picked when the active one is briefly out of stock (flagged in BOM.md). Duplicate same-supplier sources already refused by upload.ts.
Task 5: complete (commits 8cd2d43..3c21c6d, review clean)
Task 5: minor (deferred): lifecycle exclusions (last-time-buy, obsolete, unknown lifecycle) untested; sort tie on same-supplier sources (add sourceIndex); redundant array copy
Task 6: dispatched (base 3c21c6d0, implementer af7053bccfcb99196, sonnet). Ruling: extract sumItems from set.ts (sumSetParts unchanged in behaviour); assignmentCost builds BuyItems from the assignment with narrowed entries id@site — reuse, not re-implementation — cost if wrong: refactor of set.ts.
Task 6: complete (commits 3c21c6d..ea3b834, review clean)
Task 6: minor (deferred): two throw-test fixture prices lack the "invented" comment (plan-cost.test.ts:83-92)
Task 7: dispatched (base ea3b8347, implementer ae5665b0f74725782, opus)
Task 7: review Needs fixes (Important: coupling repair one-at-a-time; refusal names an unshown cause). Fix round 1 sent (fix base 2769e1e4). Reviewer measured search ~2.4 s at 150 lines x 5 candidates (acceptable for networked select).
Ruling: couplings sharing lines are repaired jointly by enumerating every candidate combination of the group's lines — a refusal must rest on a search that could have found a passing choice — cost if wrong: combinatorial blow-up on a large coupled group (unlikely: couplings are regulator/capacitor pairs).
Task 7: minor (deferred): tie-break tested only at the start; improvingMove recomputes current cost each iteration
Task 7: fix round 1/5 (3 addressed, 0 open; commits 2769e1e..2882992)
Task 7: complete (commits ea3b834..2882992, review clean)
Task 7: minor (deferred): describeCombination prints "?" placeholder on an unreachable branch (should throw); combinations() uncapped cross product (no size bound); header word "corrects" generous
Task 8: dispatched (base 28829929, implementer a09c51c77284c912e, sonnet)
Task 8: complete (commits 2882992..e42b0c1, review clean)
Task 8: minor (deferred): inSite rethrow drops cause (pass {cause}); error propagation untested; split search error lacks context; equality case of splitCost untested
Ruling: Task 9 split into 9a (six h7 stack boards) and 9b (pt2399-core, transistor-preamp-staged) to keep each proposer's context bounded — same plan text, two dispatches — cost if wrong: none. The reviewer (never the proposer) writes requirements-review.json, so the producer never records its own approval.
Task 9a: proposer dispatched (base e42b0c18, ac51b0fb8674deecf, opus)
Task 9a: proposer DONE (6a961676; 165 positions). Owner question: Seed board's two 20-pin sockets - low-profile height needed on the stack? Strictest kept (Mill-Max only) meanwhile.
Ruling: envelope `named` is the device name (LM2940, TLC2272A, 1N4148), not the model's order code — tier 1 is "the same device from another maker" (spec §2b); Task 10 sets catalog specs.type to device names with evidence — cost if wrong: a re-key of envelopes.
Ruling: c_va_out's COUT >= 22 uF is carried by the u_va coupling (cout-min-farads), not a constraint kind — the vocabulary has none and the coupling checks the selected pair — cost if wrong: none while the coupling exists.
Task 9a: requirements reviewer dispatched (a26a3bba86eec9815, opus)
Task 9a: requirements review round 1: audio-out, bypass APPROVED; power, audio-in, io, seed CHANGES REQUIRED (ba9a9496 verdicts). Review records for the two approved boards written but uncommitted.
Ruling: envelope named identifies the electrical device incl. fixed voltage (LM2940-12) — tier 1 skips parameters, so the name must carry what tier 1 trusts — cost if wrong: re-key.
Ruling: socket owner question withdrawn — the repo settles it (stack spec :31-36, heights.ts:113-150); socket requirement is mating + pitch — cost if wrong: none.
Task 9a: proposer resumed with the FAILs.
Task 9a: proposer fix a00bd6dd; reviewer resumed for re-review of power, audio-in, io, seed
Task 9a: re-review: 5 APPROVED with records (abd5aac8); seed J1/J2 FAIL (footprint cannot hold mating with 0.64 mm square pins). Ruling: envelope with accepts-square-lead-mm >= 0.64, pitch, pins, rows; no height. Proposer resumed.
Task 9a: complete (commits e42b0c1..f170f15; all six stack boards APPROVED with sha-bound records; reviewer suggests citing mechanical-and-controls.md:246 for the 0.635 mm Seed pin - minor deferred)
Task 9b: proposer dispatched (base f170f153, a37aa9ccc80e1b449, opus)
Task 9b: proposer DONE (2d5aca07; pt2399 24, staged 30 positions). Owner questions raised: C13/C14 on built delay board (held audio-precision); preamp pot shaft (proposer held LOOSE - wrong direction for "strictest plausible"; reviewer to judge and search repo for knob order).
Regression: tests/kicad/footprint-names.test.ts fails on a seed.ts source string from 2b730988 (sweep reads it as a bare footprint name). 9a proposer resumed to fix the cause in seed.ts (not the allow-list); seed review record then needs re-recording.
Task 9b: requirements reviewer dispatched (aa827726ab90e5539, opus), in parallel with the seed.ts test fix (disjoint files)
Task 9a: regression fixed (a3b16734: constant renamed; requirement bytes unchanged, seed hash still matches; unit tier 4822 pass, 3 known fails)
Task 9b: review round 1: pt2399-core APPROVED (record 4c7093cc); staged CHANGES REQUIRED (RV5-RV7 shaft not carried). Ruling: shaft-diameter-mm 6.35 + shaft-type solid round, cited to the board's knob extra and sourcing-notes.md:36; owner shaft question withdrawn (repo answers it). Owner question C13/C14 kept, narrowed to tolerance (dielectric settled by datasheet). Proposer resumed.
Task 9b: complete (staged APPROVED at 76e54602, record 08700129; pt2399-core record 4c7093cc)
Task 9: complete (all eight boards have reviewed, sha-bound requirements). Owner questions file committed. Note for Task 10: catalog pot/trimmer/active entries lack specs.type device names and parameters; nothing matches envelopes until the researcher records them.
Ruling: Task 10 split. 10a = Specs.device (the electrical device name, evidenced; envelope tier 1 compares named with specs.device, not specs.type) + researcher agent rewrite + back-fill of existing entries the eight boards use. 10b = part-researcher per board for alternatives. Why: changing specs.type to device names would break the old path (model mpn vs specs.type) that keeps real boards green until Task 11; Task 11 deletes specs.type if nothing reads it then (supersede means delete) — cost if wrong: one more field for one task.
Ruling: an audio-path different-device alternative needs a sim record or no-model check added to the reviewed requirements, which then goes back through the Task 9 reviewer before the record is re-bound.
Task 10a: dispatched (base adafa707, a0ff2a14546bb0455, opus)
Task 10a: DONE (23ac32e..bee10ba); report transcribed by controller (harness refused subagent Write). Reviewer dispatched. Concerns: U2 no qualifying source; c_va_out coupling fails (UPJ ESR unstated); 0-ohm tolerance; PT2399 no status source; pt2399 feedback caps X7R vs audio-precision.
Controller verified: pt2399-core make check fails at 0dda54f1 (before this plan) with the same 'Net-(U1-Pad5) removed' delta plus a NOT GRADED buildability refusal - pre-existing, not caused by this plan.
Task 10a: complete (commits adafa70..bee10ba, review clean; 6/6 spot checks CONFIRMED)
Task 10a: minor (deferred): pot device is a sentence (exact free-text compare); LM2940 min-load from a test condition (disclosed); BOM.md lists obsolete U2 unflagged until Task 11/12; TDD order on device parse test
Ruling: a 0 ohm resistor has no tolerance requirement (the role floor has no stateable reason for a link) — implement in Task 11 in requirement-fit (skip tolerance when ohms === 0; a tolerance constraint on 0 ohm refuses) — cost if wrong: none.
Ruling: impedance-as-ESR not allowed in 10b (agent rules forbid deriving); revisit in Task 11 only if no stated-ESR capacitor fits c_va_out.
Task 10b: researchers dispatched one board at a time (shared parts/), power board first.
Task 10b-power: researcher dispatched (base bee10baa, a6a356330cd341ef0, part-researcher/sonnet)
Task 10b-power: DONE (a0c49539): LM2940-12 tier 1 x2 (/NOPB, active at Digi-Key; DK stock 0 and 125), KEMET ESL 100 uF with stated ESR (coupling can pass), 0R 1% Mouser.
Ruling: no candidate on a stack board taller than the fitted part's stated height; record body-height-mm with evidence; Task 11 adds a height check (fit has no height field; stacked boards in fab) — cost if wrong: a cheaper taller part excluded. 63 V 16 mm ESL entry to be deleted. Dispatch file updated.
Note for owner summary: the G382 stand-in LM2940CT-12 is now obsolete at Digi-Key; LM2940-12 /NOPB order codes qualify (tier 1, same device).
Task 10b-power: complete (a0c49539, 28adfbac). Task 11 note: body-height-mm values are nominal (ESL 11.5 +-2.0); compare like with like (nominal vs nominal) or record max for both.
Task 10b-audio-in: researcher dispatched (base 28adfbac, ab9bdd245631da7e1)
Task 10b-audio-in: complete (f214c883). 1.5M fixed at both sites (KOA cheapest). Task 11 must re-key bom.json allowances to the new line keys (110 pF/160 pF C320/C326 fail only on the 5.08 mm body vs 5.0 footprint, waived by allowances keyed with old keys). 47 nF Digi-Key: only TDK FG16 stocked (needs allowance).
Ruling: resistor film type is not a requirement unless declared; carbon film admitted where the role's tolerance allows — cost if wrong: slightly more excess noise on an audio-coupling resistor. Dispatch file updated.
Task 10b-audio-out: researcher dispatched (base f214c883, a70474d0bed5a5edd)
Task 10b-audio-out: complete (82dc6118). 22 uF EOL gap fixed (6/6); 100R 0.6 W Yageo at ~0.03 vs 0.108 Vishay; TLC2272AIP tier-1 second source. Minor (deferred to final review): some entries' evidence is supplier parameters only (TDK FG18, Panasonic ECA-1EM220/1VM220, two headers); fitted K-series ceramics lack body-height-mm.
Task 10b-bypass: researcher dispatched (base 82dc6118, ab28eafaa3f077fc4)
Task 10b-bypass: complete (b5ab6e61). Relay G6K and TN0702 single-source (no second source exists; relay envelope tier 1 only). 1N4148 volts recorded from VRRM 100 V (disclosed).
Task 10b-io: researcher dispatched (base b5ab6e61, aae5c91cc09b91810)
Task 10b-io: complete (9c6aa941; 28 entries). C81 1 nF X7R at ~0.079 vs 0.222 C0G; 10M 0.16 -> 0.025 (carbon film); R127 FMP100 ~0.057 vs 0.12; CD74HC125E, H11L1VM cheaper tier 1; Sullins headers cheaper (Digi-Key only). C87 4.7 nF 2 kV: only S472 at Digi-Key (no alternative exists).
Final-review items: R-cc1/R-cc2 - checklist writes 1 % but requirement is control 5 % (reviewer approved; flag for final review whether that is a cited requirement not carried); cheaper headers have 3.05 mm tails vs 2.54 (recorded as contact-length-post-mm; check nothing mates below the board); header/TDK FG18 evidence from Digi-Key parameters only.
Task 10b-seed: researcher dispatched (base 9c6aa941, a917b390194b3382f)
Task 10b-seed: complete (4c9cbc1f). Mill-Max 801-47 at ~2.8 vs 5.54 fitted (both sites). Cheaper sockets state no accepted lead size (left out).
Ruling: seed socket floor 0.64 -> 0.635 (the Seed pin is 0.025 in = 0.635 mm, mechanical-and-controls.md:246; 0.64 was a rounding that excluded parts stating exactly .025 in) — requirements change via proposer, re-review by the Task 9 reviewer, then the researcher adds Samtec SSW / Preci-Dip 801-87 — cost if wrong: none.
Task 10b-seed: floor change 24349af7 (proposer); seed reviewer resumed to re-record. Note: agents collided on shared scratchpad head.md/foot.md (no wrong commit); tell later agents to use their own scratch subdirectory.
Task 10b-pt2399-core: researcher dispatched in parallel with the seed re-review (disjoint files) (a18d33d17d2402a85)
Task 10b-seed: re-recorded (1e86a42a, all six APPROVED); seed researcher resumed to add Samtec SSW and Preci-Dip 801-87.
Task 10b-seed: complete (4c9cbc1f, 519b3063). Socket line now Mouser 4 / Digi-Key 3; Samtec SSW at 1.81 (8.51 mm tall), Preci-Dip 801-87 ~2.1-2.3, Mill-Max 801-47 ~2.8 vs fitted 5.54.
Ruling (Task 11 height check): the height bound comes from the board's height census (circuits/h7-seed-stack heights.ts); a board whose census sets no limit (the seed board, rearmost, per stack spec :31-36 and heights.ts:113-150) takes no height bound — the HEIGHT dispatch rule was a stand-in until the check exists — cost if wrong: a taller socket raises the Seed module; the repo records no limit there.
Task 10b-pt2399-core: complete (0a3408dd; 34 entries; zero-candidate lines 11 -> 2). Remaining: 100 nF audio-precision lines (C13/C14, op1/op2 feedback) - cheapest C0G TDK FG16 is 5.5 mm body vs 5.0 D footprint, needs a measured allowance; PT2399 not sold at Mouser or Digi-Key.
Ruling: the 100 nF lines' allowance is measured on the pt2399-core VeroRoute layout in Task 11 (a measured clearance, never assumed); if under 5.5 mm the lines stay unmet and are reported — cost if wrong: none.
PT2399: owner question (leave it out of this board's order and buy from PedalPCB, as an exclusion like the Seed modules?). Asked in conversation.
Task 10b-staged: researcher dispatched.
Task 10b-staged: DONE_WITH_CONCERNS (a14f8ce4; 20 entries, Digi-Key only). Mouser API daily cap hit - new entries lack Mouser sources and Mouser statuses were not refreshed. Carry into Task 11 Step 4: once the cap resets, add Mouser sources for the 20 entries (parts source --supplier mouser) and refresh before select.
Task 10b: all eight boards researched (bee10ba..a14f8ce). Evidence-sampling review dispatched.
Task 10b: complete (review Approved: 10/10 spot checks CONFIRMED; statuses all tool-produced; scope clean). Minor deferred: height basis mixed (nominal vs max); fitted K221/K104 lack body-height-mm; TDK tolerance from supplier listings + order code.
Ruling: Task 11 split into 11a (code), 11b (stack height requirement + max-basis height data, proposer/reviewer), 11c (Mouser sources, refresh, select all boards, make check). Rulings in task-11-addendum.md: delete old path + substitutions + Specs.type if unread; allowances re-keyed by a committed one-off script; zero-ohm tolerance exemption; generic height check (bodyHeightMaxMm from the stack's heightLimit(), candidate body-height-mm max basis); live-check refusal vs shortage distinguished; no-candidate line refuses select; real boards' make check refuses between 11a and 11c (expected).
Height ruling revised: the bound is the stack frame's height limit (layout/heights.ts heightLimit(); none on the rearmost seed board), not the fitted part's height.
Task 11a: dispatched (base a14f8ce4, aeba903e27df2b8e3, opus)
Task 11a: DONE_WITH_CONCERNS (c0a492d8, 8b2cf3bf, eb1e60d6). Specs.type deleted. Regression found: tests/kicad/lead-span-parts.test.ts fails since a14f8ce4 (Task 10b-staged added CF14JT100K with no lead-span table entry) - to fix before final review.
Ruling: extras with a requirement (DIP/TO-92 sockets) take the height check too when the board declares bodyHeightMaxMm — built in 11b's code step — cost if wrong: none.
Ruling: extras requirement gains `kind` (accepted; without it an IC entry could meet a socket requirement).
Task 11a: reviewer dispatched (ad14864506c6f7934); lead-span regression fixer dispatched in parallel (ae9c5be1c85594e8f, lib/kicad only)
Regression fixed (e6b55a99): lead-span divergence register gained 6 DIVERGENT series entries (verified test passes). Stackpole CF14 body from Digi-Key nominal only (left disclosed).
Task 11a: review Approved (all 7 named risks confirmed). Addendum item 8 (ledgered): the eight real boards' make check refuses from c0a492d8 until 11c runs select - expected.
Task 11a: minors - fallbacks (select.ts:137, :159; live-check.ts:66; selection.ts:112; nrnd reason default) violate the no-fallback rule -> fix now with the 11b code step (resume 11a implementer); bom.json written before runBom (write ordering) -> fix now; offline test cannot fail on network half -> add a global fetch spy; strike-changes-site test missing -> add; duplicate "wrote" lines; safeErrorMessage; board.mk 522 lines (deferred).
Task 11a: complete (commits a14f8ce..eb1e60d, review clean; minors routed to 11b code step).
Task 11b: code step sent to 11a implementer (extras height, fallbacks, write order, tests); proposer resumed in parallel to declare bodyHeightMaxMm on five stack boards from layout/heights.ts heightLimit() (disjoint files).
Task 11b: proposer declared bodyHeightMaxMm 13.6 mm (63ff7cdd; heightLimit() import); reviewer resumed to re-record five boards.
Task 11b: height re-review: audio-in, audio-out, bypass APPROVED + re-recorded (fd9a8d6c); power U2 and io C87 FAIL - laid-down parts (G357; TO-220 Horizontal_TabDown, disc _LaidDown) caught by the upright set and compared on standing height.
Ruling: laid-down footprints are not upright — exclude Horizontal/LaidDown physicals from the height check (their laid height is fixed by the footprint and far under 13.6 mm, as axial parts are) — to the 11a implementer after its current step; then reviewer re-records power and io — cost if wrong: none.
Task 11b: code step done (732640e2: extras height, fallbacks removed, write-after-render, fetch spy, strike tests). Laid-down exclusion sent to the same implementer.
Task 11b: laid-down fix 6fa994a9. Requirements reviewer resumed for power/io re-record; code reviewer for 732640e2+6fa994a9 dispatched (a2afc6696f5d7864c) in parallel.
Task 11b code: review Approved (732640e2, 6fa994a9). Minor deferred to final review (must-fix): select.ts:162 extras ?? [] fallback; physicalFor JSDoc misplaced; reportOnly/safeErrorMessage untested; brittle importModule-count assertion.
Task 11b: power and io re-recorded (0760c699); all six stack boards APPROVED with the height bound. Next: height data pass (max-basis body-height-mm on every candidate for an upright line on the five bounded boards).
Task 11b: height data pass dispatched (a3e61bf64d0c62aa8)
Task 11b: height data pass complete (5ec6ef80; 35 entries; no bounded line left at zero except owner-excluded ESQ). Agent wrote scratch into repo-root scratchpad/ (untracked) - moved into the plan workspace task-11b-height-pass/.
Final-review item: an IC seated in a DIP socket is checked part by part (about 10.5 mm combined, under 13.6); the combined stack is not checked.
Task 11b: complete (63ff7cd..5ec6ef8: bound declared, re-reviewed, code + laid-down fix reviewed, heights recorded).
Task 11c: blocked on Mouser daily call limit (403 TooManyRequests MaxCallPerDay at 18:41). Ruling: run Task 12's code now (offline, fixtures); its regenerate step moves after 11c.
Task 12: dispatched code-only (base 5ec6ef80, a5cfb04fa9334f1fb, sonnet)
Task 12: review Needs fixes (4 Important: nrnd reason, away-line reason, laid-down label, two primary-site computations). Fix round 1 sent (fix base 223b85fa) with rulings: primary site/one-site total/away lines from recorded picks; only the free split from the offline search; labels say only what is known.
Task 12: fix round 1/5 (5 addressed; 223b85f..9879077). Task 12: complete (code; regenerate moves after 11c).
Task 12: minor (deferred, must-fix in final wave): render.ts <-> render-selection.ts import cycle (extract escapeCell); activeNow ?? false fallback (make consistent with awayWhy throw); so_far naming; currency-guard comment. Final-review check: offline search honours pins (selection.ts collects pins; confirm pinned lines are single-candidate in the split total).
Task 11c: waiting on Mouser reset (detached watcher pid 98915, checks every 30 min). Cleanup of code minors dispatched meanwhile.
Cleanup: f2c772a5 (12 deferred minors fixed); review dispatched.
Cleanup: complete (f2c772a5, ee16c8f7; re-review Approved). Minor deferred: tie-break term in candidates.ts restates stable sort - add a comment or delete (final review).
Task 11c prep: pt2399-core 100 nF allowance measurement dispatched (a0934a60299f1ff0b) while Mouser is limited.
pt2399-core: no allowance (C13/C14 room 5.08 mm; 99b1a06f). Owner questions 2 and 3 recorded (C13/C14 fit; PT2399 sourcing).
Task 11c: Mouser reset 22:23 (MOUSER_OK). Dispatched (a3e9ae2edca8d9550, sonnet; task-11c-dispatch.md). pt2399-core expected to refuse pending owner answers.
Task 11c: partial. 14d15ba7 (Mouser sources, all 20 staged entries), 4823bb3b (staged selected: all Mouser, 83.05 USD, nothing struck). pt2399-core refused as expected (C13/C14 .1uF audio-precision; PT2399). h7 set refused: Mouser 403 MaxCallPerMinute - live check unpaced. lab/loop make check 'Layout state incomplete' - provenance unchecked (controller to check).
Ruling: pace Mouser in the client (Task 11d, base 4823bb3b, aecdaa9bec8586240) then re-run the set select - the refusal path worked, the defect is unpaced requests - cost if wrong: one more dispatch.
Controller: lab/loop 'Layout state ... incomplete' - this plan changed none of their files (git diff 0dda54f1..HEAD touches only staged-board.ts additions in circuits/transistor-preamp), so not caused here; unverified at the pre-plan commit.
Task 11d: fcb8672c (Mouser paced 30/min, MaxCallPerMinute retried x2, day not retried; Digi-Key not paced, 120/min). Review dispatched (af17b784b3ef47524).
Task 11d: review PASS WITH GAPS (3 Important: frozen-clock window tests, red evidence missing, Digi-Key unpaced). Fix round 1/5 sent to implementer (fix base fcb8672c).
Ruling: pace Digi-Key at 120/min through the same pacer - the brief's own test is met and the fix is one line - cost if wrong: slower Digi-Key runs.
Task 11d: complete (fcb8672..fd81657, re-review Approved; minors: Digi-Key 429 not retried, long test lines -> final review).
Task 11c: set select re-run sent to the 11c implementer (paced client).
Task 11c: complete (14d15ba7, 4823bb3b, ce9a7ea4). Set: Mouser primary 182.05 USD, Digi-Key 6.62 USD (U2 LM2940T-12.0/NOPB, C87 S472 - no qualifying Mouser part); struck lm2940ct-12-nopb@Digi-Key (stock 0 < 2). pt2399-core refused pending owner. Verified against BOM.md.
Task 12 Step 4: done by 11c's make bom regenerate. Next: Task 13.
Task 13: dispatched (base ce9a7ea4, a800037c8669c1992, sonnet).
Task 13: df61ce5a (compare-orders.ts, README, comparison: comparable 217.40 -> 188.67 USD). Review dispatched.
Task 13: complete (df61ce5a, review clean; 4 minors -> final wave: price dates in savings, README 'priced the same way', untested main/Covers refusal/extras, long comment).
Final review: dispatched (opus, a59aa8e1d32e18758, base 0dda54f1 head df61ce5a; code-only package final-review-code.diff).
Final review: With fixes (0 C, 4 I, 12 M). I4 verified by controller: coupling.ts:72 compares cout-esr-min 0.1 against C5's stated max 0.12 (wrong side).
Ruling: I1 refuse member select naming the set; I2 member BOM.md says chosen for the set, no member guarantee/cheaper figure; I3 select records struck sources, offline note excludes them, missing record said plainly - cost if wrong: one more select run.
Ruling: I4 ESR field renamed esrMaxOhms; min-ESR needs stated typ/min, max alone is a misfit - cost if wrong: C5 loses its candidate and the set refuses until research finds a cap with stated typical ESR or the owner decides.
Ruling: M3 recorded as decided deviation (tier 1 = device equality per plan); M6, M9, M12 held for the owner/controller; rest of minors fixed in the wave - cost if wrong: small.
Final fix wave: dispatched (opus, af48189d971fa86fd, fix base df61ce5a).
Final fix wave: df61ce5..a269921 (I1-I4 + minors). Power C5 has no candidate after I4 (KEMET ESL states only max 0.12). Controller fixed part-researcher.md ESR wording (2dce2697). Re-review dispatched (opus, acbf523eda7c07b44). C5 research dispatched (part-researcher, a607ecaab87efcb21).
Final re-review: Approved (all ruled findings fixed; no new C/I).
Ruling: park re-review minors (stale chosenFor dead end when a set stops listing a board - latent, no set has changed; reportOnly untested; one malformed bom-set.json blocks all selects, loud; M10 test title) - no second fix wave per the process - cost if wrong: a hand edit of bom.json if a set is ever reorganised before it is fixed.
Finish: record committed (dc52aa8e); workspace removed.
