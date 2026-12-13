Task 9 re-review 2 (scoped)

Finding 1 (NEW-1): ADDRESSED. tests/circuits/bench-repair-opgen-copies.test.ts:53-64 throws when copies.length < 2; :65 asserts > 1.
Reproduced on a copy under scratchpad/rr2 (repo untouched).
- two copies: 2 pass, 0 fail.
- one copy (vco removed): 1 pass, 1 fail. The "more than one place" test fails with "the glob now finds 1: drafted/cmos-chaos-lfo/...". The identity test still passes (vacuous, Set size 1).
- zero copies: 0 pass, 2 fail. The count test fails with "finds 0: (none)". The identity test also fails (Expected 1, Received 0, line 85).
Design: acceptable. Both tests are in one file, so the file fails whenever the identity test is vacuous. Residual: running only the identity test by -t filter would go green on one copy. The line-65 expect after the throw is redundant but harmless.

Finding 2 (note a): ADDRESSED.
(a) Grounds true: drafted/*/repair/draft.ts draftIntentOf (cmos :103-137, vco :110) only validates then returns { ...full, nets: full.nets.filter(not withheld) }. Nothing else is changed, so net order and pin lists are preserved.
(b) Check fires: opgen.py:186 calls _check_full_intent_fresh (def :205). Run against the real build/draw/cmos-chaos-lfo.intent.json, mutated in copies:
- control (unmodified): ACCEPTED.
- kept net renamed (CHAOS_W -> CHAOS_W_X): REFUSED as STALE (only in full: CHAOS_W_X; only in draft: CHAOS_W).
- withheld net renamed (CV_OUT -> WRONG_NAME): REFUSED as STALE, before the "circuit has no such net" check.
- pin order of a kept net reversed (CHAOS_W): REFUSED as STALE ("same name, different pins").
(c) Limit stated at opgen.py:216 ("THIS COMPARES NETS ONLY..."), accurate: only net name and pin list are compared. Components, values and pin numbers are not. Small imprecision: net order is not compared, since dict equality ignores it. Harmless.

Checks: bun run typecheck clean; changed test 2 pass 0 fail; both opgen.py copies byte-identical (cmp); sheet hashes unmoved.
New Critical/Important breakage: none.
Deferred: (1) the replay.sh not-run end to end; the guard was exercised by direct Wiring() calls only. (2) A -t filtered run of the identity test alone remains vacuous with one copy.
