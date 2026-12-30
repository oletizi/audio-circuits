Task 13 review (commit df61ce5a)

Verdicts: spec compliance PASS (with one Minor); code quality PASS (with Minors).
Findings: Critical 0, Important 0, Minor 4.

What I ran
- bun tools/bom/compare-orders.ts 8aa13eb6 boards/h7-seed-stack-set with the four --highlight arguments comparison.md names. Exit 0, offline.
- Reproduced: 23 part-changed groups, 39 same-part, 0 added or removed. Totals old Digi-Key 189.25, Mouser 212.56; new Digi-Key 6.62, Mouser 182.05. All four watched lines match comparison.md (C81 1.08 -> 0.44, R13/R22 5.20 -> 0.30, C87 same part moved to Digi-Key, 1.08).
- The table's saving figures all match the output: J1/J2 15.18, D4/D6 5.89, R13/R22 4.90, R1-R4 3.95, R114 2.20, C81 0.64, D3/D5/D12 0.64, U19 0.60, U18 0.56, C25/C29 0.51; negatives R35/R43 -2.22, R113 -1.74, 22k group -2.40, U2 -0.70.
- Old BOM.md at 8aa13eb6 states Digi-Key 58 items and Mouser 61 items, and Mouser's "Not carried there" is only U2 (ic-lm2940ct-12-to220). comparison.md's claims about the two files are true.
- BOM.md (working tree) states 188.67 and 144.60 in its order-site table.

Comparable orders, 217.40 vs 188.67
- Honestly built. Old = Mouser file 212.56 (it omits only U2) + U2 at Digi-Key 4.84 = 217.40. New = 182.05 + 6.62 = 188.67, and 6.62 = U2 5.54 + C87 1.08, which agrees with the script output. The new figure is the one BOM.md itself states. The text says plainly that the printed totals rows are not like-for-like and shows the arithmetic and its inputs. The difference, 28.73, is correct.
- Same-part "savings" (D4/D6, R1-R4) are buy-quantity consolidation, not a part swap; the table labels them "same part, 3 bought", which is accurate.

README
- No use of better/best/good/clean/readable/legible about a drawing, and no "production-ready" (grep over both docs found none).
- States it is not findings and that docs/known-gaps.md binds. Plain words for the owner. The claims I could check (62-group totals, 188.67, 217.40, 28.73, 15.18, three owner questions, U2 stock strike) are supported by the record. The owner's "not regularly stocked" part is stated as unidentified, not guessed; the spec (:12, :31-32) and G384 do carry only his sentence.

Tests
- 9 tests, written after the code (disclosed). They can fail: they assert exact text and computed numbers on invented fixtures (3.97 Digi-Key saving, 0.60 Mouser saving, REMOVED/ADDED, totals), and four refusal paths (unknown header, missing section, misaligned columns, designator covered twice). Fixture prices are invented and say so. No network.

TypeScript rules
- No any, no ts-ignore, no `as` other than `as const` (line 260). Relative imports with .ts, node: builtins. 296 and 118 lines. Refusals name what is missing and why. Nothing in tools/ names a board or part.

Findings

Minor
1. comparison.md "Totals"/"Line by line": the old BOM.md's prices were checked 2026-12-25 and 2026-12-26; the new ones on 2026-12-27 (all 108 + 11 old links say so). The saving figures therefore include any price movement between those days, and the comparison does not say so. One sentence would cover it. (comparison.md, Totals section.)
2. README "What the first live use chose": "The order built before the plan, priced the same way, comes to 217.40 USD". "Priced the same way" is loose: the old price is the old file's own prices from two days earlier plus U2 at Digi-Key, not a repricing. Same disclosure as 1.
3. tests/bom/compare-orders.test.ts: no test covers the `--highlight` / usage parsing in main (tools/bom/compare-orders.ts:272-294), the Covers count mismatch refusal (:91-93), or the "words, not designators" extras identity (:85-89) except by the socket line's presence. A change to those would not fail a test.
4. tools/bom/compare-orders.ts:14: one comment line is well over 100 columns; cosmetic.

No Critical or Important findings.
