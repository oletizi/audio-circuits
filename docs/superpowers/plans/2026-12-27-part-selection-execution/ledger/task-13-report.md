Task 13 report

Status: DONE. Commit df61ce5a (pushed). Both freeze guards exit 0 before commit.

Files: tools/bom/compare-orders.ts (296 lines), tests/bom/compare-orders.test.ts (9 tests), docs/superpowers/plans/2026-12-27-part-selection-execution/README.md and comparison.md. owner-questions.md left alone (nothing in it is now false).

Command: bun tools/bom/compare-orders.ts 8aa13eb6 boards/h7-seed-stack-set --highlight h7-seed-stack-io:C81 --highlight h7-seed-stack-audio-in:R13 --highlight h7-seed-stack-audio-in:R22 --highlight h7-seed-stack-io:C87
(The flag is --highlight, not --watch: bun consumes --watch itself. Board and designator names come in as arguments, so nothing in tools/ names a board.)

Output summary (full text is reproducible by the command): 62 matched groups, 23 part changed, 39 same part, 0 added, 0 removed. Free-text "extras" (DIP sockets) have no designators, so their identity is their Covers words.
Totals as BOM.md states them: old Digi-Key 189.25, Mouser 212.56 (USD); new Digi-Key 6.62, Mouser 182.05. Comparable orders: old Mouser file 212.56 + U2 at Digi-Key 4.84 = 217.40; new 182.05 + 6.62 = 188.67 (BOM.md states 188.67); difference 28.73 USD.

Expected-catch parts
- C81 (io): 1 nF C0G Vishay K102J15C0GF53L2 1.08 USD -> 1 nF X7R Vishay K102K10X7RF53L2 at Mouser 0.44 USD.
- R13/R22 (audio-in): Yageo 1M5 (100 bought, 5.20 at Mouser) -> KOA 1M5 (3 bought, 0.30 at Mouser).
- C87 (io): part unchanged (Vishay S472M47Z5UP63K7R); moved to Digi-Key because Mouser has no qualifying part.
- The part the owner found not regularly stocked: NOT identifiable from the repository (spec :12, :31-32 and G384 give his sentence, not the part). Stated so in comparison.md; not guessed.

Largest savings: seed J1/J2 socket strips 15.18; bypass D4/D6 5.89; R13/R22 4.90; power R1-R4 3.95. Lines costing more at the same site: R35/R43 -2.22, io R113 -1.74, 22k group -2.40, U2 -0.70 (U2 changed because the first Digi-Key choice failed the live stock check).

Tests
- tests/bom/compare-orders.test.ts: 9 pass. Honest note: written after the tool, so no separate red run; the one failure seen was a wrong regex in my own refusal test, fixed.
- bun run typecheck: clean.
- bun run test (unit tier): 4912 pass, 6 skip, 3 fail (print-pdf, bench-isolation, controls round-trip: the known three). Baseline from task 11c was 4892 pass, 3 fail; +9 are this task's tests, the rest is other-run drift.
- make check: exit 2, only known failures: pt2399-core (old string form refusal on bom.json, before reaching the Net-(U1-Pad5) failure), transistor-preamp-lab and transistor-preamp-loop (layout state incomplete). The h7-seed-stack-controls netlist-agrees round-trip failure also appears in make check (same as the known unit-tier controls round-trip failure). Cheaper-in-catalog notice: 1 line (informational). tests/fixtures/*.net rewrites (9 files) reverted, not committed.
- Untracked fab folder untouched.

Concerns
- pt2399-core's bom.json is still the old string form, so root make check fails there until the owner questions are answered (expected).
- The old/new totals rows are not like-for-like as printed; comparison.md explains and gives 217.40 vs 188.67.
