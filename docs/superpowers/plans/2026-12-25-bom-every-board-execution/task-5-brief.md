### Task 5: Digi-Key and Mouser upload files

**Files:**
- Create: `tools/bom/upload.ts`
- Modify: `tools/bom/run.ts`, `tools/bom/run-set.ts`, the `check` hook (`checkBoardBom`, and a set equivalent)
- Test: `tests/bom/upload.test.ts`

**Interfaces:**
- Produces: `uploadFiles(items, plan): ReadonlyMap<string, string>` - supplier file name -> CSV text, for the suppliers
  that have a documented BOM upload: `digikey-upload.csv`, `mouser-upload.csv`, written beside `BOM.md`.
- Behaviour: each file is the WHOLE order at that supplier: every bought item that has a source from it, at the
  quantity the buy plan suggests for that source, its supplier part number (`sku`), manufacturer part number, and a
  customer reference naming board(s) and designators. `BOM.md` states each supplier's order total and lists the items
  that supplier does not carry, so the owner can order from one site or split. Column layout and header text come from
  each supplier's own BOM-upload documentation; cite the URL and the date read in `upload.ts`'s comment. An item with no
  `sku` at a supplier refuses (naming the catalog entry) rather than being written without one.
- `check` fails when a committed upload file differs from a fresh rendering.

- [ ] **Step 1: Failing tests:** `each supplier file lists every item it carries at the plan's quantity`; `an item only
  at Mouser is absent from the Digi-Key file and named in BOM.md as not carried there`; `a source with no sku refuses`;
  `a customer reference names the boards and designators`; `check reports a stale upload file`.
- [ ] **Step 2:** `bun test ./tests/bom/upload.test.ts` - FAIL.
- [ ] **Step 3:** implement.
- [ ] **Step 4:** PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

