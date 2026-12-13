Finding Verdicts

1. Two `as` casts in tests/circuits/h7-seed-stack-boards.test.ts (:223, :272 in the earlier review) - ADDRESSED. The diff replaces `({} as Record<string,string>)` with a typed `const expected: Record<string, string>[] = partIds(b).map(() => ({}))` (test ~line 40). It replaces `"nonesuch" as never` with `const unknown: string = "nonesuch"` (test ~line 87). `boardNetwork` now takes `board: string` and checks `STACK_BOARDS.some((b) => b === board)`, which needs no cast. The unused `StackBoard` import is removed. Neither cast remains in the diff.

2. decisions.md must record the footprint substitution and the single-pin nets - ADDRESSED. docs/h7-seed-stack/decisions.md has a new entry "CR-STACK-BUS, header footprints and open nets". It says the KiCad PinSocket 2x20 and 2x19 footprints "stand for the ESQ pad field only (pad count, 2.54 mm pitch, numbering), not its body or leads". It says the layout plan must confirm the ESQ hole size against Samtec's drawing. It records that the single-pin nets are declared as ports through `danglingNets`, and it names the five always-open nets and the six panel_POS<n>_BTN nets. The boards.ts comment now points to decisions.md.

3. Test pinning the dangling-net set exactly - ADDRESSED. `danglingNets` is exported. The new test in tests/circuits/h7-seed-stack-boards.test.ts runs over every fit. It requires the five always-open nets to be present in each fit. It collects every other dangling net, requires that set to equal exactly panel_POS1_BTN through panel_POS6_BTN, and requires each of those to be dangling in exactly half the fits. Any added or missing dangling net fails the test.

New Breakage in the Fix Diff

None. Widening `boardNetwork`'s parameter to `string` loosens the type slightly. The runtime refusal still guards it, and the test covers the refusal. Minor note only: the exact-pin test does not require the six button nets to be absent from the fits where they are not dangling. The half-the-fits count covers this.

Out-of-Scope Observations

None. The report says the tests passed (62 pass, 0 fail) and typecheck was clean. I did not re-run them.

Verdict

Fix round: All findings addressed, no new Critical/Important breakage.
