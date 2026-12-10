Re-review 1, fix 28d31d4a (Task 4)

1. Oscillator: ADDRESSED. Removed from THT_PARTS and the const (circuits/h7-seed-prototype/parts.ts, diff hunks at ~:100 and ~:123); recorded in OPEN_PART_CHOICES (parts.ts:164-169) with legacy citation (CTS 008-0278-0 Rev. L p. 1), 0 stock, MOQ 1000, 2026-12-01, "not orderable, not placed". decisions.md:~352-362 rules "found, not orderable, NOT placed", SG-210STF only, no oscillator Alternative. Test now asserts absence from THT_PARTS and the open entry (tests/circuits/h7-seed-prototype-parts.test.ts:~104-109). grep finds no stale reference to OSCILLATOR_12M288_THT or Oscillator_DIP-8 outside the open entry.

2. TLC2272 margin: ADDRESSED. decisions.md CR-SEED-OPAMP (~:41-48) records zero headroom (SLOS190H p. 5, sections 6.1 and 6.3, 16 V both), says the full design's 18 V survival (power.md:68) is not carried by the op-amp alone, and states Task 5 must hold VA_PROTO under 16 V with a data-sheet-cited through-hole clamp or regulator. The CR-SEED-SUPPLIES paragraph (~:247-258) now carries the same obligation, and the earlier "inside 16 V, no part needed" claim is replaced. The comment above OPAMP_DUAL (parts.ts:~36-39) states it. Op-amp unchanged.

Tests: tests/circuits/h7-seed-prototype-parts.test.ts + tests/kicad/footprint-names.test.ts: 64 pass, 0 fail.

New Critical/Important in the fix diff: none.
Minor: the CR-SEED-OPAMP "Why" line still says "inside the TLC2272's 16 V" (decisions.md, just above the new margin bullet); it is consistent with, but softer than, the zero-margin bullet that follows. The decisions.md oscillator section's earlier text (the "matches the SG-210STF" bullet) still reads as a described alternative; the new ruling bullet supersedes it.
