# Requirements verdict: transistor-preamp-staged

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `2d5aca07`, `circuits/transistor-preamp/staged-board.ts` (`bomRequirements`,
:357-456). I checked them against the circuit in that module and in `feedback-board.ts`, `buffered-board.ts` and
`parts.ts`, and against the two design specs it cites: `docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md`
(SPEC) and `docs/superpowers/specs/2026-11-02-staged-preamp-fixed-stage-one-design.md` (FIXED). These are the
proposer's requirements and I have not rewritten them.

**Overall, re-review at `76e54602`: APPROVED.** At `2d5aca07` the verdict was CHANGES REQUIRED, for RV5, RV6 and RV7
only. The original review below is kept as written. The re-review is at the end.

## Positions

SB is `staged-board.ts`, FB `feedback-board.ts`, BB `buffered-board.ts`, at `2d5aca07`.

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| C1 | `emitter_bypass_cap` | audio-coupling | PASS | 220 uF from Q1's emitter straight to GND (FB:131-132; req SB:419-420). It is in the AC signal path, and its corner is the recorded bass shelf (SPEC:141-148). Class 2 is excluded. Precision would demand film or C0G at 220 uF in a radial footprint. |
| C2 | `input_coupling_cap` | audio-coupling | PASS | 10 uF from IN_EXT to BASE (FB:140; req SB:422). DC blocking. |
| C3 | `output_coupling_cap` | audio-coupling | PASS | 10 uF from Q1's collector to DRIVE_TOP (FB:142; req SB:423). |
| C4 | `supply_decoupling_cap` | supply | PASS | 100 uF from VCC to GND (FB:144; req SB:424). |
| C5 | `buffer_output_cap` | audio-coupling | PASS | 10 uF from the follower's emitter to OUT (BB:56; req SB:452). |
| C6 | `drive_coupling_cap` | audio-coupling | PASS | 22 uF from the DRIVE wiper to Q3's base (SB:105; req SB:426). |
| C7 | `character_bypass_cap` | audio-coupling | PASS | 470 uF in the CHARACTER branch, "the bypass corner near 10 Hz" (SB:115; SPEC:109-110; req SB:437-438). As C1. |
| C8 | `q3_output_cap` | audio-coupling | PASS | 10 uF from Q3's collector to TRANSFORMER_DRIVE_TOP (SB:120; req SB:442). |
| C9 | `buffer_input_cap` | audio-coupling | PASS | 10 uF from the TRANSFORMER DRIVE wiper to Q2's base (SB:123; req SB:444). |
| J1 | `input_header` | footprint | PASS | A 1 x 2 header (SB:98; req SB:406). |
| J2 | `output_header` | footprint | PASS | A 1 x 2 header (BB:58; req SB:408). |
| J3 | `power_header` | footprint | PASS | A 1 x 2 header (FB:146; req SB:407). |
| Q1 | `gain_transistor` | envelope 2N3904, tier 1, audioPath true | PASS | FB:139; req SB:421. The operator's decision is "No transistor matching: the design must work with any 2N3904" (SPEC:37), and SPEC:86 says "Any 2N3904 will do". The named device from any maker is exactly that. |
| Q2 | `buffer_transistor` | envelope 2N3904, tier 1, audioPath true | PASS | BB:54; req SB:449. As Q1. |
| Q3 | `second_gain_transistor` | envelope 2N3904, tier 1, audioPath true | PASS | SB:112; req SB:436. As Q1. |
| R1 | `feedback_resistor` | audio-coupling | PASS | 820 kOhm, stage 1's collector-to-base leg (FB:124; req SB:409-411). FIXED:42-44 chose the value within a stated bench resolution of "5% resistors", so 5 % is what the design was tuned at. |
| R2 | `base_ground_resistor` | audio-coupling | PASS | 270 kOhm (FB:125; req SB:412-413). As R1. |
| R3 | `collector_resistor` | audio-coupling | PASS | 2.7 kOhm (FB:126; req SB:414-416). It does load Q1's gain. But the design fixed it as "the E24 value nearest" the tuned leg (FIXED:105), within the same 5 % resolution (FIXED:42-44), and the gain rests on Q1's bias current. Holding it to 1 % would be stricter than the design that chose it. |
| R4 | `emitter_dc_resistor` | audio-coupling | PASS | 1.5 kOhm (FB:129; req SB:417-418). The emitter is fully bypassed (SB:23-27; FIXED:57), so it sets bias only. |
| R5 | `buffer_bias_upper` | audio-coupling | PASS | 100 kOhm (BB:52; req SB:445-447). "SOFT ON PURPOSE ... no precise operating point is needed" (BB:16-21). |
| R6 | `buffer_bias_lower` | audio-coupling | PASS | 100 kOhm (BB:53; req SB:448). As R5. |
| R7 | `buffer_emitter_resistor` | audio-coupling | PASS | 1.5 kOhm (BB:55; req SB:450-451). A follower's gain does not rest on it. |
| R8 | `q3_bias_upper` | audio-coupling | PASS | 100 kOhm (SB:108; req SB:427-428). It sets bias. SPEC:80-86 argues the stage's current is set by resistors, and no test takes a tolerance. Gain is set by the panel control. |
| R9 | `q3_bias_lower` | audio-coupling | PASS | 15 kOhm (SB:109; req SB:429). As R8. |
| R10 | `q3_collector_resistor` | audio-precision | PASS | 5.6 kOhm (SB:110; req SB:430-432). SPEC:84-86 gives the gain as "R_C / (unbypassed emitter resistance + r_e)". That is the role table's gain-setting case, held as it was on the h7 boards. |
| R11 | `q3_emitter_resistor` | audio-precision | PASS | 1.2 kOhm (SB:111; req SB:433-435). At signal frequencies it is in parallel with the CHARACTER branch (SPEC:95, :105-108). At CHARACTER's 1 kOhm end it is most of the unbypassed resistance, so it sets gain there. |
| R12 | `character_floor` | audio-precision | PASS | 22 ohm, which "caps Q3's gain at about 110" (SB:117; SPEC:105-108; req SB:439-440). |
| RV5 | `drive_pot` | envelope "25K linear panel potentiometer", tier 1 | **FAIL** | Looser than the order the repository holds. See below. |
| RV6 | `character_pot` | envelope "1K linear panel potentiometer", tier 1 | **FAIL** | As RV5. |
| RV7 | `transformer_drive_pot` | envelope "25K linear panel potentiometer", tier 1 | **FAIL** | As RV5. |

