Task 11 addendum: controller rulings that bind Task 11 alongside its brief

Task 11 runs in three dispatches:
- 11a: all the code, with fixture tests and fake clients, and no network.
- 11b: height requirements for the stack boards, plus height data.
- 11c: Mouser sources, refresh, `make select` on every board, and `make check`.

This file binds 11a. Where it differs from the brief, this file wins.

1. **Switch to the required path, and delete the old one.**
   - `evaluate()` in tools/bom/run.ts, and the set path (run-set.ts, set.ts), read `bomRequirements` from the same module that `bomConditions` comes from. They then use `declaredRequirements`, `checkRequirementsReview` (with `boards/<board>/requirements-review.json`), `deriveRequiredNeeds` and `requiredMisfits`.
   - Delete the old `deriveNeeds`, the old `misfits` type check (`checkType`, `typeBinds` where it is used only for that), tools/bom/substitution.ts and its tests, the `Substitution` type, and every `substitutions` key in boards/*/bom.json. Supersede means delete.
   - If nothing reads `Specs.type` once those are gone, delete the field and its parse, and remove `type` from every parts/*.json in one commit. Any `to92-by-type` or `module` physical kind matched on type then matches on the position's envelope, which is `device`. Make sure every such line has an envelope. Every bought position has one already (Task 9).

2. **bom.json picks.**
   - Use the form in the brief: `{part, site, by: "rule", selected}` or `{part, site, by: "pin", why}`.
   - The old string form is refused, and the message names `make select`.
   - A pinned part must still fit, and it must still qualify on status.
   - Extras gain an optional `requirement: { specs, why }`. They are equality-matched on the listed Specs fields and selected like lines.
   - The DIP sockets and the TO-92 socket are extras today. Give each a requirement in its bom.json (pins, rowSpacingMm, pitchMm, package) so it is selected.

3. **Re-key allowances.**
   - `allowances` in bom.json are keyed by the OLD line keys, so they match nothing now.
   - Migrate them to the new keys with a one-off script. The script is committed beside the plan's execution record and is not left in tools/. It maps each old key to the new line that holds the same designators.
   - After migrating, `checkAllowances` must find every allowance on a real line. An allowance that matches no line is refused, as it is today.

4. **Zero-ohm links.** A 0 ohm resistor has no tolerance requirement. `resistorMisfits` skips tolerance when `line.ohms === 0`, and a tolerance constraint declared on a 0 ohm position is refused at derivation, naming the position.

5. **Height check (generic; no board named in tools/).**
   - `BoardRequirements` gains an optional `bodyHeightMaxMm: { value: number; source: string }`.
   - When it is declared, a candidate for a line whose physical kind has an upright body must state `parameters["body-height-mm"]` at the datasheet MAXIMUM basis. The upright kinds are radial-electrolytic, radial-capacitor, disc-capacitor, socket-strip, pin-header, dip, to92, to220 and trimmer.
   - That height must be `<= value`. If it is unstated, the part is a misfit, with found "unstated".
   - With no declaration, there is no check.
   - Note in the code's comment that the value is the part's height above the face it sits on, matching circuits/h7-seed-stack/layout/heights.ts `above`.
   - Task 11b declares the value on the stack boards and fills in the heights. 11a only builds and tests the check.

6. **Mouser rate limit.**
   - The live check must tell "the supplier refused the request" (rate limit, HTTP 429 or 403, or the API's own error) apart from "the part is short".
   - A refused or failed lookup means no picks and no upload files are written for that run, and the message says which supplier refused and that nothing was written (Review Focus 4).

7. **No candidate at either site.**
   - A line with no qualifying candidate refuses select for that board or set. The message names the line and says why, for example "no qualifying part at Mouser or Digi-Key".
   - It never falls back silently.
   - A line the owner has excluded in bom.json is not bought, as today.

8. **Real boards between 11a and 11c.**
   - The eight real boards' bom.json files stay in the old form until 11c runs select, so their `make check` will refuse in the meantime. That is expected, and it goes in the ledger.
   - The unit tier (`bun run test`) must still pass. Any unit test that reads a real board's bom.json moves to a fixture, or is marked as depending on 11c with a comment that names this ruling.

9. **Where results go.**
   - "cheaper qualifying parts now in the catalog" in `make bom`/`make check` compares the recorded picks' cost with an offline `chooseSitePlan`, with no struck set. It changes no file.
   - `make check` prints `last live check: <date>`, or `no live check yet` when there is none.
