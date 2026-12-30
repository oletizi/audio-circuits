Task 10a report (transcribed by the controller from the implementer's hand-back; the harness refused the implementer's own Write)

Commits (pushed; freeze guards 0 before each):
- 23ac32e7 Specs.device; tier 1 and tier 2 read it
- 9aeeb186 part-researcher.md rewritten
- bee10baa catalog back-fill + status refresh + regenerated BOM.md files (11 price breaks changed; staged preamp digikey-upload.csv)

Tests: tests/bom + tests/suppliers + footprint-names 589 pass 0 fail; typecheck clean; loadCatalog 91 entries. make check passes on six stack boards, the set, transistor-preamp-staged. pt2399-core fails on its .vrt schematic delta ("Net-(U1-Pad5) removed"), reported as identical at HEAD in a clean worktree; its parts-list check passes.

TDD: 5 of 16 requirement-fit tests failed with tests changed and code not; all 16 pass after. The catalog `device` parse test was written after the field (not seen failing).

Back-filled 36 entries from datasheets read 2026-12-27: device on actives, trimmers, pots; dielectric on every capacitor; 20 % on Panasonic electrolytics and 22 uF UPJ; LM2940 11 parameters incl. cout window; pots shaft 6.35 / "solid round" (R1 Type drawing); Seed socket pitch/pins/rows.

Unstated (no datasheet states them): UPJ 100 uF ESR (so c_va_out ESR constraint and u_va/c_va_out coupling fail); LM2940 dropout ground current (typical curve only); Seed socket square-lead acceptance (Mill-Max gives round leads only); 0 ohm jumper % tolerance ("Jumper"). Keystone 5001 device from the Mouser listing (datasheet not fetchable).

Refresh: 81 entries, 153 sources, 7 not qualifying: LM2940CT-12 @ Digi-Key (obsolete, non-stocked; its only source); UPJ1V220MDD @ Mouser (end of life); UPJ1V101MPD @ Digi-Key (nrnd); 4.7 nF disc and 1M5 resistor @ Mouser (unknown, no availability); TO-92 socket @ Digi-Key (non-stocked); PT2399 @ PedalPCB (no status).

Concerns: U2 has no qualifying source; c_va_out coupling cannot pass on the current capacitor; a 5 % tolerance floor on a 0 ohm link; PT2399 has no status-bearing source; pt2399-core op1/op2 feedback caps are X7R 10 % against audio-precision.

Evidence: task-10a-evidence/ (status-table.md, refresh-each.log, red.txt, gap-before.txt, gap-after.txt).
