Task 8 report

Status: DONE_WITH_CONCERNS. Commits eb25f69f (price refresh, why text, regenerated BOMs) and 25f5b06a (execution record), pushed.

Done
- Stale prices: of the catalog entries the stack uses, only three were older than 2026-12-24: electrolytic-10uf-35v-radial-5x11mm, ceramic-100nf-50v-x7r-radial-2.5mm, electrolytic-22uf-35v-radial-5x11mm. Refreshed with `bun run parts refresh` (10uF Digi-Key 0.23 to 0.24; 100nF Mouser 0.22 to 0.24, Digi-Key 0.29 to 0.27; 22uF Mouser unchanged, date moved to 2026-12-26). No other stack entry is stale.
- Why text on the C315, C320, C326 entries now says: spacing within 0.05 mm is equal; only the C320/C326 body (5.08 vs 5.0) is a misfit, accepted by the audio-in per-line allowances (0.219 mm C16 to TP17; 1.315 mm C17 to R12). No bom.json allowance why quotes the catalog text, so none changed.
- `make bom` run on all six boards and the set. Upload files came out byte-identical (prices are not in them); BOM.md changed on power, io, audio-in, audio-out and the set. Also regenerated boards/transistor-preamp-staged/BOM.md and boards/pt2399-core/BOM.md, which use the refreshed 100nF/10uF entries (the staged one was failing its stale-BOM check).
- Execution record at docs/superpowers/plans/2026-12-25-bom-every-board-execution/: ledger.md, constraints.md, 7 briefs, reports, reviews, rereviews, task-8-extra.md, README.md (decision record, not findings; G381, G382 and the code bind). Secrets grep over the copied files: email regex, 32+ char tokens, key/secret/bearer/token/password assignments, apiKey/Authorization/.config strings, 24+ hex strings. Found only a git sha and instruction text that says not to print keys; nothing removed. Not copied: review-*.diff, task-7 mapping json, task-7-fill-lines.ts.
- Freeze guards exit 0 before both commits.

Checks
- `make -C boards/<b> check` exit 0 for the six stack boards, the set, and transistor-preamp-staged.
- boards/pt2399-core check exits 2, not for BOM staleness: the lead-span check refuses to grade (no lead length sourced for C_Disc_D5.0mm_W2.5mm_P2.50mm). Not caused by this plan; its BOM.md is current.
- Top-level `make check` stops at h7-seed-stack-controls netlist-agrees (the known G356 failure, controls board).
- Unit tier (`bun run test`): 4677 pass, 6 skip, 3 fail; the three are the known ones (print-pdf, bench-isolation, controls round-trip). At baseline.
- Integration (`bun run test:integration`): 1286 pass, 10 skip, 11 fail (633 s). No pre-plan figure was recorded anywhere in the ledger or earlier reports, so there is nothing to compare it with; I did not rerun at a pre-plan commit. The 11 failures: DRC parity on the power, bypass, audio_in, audio_out, io and seed boards (and one generic "KiCad's DRC with schematic parity" pair), the controls board's kicad-cli export, and the committed panel drawing PDF/DXF export. They are KiCad export/DRC tests; this plan touched none of that code. The local kicad-cli is 10.0.5 and the committed fixtures say 10.0.9, which is a likely cause, unconfirmed.
- Side effect: `make check` and the integration run rewrite tests/fixtures/*.net (date and tool line only); I reverted them with git checkout before each commit and did not commit them.

Totals (set order, from boards/h7-seed-stack-set/BOM.md)
- Digi-Key: 58 items, 189.25 USD. Lacks: C12, C17 (160 pF C326), C10, C15 (47 nF KEMET C315), C26, C30 (22 uF Nichicon UPJ1V220MDD), and the seed board's J1, J2 (Mill-Max 1x20 sockets).
- Mouser: 61 items, 212.56 USD. Lacks: U2 (LM2940CT-12; Mouser has no stock, it is bought at Digi-Key).
- Excluded as the owner's own: the J38/J39 bus headers (ESQ-114-14-G-D, ESQ-132-14-G-D) on all six boards, the Seed module, standoffs and screws. Bare-pad test points need no part (power TP1-TP9, seed TP14-15, audio-in TP16-19, audio-out TP20-23).
- Substitution: U2 is bought as LM2940CT-12 for the model's LM2940CT-12/NOPB (G382). Body allowances on audio-in C11/C16 and C12/C17 (5.08 mm vs 5.0).
- Upload files to use (each is the whole set order at that supplier):
  /Users/orion/work/audio-circuits-work/digital-pedal-platform/boards/h7-seed-stack-set/digikey-upload.csv
  /Users/orion/work/audio-circuits-work/digital-pedal-platform/boards/h7-seed-stack-set/mouser-upload.csv
  GitHub: https://github.com/oletizi/audio-circuits/blob/feature/digital-pedal-platform/boards/h7-seed-stack-set/digikey-upload.csv and .../mouser-upload.csv (same path with mouser-upload.csv).

Concerns
- Because the Mouser file lacks U2 and the Digi-Key file lacks six parts, the owner must place both orders to get everything.
- The 11 integration failures are unexplained against a baseline.
- The untracked drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/ was left untouched.
