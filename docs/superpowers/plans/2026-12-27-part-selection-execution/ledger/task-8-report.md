Task 8 report

Done: tools/bom/site-plan.ts (chooseSitePlan, SitePlan, AwayLine) and tests/bom/site-plan.test.ts (5 tests, invented prices commented).
Behaviour: sites = sorted distinct candidate.site; each line restricted to the site's candidates, or kept whole and listed in away ("no qualifying part at <site>"); plans compared by away count, totalMicros, then site (strict < keeps earlier sorted site on ties); splitCost = unrestricted searchAssignment. A search throw is rewrapped with the site named and propagates. A line with no candidates is refused up front.
TDD: RED = module not found. GREEN after implementation; one extra test (no candidates) failed on a generic message first, fixed with an up-front per-line check.
Verification: bun test tests/bom 431 pass / 0 fail; typecheck clean; both freeze guards exit 0.
Commit: e42b0c18, pushed.
Concerns: the split search is not site-wrapped (an error there is the unrestricted search's own). The drafted fab folder was not added.
