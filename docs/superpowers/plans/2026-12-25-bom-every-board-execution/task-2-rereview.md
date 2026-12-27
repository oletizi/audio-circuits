Re-review of fix round 1 (16b5ed15..890a3de4), read from the diff only

Verdict: Important 1 is ADDRESSED.

Evidence
- tools/bom/rail-bound.ts, `rheostatWiring` (replaces `isRheostatWired`). It merges `component.pins` with `unit.pins` for each unit. It returns a reason when any end in `POT_ENDS` has `netOf(...) === undefined`. `netOf` is undefined for an `NC` connection and for an absent pin, so both of those are caught.
- `POT_ENDS` is `unitPins("potentiometer")` minus `"wiper"`. It is read from the kind's vocabulary, not hard-coded.
- The old wiper-on-an-end's-net check is kept, and it now names the tied pin in its message.
- `boundedPotWatts` refuses a `volts` bound whenever `rheostatWiring` returns a reason. An `amps` bound is still accepted, and it is rated I^2 R over the end-to-end ohms.
- tests/bom/rail-bound.test.ts, new test "a two-terminal rheostat, one end no-connect...". It covers `cw = NC`, `cw` absent, and the `amps` path. The regex also checks the message wording, "not connected".
- The second new test pins a three-distinct-nets pot that still takes a `volts` bound, rated 144/10k. That guards against over-refusal.

New breakage in the fix diff
- Critical: none.
- Important: none.
- Minor 1: I could not confirm from the diff that `unitPins` is exported from lib/model/kinds.ts. It is imported at rail-bound.ts, line 101 of the diff. I could not confirm that it returns the `ccw`/`wiper`/`cw` vocabulary for a potentiometer. The implementer's report says it does. Typecheck covers the export. A wrong vocabulary would show up in the existing divider tests, which would then refuse.
- Minor 2: the module header comment was re-wrapped into one over-long line ("...A pot with no bound is refused rather than passed over."). This is cosmetic.
- Minor 3: the implementer's side effect is confirmed from the code. A pot whose ends are not named `ccw`/`cw` reads as open-ended and can only take an `amps` bound. The failure is loud (a refusal), not silent, so it is acceptable under refuse-rather-than-guess. The refusal message names the missing end, so the cause can be found.

Out of scope
- Both ends tied to the same net, with the wiper elsewhere, is a shorted track. It is not caught as a rheostat and is not tested. `rheostatWiring` only compares each non-wiper pin against the wiper.
