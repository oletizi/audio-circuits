### Task 3: Manufacturer models, fetched by checksum

**Files:**
- Create: `cad/models/vendor.json`, `tools/cad/vendor.ts`
- Modify: `make/cad.mk` (`cad-models:` runs `bun tools/cad/vendor.ts --all`), `.gitignore` (`.tools/` already covers `.tools/cad-models/`; confirm)
- Test: `tests/cad/vendor.test.ts`

**Interfaces:**
- Consumes: `Transform`, `DimCheck`, `checkDims`, `runGeometry` (Task 2).
- Produces: `interface VendorModel { name: string; mpn: string; manufacturer: string; url: string; sha256: string; fetched: string; terms: string; transform: Transform; checks: DimCheck[] }`; `loadVendorManifest(file?: string): VendorModel[]`; `vendorModelPath(name: string): string` (fetches if absent; verifies sha256 on every call; throws on mismatch with URL, expected, actual, and "update cad/models/vendor.json").

Entries, each with the manufacturer's public URL, found and fetched in this task: **Neutrik NMJ6HCD2** (neutrik.com product page download), **Electrosmith Daisy Seed** (the 3D model linked from Electrosmith's Seed documentation; record which Seed revision it models), **Hammond 1590N1** (hammfg.com). `terms` is what the download page shows, verbatim, or `"none shown"`. Each entry's `checks` hold at least the overall body size from the part's datasheet, so an offset origin fails (Review Focus 4).

**The Daisy Seed entry's checks are the Seed3's**, from Electrosmith's Seed3 datasheet: board outline, header row positions and pin length below the board. If Electrosmith's downloadable model is of an earlier Seed and fails them, it is not used; a Seed3 model is generated in Task 4 from the datasheet instead, and the manifest entry says why.

- [ ] **Step 1: Write the failing tests**: `a checksum mismatch is refused with both hashes and the URL` (manifest fixture pointing at a local `file://` path with a wrong sha); `an unknown name is refused, listing the known names`; `every manifest entry downloads and matches its sha256` (network; fails loudly offline, naming `make cad-models`); `every manifest entry passes its dimension checks`.
- [ ] **Step 2: Run** `bun test tests/cad/vendor.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `vendor.ts`; fetch each model once, record sha256 and date in `vendor.json`.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** "CAD: manufacturer models fetched by checksum (NMJ6HCD2, Daisy Seed, Hammond 1590N1)".

