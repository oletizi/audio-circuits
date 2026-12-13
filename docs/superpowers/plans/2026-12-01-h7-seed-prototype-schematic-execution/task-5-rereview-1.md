Task 5 re-review 1 (3d9da59a..6e351f72)

1. ADDRESSED. supplies.ts:44-55 dropoutQuiescentAllowanceA (50 mA, Fig. 5, labelled "not a guaranteed figure"); supplies.ts vin9vCurrent uses it; quiescentMaxA removed (no remaining references). decisions.md:537 conditions the 15 mA on VOUT+2 V<=VIN; :563-570 states no guaranteed dropout figure; bring-up item 1 added (~:590). Recomputed: d_9v current 177 mA, vF 0.404 V, matches doc.
2. ADDRESSED. supplies.ts VA_ALLOCATION opampPackages 5, signalChannels 8; decisions.md:572-575 budget 28.8 mA, x1.5 = 43.3 mA (computed 28.85 mA). Test asserts 5.
3. ADDRESSED. VA_ALLOCATION.outputSinkA (supplies.ts) and decisions.md "<= 500 uA sink per output stage" bullet; new test checks jack load (0.42 mA) < allocation.
4. ADDRESSED. vaProtoTrackingMax()/vaProtoMax() = max(12*1.05, 12.6) from cited inputs; decisions.md bound rewritten, "below 12 V" gone (only a text-wrap oddity remains in that bullet). Test can fail: tracking case moves with ADAPTER.maxV/tolerance (an adapter maximum above ~12.7 V gives >= 16 V and trips the assertion). Both cases are 12.6 V today, so the max() is not exercised on which branch wins, but each is asserted separately. Deviation (no diode drop credited) is conservative and documented.

Headroom recomputed from code: VA_PROTO min 8.396 / 7.942 / 10.810 V; output 6.809 / 6.360 / 9.199 Vp-p vs 7.677. Matches the doc table (6.81/6.36/9.20). Full scale needs VA >= 9.27 -> adapter ~9.87 V (8.396 = 9 - 0.404 - 0.2 dropout; consistent).

Test: bun test tests/circuits/h7-seed-prototype-power.test.ts -> 18 pass, 0 fail.

New Critical/Important: none.
Minor: VA_PROTO load described as "~25 mA" in supplies.ts:50 but "~29 mA" in decisions.md:568 (budget is 28.8 mA); align to ~29 mA.
