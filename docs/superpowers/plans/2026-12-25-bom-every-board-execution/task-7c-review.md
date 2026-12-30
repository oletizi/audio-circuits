Task 7c review: G382 choices (R127 PR01, C10/C15 KEMET C315, U2 LM2940CT-12 by substitution)

Reviewed: brief, report, review package 899540c8..353555a1, docs/known-gaps.md G382, and the tree at 353555a1.
Re-ran: bun test tests/bom/substitution.test.ts tests/kicad/lead-span-parts.test.ts -> 14 pass, 0 fail.

SPEC COMPLIANCE: ✅

1. The substitutions field
- Parse (tools/bom/board-bom.ts:289-323): optional; refuses an array, a non-object entry, an unknown field, and a
  missing or empty standIn or why. Each message says what is missing and why. Same shape as `allowances`. ✅
- Checks against the lines (tools/bom/substitution.ts:739-788): refuses a key that is no line of the circuit, an
  excluded line, a line not matched on its part number (`!typeBinds`, so no passive or value-matched line can carry
  one), a line with no model part number, and a stand-in equal to the model's part. Each refusal says where to fix it
  and why it is not defaulted. ✅
- Fit (tools/bom/fit.ts:393-407, 442): only the type check changes. Under a substitution it compares specs.type with
  standIn, and the misfit names the substitution. kind, value, poles/throws, volts, watts and physical checks run
  unchanged. `typeBinds` keeps the rule it replaced; it is extracted, not changed. ✅
- Rendering: the board and set BOM.md both get a "## Substitutions" section with the model part, the bought part and
  the why (render.ts:561-568, render-set.ts:487-492). The set evaluates each member through `evaluate`
  (run-set.ts:69), so checkSubstitutions runs for set members too. ✅
- Tests can fail: the stand-in fits; without the record it misfits on type; under the record the model's own part
  misfits; the pins check still applies; refusals for a missing line, why/standIn, an unknown field, an array, an
  equal stand-in, a passive line and an excluded line; both BOM.md renderers, with and without a substitution. ✅
- tools/ names no board, project, footprint library or part. ✅ No any, no `as` (only `as const`), no ts-ignore.
  Imports are relative with .ts. The largest touched file is board-bom.ts at 350 lines. ✅

2. Catalog entries
- PR01000101009JR500 (parts/resistor-10r-metal-film-1w-0207-pr01.json): 10 ohm, 5 %, 1 W (P70 for R >= 1 ohm), 0207,
  D max 2.5 mm, each with datasheet and supplier evidence. 1 W is at least the 0.60031 W need. Sold at both
  suppliers. The lead-span DIVERGENT record is exercised by the "every 0207 part is a recorded series" assertion and
  the orphan check (tests/kicad/lead-span-parts.test.ts:256-292), so the record can fail. ✅
- C315C473J3G5TA (parts/ceramic-47nf-25v-c0g-radial-2.54mm-c315.json): 47 nF, C0G, 5 %, 25 V (16 V needed), 2.54 mm
  (inside the 0.05 mm tolerance against 2.50), body 3.81 mm under the footprint's D. The why says MOUSER ONLY and why.
  Only the 47 nF line changed in audio-in's bom.json. ✅
- LM2940CT-12 (parts/ic-lm2940ct-12-to220.json): type, package and pins have evidence. The why and the type evidence
  say that TI's addendum does not list this code, so the lead finish (possibly tin-lead) and TI status are
  unconfirmed. They also say the NRND claim comes from one third party and is unconfirmed. Digi-Key only. ✅

3. Deletions: after the change, `git grep` finds nothing that references resistor-10r-metal-film-1w-0207-cpf1,
   CPF110R000FKEE6 (other than the PR01 entry's own why, which gives the history) or ic-lm2940ct-12-nopb-to220. The
   CPF1 DIVERGENT record went with its part. ✅

5. Set: boards/h7-seed-stack-set/BOM.md Totals give Digi-Key 189.33 and Mouser 212.53 USD. Its Upload files table
   gives 58 and 61 items, which match the CSV row counts (58, 61). The "Not carried there" column names Digi-Key's
   four missing lines (C12/C17, C10/C15, C26/C30, seed J1/J2) and Mouser's one (power U2). The Substitutions section
   names the board, U2, both part numbers and the why. This matches the report. ✅

Findings

Critical: none.

Important: none.

Minor
- M1 (item 4, FG16): parts/ceramic-47nf-50v-c0g-radial-2.5mm-tdk-fg16.json is no longer chosen by any board. I do not
  think it breaks "supersede means delete". That rule is about replaced patterns. This entry is the evidence record
  for the model's own part, it explains why that part misfits (a 5.5 mm body over a 5.0 mm D), and a committed
  execution-record script cites it
  (docs/superpowers/plans/2026-12-25-bom-every-board-execution/allowances/measure-body-clearance.py:44). Keeping it is
  defensible. Deleting it would orphan that citation. The controller should rule on it explicitly. Note that its
  `stock: true` and the KEMET entry's "unbuyable" (G382's word) say different things. The entry itself says it
  misfits rather than that it cannot be bought.
- M2: tools/bom/substitution.ts:775-788 does not refuse a substitution on a line that has no chosen part (a key in
  `substitutions` but not in `lines`). substitutionCells (:791) would then render a "Bought as" row in BOM.md for a
  line the main table shows as "not chosen". This is harmless (the line still blocks completeness) but misleading.
  Consider refusing it, or rendering only chosen lines.
- M3: no test covers the "model part states no part number" refusal (substitution.ts:754-759) or the guard in
  fit.ts:395-400. Both are reachable only through a type-binding line with no partType.
- M4: the report says tests/bom/substitution.test.ts has 12 tests. It has 11 (`grep -c '^test('`). The combined
  re-run of 14 (11 + 3 lead-span) agrees with 11.
- M5: checkSubstitutions runs twice per board, in run.ts:701 and again in report.ts:636. This mirrors checkAllowances,
  so it is consistent and harmless.

Cannot verify from diff
- Supplier stock, prices and SKUs (Mouser 594-5073NW10R00J / Digi-Key 56-PR01000101009JR500CT-ND; Mouser
  80-C315C473J3G5TA; Digi-Key LM2940CT-12-ND), and the datasheet figures quoted in evidence (Vishay doc 28729, KEMET
  C1049, TI SNVS769J addendum).
- The full bun test tests/bom (342 pass), typecheck, make check on six boards and the set, the unit-tier baseline,
  and the freeze guards. I re-ran only the substitution and lead-span tests.
- Whether the upload CSVs' per-row quantities and prices reproduce the BOM.md totals. The item counts match; I did
  not recompute the sums.

VERDICT: APPROVED. The tool addition is general, nothing fits silently, every refusal teaches, and the three entries
are honest about what they could not confirm. The minors (an explicit ruling on the FG16 entry, refusing a
substitution on an unchosen line, one missing refusal test) can be handled in a follow-up.
