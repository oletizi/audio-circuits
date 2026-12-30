# SDD ledger — plan: docs/superpowers/plans/2026-12-12-h7-seed-stack-1-model-and-bus.md

Spec: docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md (approved G348). Branch feature/digital-pedal-platform.
Plan commit 108fa094. Execution method: subagent-driven (owner: "sub-agents").

## Pre-flight scan

| Rows | Produces / consumes | Finding |
| - | - | - |
| T1 / T2 | T1 `h7SeedStack` in stack.ts; T2 modifies it to apply substitutions | Consistent: T1's canonical test keeps holding (substitutions drop out of canonical form) |
| T2 / T3 | T3's test names parts by T2's MPNs | Consistent; T2 states it does not use T3 |
| T3 / T4 | `boardOf(c: Component): StackBoard` into `crossingNets(network, boardOf)` | Consistent (StackBoard is a string) |
| T4 / T5 | `CrossingNet` into `busRuleViolations` | Consistent |
| T5 / T6 | `BUS_PINS` into board headers | T6's header ids `bus_<board>` have no block prefix; `boardOf` would refuse them. Not a conflict: T6 never passes its headers to `boardOf` |
| T6 / T7 | none shared beyond bus.ts | Consistent |
| T1 self | tests vs code | Consistent |
| T2 self | tests vs code | Consistent; needs web data sheets |
| T3 self | tests vs code | Consistent |
| T4 self | "Record the crossing-net count in the test's name only as an assertion, not in prose" | Garbled |
| T5 self | tests vs code | Consistent |
| T6 self | tests vs code | Consistent |
| T7 self | render + owner verdict | Owner step is the controller's |

