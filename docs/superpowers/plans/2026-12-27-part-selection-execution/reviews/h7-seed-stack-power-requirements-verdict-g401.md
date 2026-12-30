Requirements verdict: h7-seed-stack-power, G401 re-review
=========================================================

Reviewer: independent requirements reviewer (agent), G401 re-review. I did not write these requirements or the
change. Reviewed at commit `287cfdfb`, `circuits/h7-seed-stack/bom/power.ts` (`bomRequirements`), with the
supporting changes in `tools/bom/esr.ts`, `tools/bom/requirements.ts`, `tools/bom/requirement-fit.ts` and
`tools/bom/coupling.ts`. The earlier verdict (`h7-seed-stack-power-requirements-verdict.md`, APPROVED at `63ff7cdd`)
is the baseline; this review covers only what changed since.

**Verdict: APPROVED.** Reviewed sha256: `be8d3b63d8f2be203c099dab7c06809c1f9f9f0786bf3c7349cb48914ad0753b`.

What G401 decided (docs/known-gaps.md G401, read verbatim)
-----------------------------------------------------------

The owner, on part selection's question 4: *"accept the max esr as good enough"*. Read there as: on C5
(`power_c_va_out`) and on the u_va / C5 coupling only, a stated maximum ESR at or above the window's minimum counts as
meeting it; a stated maximum below the minimum still fails; the 0.1-1 ohm window is unchanged; no other position takes a
maximum for a minimum.

What I checked, and what I found
--------------------------------

| Check | Finding |
| --- | --- |
| Only C5's esr constraint carries the acceptance | PASS. `power.ts:187-190` is the only constraint with `minShownByStatedMax`. |
| Only the u_va / C5 coupling carries it | PASS. `power.ts:231-235`, the board's one coupling. |
| No other position or board affected | PASS. A grep of `circuits`, `tools`, `lib`, `boards` finds `minShownByStatedMax` declared only at `power.ts:189` and `:234`. `git log 63ff7cdd..HEAD` on `circuits/h7-seed-stack/bom/` shows only `287cfdfb`. |
| Window unchanged | PASS. `COUT_ESR_MIN_OHMS = 0.1`, `COUT_ESR_MAX_OHMS = 1`, `COUT_WINDOW` source unchanged. |
| Source cites G401 | PASS. `COUT_MIN_ESR_BY_MAX` reads "docs/known-gaps.md G401: the owner accepts C5's stated maximum ESR as showing the LM2940's minimum", and the comment above it quotes his words. |
| A maximum below 0.1 still fails | PASS. `esrLowerFigure` returns the maximum as the lower figure, and both callers then compare it with the minimum (`requirement-fit.ts:60`, `coupling.ts:87`). Tested at 0.05 ohm in both `requirement-fit.test.ts` and `coupling.test.ts`. |
| A stated minimum or typical binds first | PASS. `esr.ts:29-30` return the minimum, then the typical, before the maximum is considered; tested with typical 0.05 / max 0.5 failing. |
| The upper bound is still checked independently | PASS. The `maxOhms` / `cout-esr-max-ohms` checks are untouched. |
| The mechanism cannot apply where not declared | PASS. `esrLowerFigure` takes the maximum only when its second argument is defined; the two callers pass only the constraint's or coupling's own field; the validator accepts the field only as a non-empty string (`requireString`), refuses it on an esr constraint with no `minOhms`, and nothing defaults it. A coupling without it still fails a max-only capacitor (tested). |

Concern (minor, not blocking)
-----------------------------

`tools/bom/requirement-fit.ts:50-51` still comments that a lower bound is shown "only by a stated minimum or typical,
never by the maximum (tools/bom/esr.ts)". Since `287cfdfb` that is true only where `minShownByStatedMax` is absent. The
behaviour is correct; the comment should name the declared exception.

Tests
-----

`bun test tests/bom/` before updating the record: 564 pass, 1 fail - the only failure was the review-record sha
mismatch for h7-seed-stack-power in `tests/bom/board-requirements.test.ts`, reporting the requirements now hash to
`be8d3b63d8f2be203c099dab7c06809c1f9f9f0786bf3c7349cb48914ad0753b`.
