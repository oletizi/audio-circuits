Task 7a review (40623c53..20cb22df)

Spec compliance: PASS

Ruling 1 (tools/bom/fit.ts:~583-587): LEAD_SPACING_TOLERANCE_MM = 0.05 is a named, exported constant with its reason. The check is inclusive and absolute (|found-needed| <= 0.05), and unstated is still a misfit. It is applied in the only physical branch that compares lead spacing (capacitors). Tests cover 2.54 fits 2.50, 2.60 refused, exact fits, and unstated refused.

Ruling 2: All of the following are met.
- Optional `allowances` in bom.json, absent -> {}.
- Fit accepts a body up to the allowance, and keeps the existing refusal without one.
- Stale allowance goes to `removed`, which makes the list incomplete (isComplete requires removed to be empty).
- Empty or missing why refuses. An allowance not larger than D refuses.
- BOM.md shows each allowance with its why, for a board and for a set (the set table adds a Board column).
- The set path carries each member's allowances: run-set.ts evaluateMember -> evaluate(declaration) -> that member's own bom -> compareBom. render-set receives `evaluation.bom`.
- Nothing names a board or circuit.

Judgements asked for

Could the tolerance pass a genuinely different pitch? No realistic case. The nearest real pitches differ by 0.08 mm or more (5.00 vs 5.08, 7.50 vs 7.62, 2.50 vs 2.54 is the intended pair). The absolute 0.05 band applies to every pitch, which is fine at these magnitudes. The float boundary is benign: 2.55-2.5 evaluates to about 0.04999999999999982 and passes. Nobody can mistake a 0.05 gap for a different pitch.

Could an allowance widen a line it was not written for? No.
- Lookup is by exact line key (`bom.allowances[key]`, key taken from `bom.lines` entries). Keys embed kind, value and footprint name.
- It widens only the diameter check. Lead spacing, polarity, volts and kind are untouched.
- It is per board: set members are evaluated separately, and there is no cross-board merge.
- It applies to whichever part is chosen for that line. That is by design (per-line).
- The only caller of `misfits` outside fit.ts is compareBom (verified by grep), so no path skips or leaks allowances.

Vacuous tests? None found. compareBom test shows unmet WITHOUT the allowance and met WITH it, so it can fail. The over-allowance test asserts the exact misfit text. The run.test refusal asserts the real bom.json path in the message and zero writes. The render regexes assert the actual row text.

Findings

Critical: none.

Important: none.

Minor
1. tools/bom/run.ts:~178 and tools/bom/report.ts:~89: checkAllowances runs twice per evaluate (once with the real path, once inside compareBom with the literal "bom.json"). Behaviour is correct because the first call throws first, but a direct compareBom caller gets a path-less message, and the duplication is redundant. Either pass `where` into compareBom or drop the evaluate call.
2. An allowance on an EXCLUDED line is accepted and rendered as a "Body allowances" row for a line the board does not buy (the implementer flagged this). It allows nothing and misleads a BOM.md reader. Consider refusing or omitting it.
3. tools/bom/board-bom.ts:~513: `allowances[key] = ...` on a plain `{}` means a key of "__proto__" would set the prototype rather than an own property. Unrealistic, since line keys begin with a kind word, but `Object.create(null)` or a Map removes the question.
4. LEAD_SPACING_TOLERANCE_MM is absolute and shared by all pitches. Fine at present; if larger pitches (e.g. 10+ mm) with legitimate 0.1 mm skew arrive, it is a deliberate edit with a test, which matches the refuse-rather-than-guess rule.

Cannot verify (not re-run, per instructions)
- The implementer's claim of 327 passing bom tests, clean typecheck and byte-identical BOM.md for pt2399-core and transistor-preamp-staged against the committed catalog.
- The six unit-tier failures, three of which are attributed to other agents' untracked parts/ entries.
- That the board/set integration tests in tests/bom/run.test.ts and set.test.ts exercise a full set evaluate with an allowance. The set-level test only covers the renderer, not the evaluate path with a real member bom.json. I confirmed the path by reading run-set.ts, not by a test.
- Files under 500 lines: confirmed (fit 232, report 205, board-bom 296, render 327).

Verdict: Approved