- Ruling: T4's count line means assert the count in a test body, never state it in prose or a test name — the plan's intent per CLAUDE.md "a figure in prose is a transcription" — if wrong, a test name changes.
- Ruling: guard command uses base 1d87b315, after the owner's .kicad_pro commit 2cda6b5c — so the box guard holds from here — if wrong, a false guard failure, seen at once.
- Task 1: dispatched (BASE 108fa094), implementer sonnet, agent ad7e3c23d436a6600
- Task 1: review Needs fixes (I-1 vacuous no-connection-lost test; I-2 plan-mandated tautology stack vs withoutJunctions(benchRig); I-3 junction test vacuous if ids match nothing).
- Ruling (I-2, plan-mandated): replace the tautological comparison with canonical(stack) == canonical(benchRig(fits)) less the entries whose id is a junction id, filtered on the canonical list, independent of withoutJunctions - the spec's criterion is equivalence to the bench circuit, which this still states - if wrong, one test rewritten.
- Task 1: minor folded into round 1: FORK.md prose count; confirm Network has no other field naming junction ids.
- Task 1: fix round 1/5 (5 addressed, 0 open; commits 8375635..1c0c1c8). Controller confirmed 4/4 pass after the fix (the fix report omitted the output).
- Task 1: minor (deferred): JUNCTION_ONLY_NETS exported from a test file, no consumer.
- Task 1: complete (commits 108fa09..1c0c1c8, review clean after round 1)
- Task 2: dispatched (BASE 1c0c1c88), implementer opus (part research, design judgment), agent aaef6b533db7a2a56
- Task 2: DONE_WITH_CONCERNS (8d7f222d). Concerns 2 (PJ-064A centre-pin ambiguity) and 3 (USB4115 SMT, no nut) are correctness/scope: addressed before review.
- Ruling (concern 2): a DC jack whose data sheet is self-contradictory on the centre pin is not acceptable; a wrong pad map reverses the supply polarity. Resolve from a document that settles it (maker's 3D model, a second data sheet revision, the maker's footprint), or choose another panel-mount 2.1 mm jack whose pinout is unambiguous - spec goal 1 and "refuse rather than guess" - if wrong, one part swapped.
- Ruling (concern 3): an SMT 0.5 mm-pitch USB-C breaks spec goal 5 (hand-buildable through-hole). Use a panel-mount USB-C bulkhead (a USB-C socket with panel nut or screw flange and a short cable or wired tails) carried to a through-hole connector on the controls board, the same USB 2.0 function and nets; record it as a form change - decision 4 keeps the function, goal 5 keeps hand-building - if wrong, a part and a connector.
- Task 2: deferred to the controls-board layout plan: concern 1, parts at different depths behind the panel (jack 24, button 21, pot 8.4).
- Task 2: noted, no action: concern 4 (MB2011 at-rest terminal NC; orderability unchecked), 5 (ACJS-MV-5 SN NC in every fit), 6 (footprints from catalogue drawings; verify against maker drawings at layout).
- Task 2: concerns 2 and 3 acted on (1dd97ba8): PJ-011A DC jack; Neutrik NAUSBC-5G-FL10 bulkhead to the bench USB4085. Open, recorded: how the bulkhead lead carries CC1/CC2 (first-board check).
- Task 2: review Approved, one warning. Controller confirmed it as a real gap: in h7SeedStack(fits) the six pots panel_rv_pos1-6 carry no footprint (the ALREADY_PANEL_MOUNT entry records one and nothing applies it). A board cannot be laid out with a footprint-less part. Fix round 1.
- Ruling: the PTV09A-6 footprint is copied byte for byte into the stack's own footprints.pretty (nickname h7_seed_stack), as the bench did, instead of reading the paused box version's library - the box version is paused and frozen (G334), so the stack must not depend on its files - if wrong, one footprint copied.
- Task 2: minor folded into round 1: PJ-011A footprint origin wording (thread axis, 2 mm plug offset); import the button MPN rather than hard-coding it.
- Task 2: minor (deferred): data-sheet sha256 and Neutrik date stamp do not reproduce (server-generated files); footprints.ts tidy-ups (unused ?? 0, string patch); per-assertion RED not shown.
- Task 2: deferred to the controls-board layout plan: lib/kicad/footprint-pads.ts MECHANICAL_PADS excuses the PTV09 MP lugs only for the box fpid; add h7_seed_stack:Potentiometer_Bourns_PTV09A-6_Single_Vertical there (recorded in decisions.md).
- Task 2: fix round 1/5 (5 addressed, 0 open; commits 1dd97ba..fd223b0)
- Task 2: complete (commits 1c0c1c8..fd223b0, review clean after round 1)
- Task 3: dispatched (BASE fd223b0a), implementer sonnet, agent a4cb312a0a884e08c
- Task 3: minor (deferred): test-pad test re-implements the prefix rule (ownership.test.ts:66-68); unreachable throw with a weak message (ownership.ts:47-48); PANEL_FEEDTHROUGHS[0] only (test:55); "exactly one board" test checks membership only; RED taken by moving the file away.
- Task 3: complete (commits fd223b0..a63c420, review clean)
- Task 4: dispatched (BASE a63c420f), implementer sonnet, agent a23d82224a47baa2c
- Task 4: minor (deferred): crossing test rebuilds the stack per call (run time); example-nets test name lacks the issue-41 pointer; port-only nets ignored (matches the brief).
- Task 4: complete (commits a63c420..8d53992, review clean). The test asserts 61 crossing nets including GND, the same for all 64 fits.
- Task 5: dispatched (BASE 8d53992f), implementer opus (pinout design judgment), agent aa47477b5e098e145
- Task 5: DONE_WITH_CONCERNS (2c7e5526, 7b93e34c, 4b7d643f): 2 x 39 on Samtec ESQ-120 + ESQ-119.
- Ruling (concern 1, VREF_A current from VREF_A_LIMITS.maxTransientA): accepted - an upper bound from the contract, and the two-pin minimum governs anyway - if wrong, nothing changes in the count.
- Ruling (concern 2, VIN_MOD, VIN_JACK, GND sized by the 1N5819's 1.0 A rating): accepted - a stated upper bound derived in code - if wrong, pins are over-provisioned, not short.
- Ruling (concern 3, per-pin 3.5 A from ESW/TSW, not ESQ/ESQ): accepted for this plan - at 1.0 A the largest rail needs one pin and the two-pin minimum governs, so even a heavily derated ESQ/ESQ figure leaves the count unchanged; the controls-board/layout plan confirms the mated rating from a current sheet - if wrong, a rail gains pins there.
- Ruling (concern 4, two header parts per row, ground kept on each part): accepted - F-212's 36-per-row limit - if wrong, a single-part header later.
- Concerns 5 (class calls) and 6 (USB pairs by _DP/_DM suffix) go to the task review as given.
- Task 5: minor (deferred, flag to final review as worth fixing): V_COIL, V_LED, V_MIDI classed supply carry switched current; nothing stops a reshuffle putting one beside audio. Also: bus.ts header comment says classes are read from parts (they are a hand table); SEED_AUDIO_IN_L beside SEED_AUDIO_OUT_L, SEED_AUDIO_OUT_R beside FX_OUT_R (note for the first noise measurement); non-integer pin message.
- Task 5: warning for later: "no board restates the pinout" is checkable only once boards read bus.ts (Task 6 and the rig plan).
- Task 5: complete (commits 8d53992..4b7d643, review clean)
- Ruling (Task 6, plan defect from Task 5's two-part header): each board carries two connector components, one per physical header part, `bus_<board>_1` and `bus_<board>_2`, numbered in each part's own pins, with the mapping from bus pin to (part, part pin) read from bus.ts (added there if Task 5 did not export it); the extender likewise has two parts at each end - the plan said one `bus_<board>` connector when one part was expected; a footprint per physical part is what layout needs - if wrong, a rename.
- Task 6: dispatched (BASE 4b7d643f), implementer sonnet
- Task 6: DONE (05ee2dd4). Concern 2 checked by the controller: CODEC_DOUT/DIN/LRCK/BCK and USB_EN_N are already single-pin in benchRig (only the Seed socket pins, seed_j_seed_a/b; the codec path is off the bench, G343), so the implementer's "other end was a junction" is wrong for them and no function is lost. panel_POS<n>_BTN single-pin in the 32 fits where the position takes the pot is expected (no button fitted).
- Ruling (concern 3): extender reserved positions pass through (a ribbon carries every conductor) - nothing drives them - if wrong, a label change.
- Task 6: review Approved with Important (two `as` casts in the test, :223, :272) and a confirmed gap (decisions.md names ESQ but not the PinSocket footprint stand-in; the single-pin port set unrecorded and unpinned). Fix round 1 sent to the implementer.
- Task 6: minor (deferred): header components found by id regex; pin-for-pin test on the first fit only (header is fit-independent); BUS_PINS index assumption.
- Task 6: fix round 1/5 (3 addressed, 0 open; commits 05ee2dd..7e93a21)
- Task 6: complete (commits 4b7d643..7e93a21, review clean after round 1)
- Task 7: dispatched steps 1-3 (BASE 7e93a218), implementer sonnet, agent abbdd0981a44fff6f; step 4 (owner verdict) is the controller's
- Task 7: review Needs fixes (Important: `as` cast in render.ts keySvg). Folded into round 1 because they change the drawing before the owner sees it: VREF_A description adds the HW_REV divider; test that every description key is a bus net; stale PNG_DENSITY comment. Warning on "Each board carries every pin": true of a pass-through header (every position passes through every board), no action.
- Task 7: fix round 1/5 (4 addressed, 0 open; commits fdfd1a0..2dd93af). Minor (deferred): indent in keySvg; CLASS_ORDER not checked exhaustive.
- Task 7: steps 1-3 complete (review clean after round 1). Step 4: pinout.png sha256 c638fd5a779c7a0d sent to the owner.
- Task 7: step 4 owner verdict "approved" recorded as G349 (8739f92c). Task 7: complete (commits 7e93a21..8739f92, review clean after round 1)
- Final review (108fa09..8739f92): Important 3, Minor 5 (final-review.md). Controller confirmed I-1 by probe: 9 of 13 audio conductors lack a ground neighbour on a ribbon (k-1, k+1), USB pairs interleave at pins 28-31.
- Owner asked "is there a standard connector? are all channels necessary?"; controller answered and asked whether to move the USB receptacle to the io board and whether SPARE1-5 stay on the bus. Pending.
- Ruling (I-1): recorded as an Open entry in decisions.md now; the re-pin (ribbon-adjacency rule plus whatever the owner decides on USB/spares) is one change after the owner answers, redrawn and put to them again since it moves pins under G349 - a ribbon extender is in the approved spec, and a re-pin is coming anyway if the owner shrinks the bus - if wrong, the extender is a rigid board and the rule is unneeded.
- Ruling (I-2): fix now as a test over a separate switched-supply set exported from bus.ts, NET_CLASSES untouched - keeps the approved drawing's bytes - if wrong, one set renamed.
- Ruling (M-4): parked - a PNG-to-G349 sha binding would fail on every legitimate redraw before the owner's verdict; the verdict records its sha in known-gaps - if wrong, one test later.
- Ruling (I-3): the controller commits the execution record at finish, per final-review.md.
- Final fix wave dispatched: I-1 (record only), I-2, M-1, M-2, M-3, M-5.
- Final fix wave: done (8739f92..420e11e), 71 pass targeted, PNG sha unchanged.
- Final re-review: all addressed, no new breakage. Minor (parked to the re-pin change): busRuleViolations does not call netsBesideAudio itself; only the bus test enforces it.
