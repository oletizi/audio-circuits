Task 1 report

Implemented tests/circuits/pt2399-datasheet.ts (Table 1 parser moved verbatim with comments; new readers noteFiveFloorOhms, pin6Volts, resetMilliseconds, iccMaxMilliamps, vccRecommended, delayMillisecondsFor; DATASHEET exported; each reader takes an optional file path defaulting to DATASHEET). pt2399-pin6-current.test.ts now imports; its seven tests and assertions are unchanged (FLOOR_OHMS use replaced by noteFiveFloorOhms()).

TDD
RED: bun test tests/circuits/pt2399-datasheet.test.ts -> "Cannot find module './pt2399-datasheet.ts'", 0 pass 1 fail (module absent, as expected).
GREEN: bun test both files -> 13 pass, 0 fail; bun run typecheck clean.

Deviation from brief: Icc max 30 mA is in the AC characteristics table; the recommended-conditions table has no Icc row (absolute-max row is 100 mA, different shape). Reader anchors on the 7-cell AC row "Supply current | Icc". Values otherwise match the brief (pin6Volts 2.4920 over 19 rows).

Anchor-gone test: copies the real document with the anchor line removed to a temp dir, calls each of six readers with that path, asserts message contains the anchor and the file path.

Self-review: no any/as/ts-ignore; explicit .ts imports; files small. Concern: the first "We do not recommend" match is in the bolded line at DATASHEET.md line 94 (same sentence); the anchor-gone test removes all lines containing it.