**Constraints: none, and none are missing.** No figure or test in the design takes a capacitor tolerance, dielectric,
ESR or voltage. The operator decided "Capacitor voltage ratings are not a concern for the test boards" (SPEC:42), and
the tool still rates every capacitor from the 24 V rail. Nothing states an external DC limit at the input header.

**`audioPath`** is true on every envelope, and that is right: all three transistors and all three pots carry the
signal (SPEC:47-50).

**Operating conditions:** 0 to 40 C, "low-voltage, low-power, indoor". A 24 V bench board is within that.

## RV5 to RV7: the repository settles the shaft, so the question must not go to the owner

The proposal holds the three panel pots to value and track only. It asks the owner whether they should be held to the
knobs' shaft (proposal, "Owner questions" 2). That fails twice over.

1. **It is the wrong direction.** Task 9 Step 3 says that while a position is open it takes the strictest plausible
   requirement. The proposal took the loosest one and said so: "any pot of the right value and track qualifies, and
   the knobs may not fit a cheaper pot".
2. **The repository already answers it.** This is the same failure the Seed sockets' first review found.
   - The board's own order buys knobs for these three pots. `boards/transistor-preamp-staged/bom.json` extras lists
     `knob-19mm-set-screw-6.35mm-shaft`, quantity 3, "knobs for the DRIVE, CHARACTER and TRANSFORMER DRIVE panel
     pots".
   - The knob's catalog entry, `parts/knob-19mm-set-screw-6.35mm-shaft.json`, says it is "bored for a 6.35mm (0.25in)
     round solid potentiometer shaft". Its `why` adds that a set-screw round-bore knob does not fit a knurled or
     D/split shaft.
   - The operator's sourcing rules, which "win" where they disagree with anything else (`docs/parts/sourcing-notes.md`
     :4-7), set the panel-pot default at :36: "16 mm body, solid shaft, board (PCB) pins. Taper and value come from
     the line." The lesson at :369-381 records that solid and knurled 16 mm shafts are different parts and that their
     knobs are not interchangeable.

   So the position depends on a 6.35 mm plain (solid, round, unknurled, unflatted) shaft. It is a mating property,
   like the socket's accepted lead (spec section 2b: "mating to the part it holds"). A pot without that shaft would
   pass every check the line now makes and would not take the knobs on the same order.

**The proposer's reason for not stating it is wrong.** It says "the envelope vocabulary cannot state that".
`EnvelopeParameter` (`tools/bom/requirements.ts:29-36`) takes a free `name` and either `equals` or `min`/`max`. The
Seed sockets' `accepts-square-lead-mm` is the precedent.

**Remedy.** Give each panel-pot envelope:

- a shaft-diameter parameter at 6.35 mm, for example `shaft-diameter-mm` with min and max 6.35;
- and a shaft-type parameter fixing a plain round shaft, for example `shaft-type` equals "plain round".

Each parameter's source should cite the bom.json knob extra, the knob catalog entry and sourcing-notes.md:36.

**Mind the named-device shortcut.** `tools/bom/requirement-fit.ts:104` checks no parameter when
`specs.type === envelope.named`. The power board's review found the same thing for the LM2940. So the name must not be
one that a pot with another shaft could carry as its type. Either put the shaft in the name, or make sure nothing but
a matching pot can claim it. A tier-2 match on the audio path also needs a `checks` entry for each admitted type
(`requirement-fit.ts:113-123`). The repository has no model that sees a pot's shaft, so that entry is a `no-model` check
saying a shaft does not change the circuit.

**Not required, and not to be added:** the 16 mm body and PCB pins. Nothing on this board depends on them. No panel
drilling is recorded, and the pots are wired to their headers by hand whatever their terminals (both pot entries'
`why`). The current parts already depart from the PCB-pin default, and the operator's rule calls it a default. Value
and linear taper are already held by the line itself (`tools/bom/line-input.ts:148-152`; `parts.ts` `panelPot`, which
also says "a real audio-taper pot changes the feel of the travel, not the circuit").

**Withdraw owner question 2.** It is not genuinely unsettleable. The board's own order and the operator's written rule
answer it.

## Re-review at `76e54602`: APPROVED

The revision is `git diff 2d5aca07 76e54602 -- circuits/transistor-preamp/staged-board.ts`. It changes one type import
and `panelPotEnvelope` (staged-board.ts:380-419), and nothing else. No `requirementRole`, `any2N3904` or
`footprintOnly` call changed, so the other 27 positions are as reviewed above. `circuits/pt2399-core/` did not change.
pt2399-core's requirements still hash to `b0d30e2d...c4b9`, the value in its record.

**RV5, RV6, RV7: resolved.** Each envelope is now:

- **Named** "25K linear panel potentiometer, 6.35 mm solid round shaft", or the same with 1K. The name identifies the
  device by element, taper and shaft.
- **`shaft-diameter-mm`** min and max 6.35, and **`shaft-type`** equals "solid round". Both cite the bom.json knob
  extras, the knob's catalog entry and sourcing-notes.md:36. I checked these sources in the first review. They support
  both bounds.
- **`audioPath`** true, which is unchanged and right.

**Can a pot with another shaft pass tier 1?** Only if its catalog entry records `specs.type` as this name. Tier 1 is
`specs.type === named` (requirement-fit.ts:104), and the name now states the shaft. Such an entry would be a false
statement in the catalog, which this check cannot catch for any envelope. Without the shaft in the name, a knurled pot
recorded truthfully as "25K linear panel potentiometer" would have passed. That hole is closed.

**What tier 2 does.** A part of a different type must state both shaft parameters, and an unstated value is a misfit
(:90). On the audio path it also needs a `checks` entry for its own type (:113-123). The only check is keyed on the
named type. Tier 1 returns before checks are read, so that entry is never consulted. As things stand, no other type can
qualify until someone adds a check beside it, and the function's comment says so (staged-board.ts:393-398). This is
the tool's audio-path rule, not a demand the proposer added, so it is not a failure. A check for a shaft-only
difference is a no-model note, and adding one costs one line.

**Not stricter than supported.** Body size and terminal style stay out, as the first review asked.

**The test edit is legitimate.** tests/bom/board-requirements.test.ts changes the pot-name expectation to the new
names, and it adds assertions on the two parameters, `audioPath` and the no-model check. That tightens the test: no
coverage or position-key assertion was relaxed. Diffed against my commit `4c7093cc`, the review block I added is
unchanged.

**Catalog note, not a failure:** the current pot entries (RV16AF-10-15R1, a plain 6.35 mm shaft per their evidence)
carry no `specs.type` and no `parameters`. So they misfit until the researcher records them. The h7 trimmers are in the
same state.

Review record: `boards/transistor-preamp-staged/requirements-review.json`, sha256
`5644bd82fb5bfbcadad7cffc210242f96b569a2d38e450f95e5e3b5da2ffba63` of `canonicalRequirementsJson` at `76e54602`.
