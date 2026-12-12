### Task 1: Fork the model at 62f46517

**Files:**
- Create: `circuits/h7-seed-bench/`, a copy at the fork point of every `.ts` under `circuits/h7-seed-prototype/` and `blocks/`, except `layout/`. A copied file that imports `layout/` is listed in FORK.md, and either loses that import or is not copied. Then rename: `h7SeedPrototype` to `h7SeedBench`, and module comments to "h7 Seed bench board".
- Create: `circuits/h7-seed-bench/footprints.pretty/` with `Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod` and `BarrelJack_CUI_PJ-057AH_Horizontal.kicad_mod`, copied, and `footprint-library.ts` with the nickname `h7_seed_bench`. Then rename the nickname in `parts.ts`'s fpids (CR-BENCH-FORK).
- Modify: `tests/kicad/footprint-library.ts:28`, adding the bench's library as its own entry.
- Create: `tests/fixtures/h7-seed-bench/fork-point/designators.json`, the fork's `DESIGNATORS`, written by the snapshot script.
- Create: `circuits/h7-seed-bench/FORK.md`: the fork sha, every file copied or not copied with its reason, the snapshot command, and how a later carry-across to the SMD version is made (a diff against `62f46517`).
- Create: `circuits/h7-seed-bench/equivalence.ts`, `circuits/h7-seed-bench/fork/snapshot.ts`.
- Create: `tests/fixtures/h7-seed-bench/fork-point/{seed-default,board-codec}-{pot,button}.json`.
- Create: `tests/circuits/h7-seed-bench-*.test.ts`, copies of the prototype's circuit tests that read only the copied model. Classify each of the 31 `tests/circuits/h7-seed-prototype*` files and record the classification in FORK.md. Tests of `layout/`, of committed sheets, or reading `docs/h7-seed-prototype/` are not copied.
- Create: `tests/circuits/h7-seed-bench-isolation.test.ts`.
- Create: `docs/h7-seed-bench/decisions.md` (CR-BENCH-FORK, -FORK-SNAPSHOT, -REGISTRIES).

**Interfaces:**
- Produces:
  - `h7SeedBench(): Network`, `DESIGNATORS`, `PIN_NUMBERS`, `PAGE_GROUPS` and `drawingPages()` in `circuits/h7-seed-bench/board.ts`, unchanged in behaviour from the fork;
  - `interface CanonicalComponent { id: string; kind: string; value: string | null; pins: Readonly<Record<string, string>>; units: Readonly<Record<string, Readonly<Record<string, string>>>>; switching: Readonly<Record<string, readonly (readonly [string, string])[]>> | null; pot: { taper: string; ohms: number } | null }`. A pin's value is its net or `"NC"`; `switching` is position to contact pairs, normalised (CR-BENCH-FORK-SNAPSHOT);
  - `canonicalNetwork(n: Network): readonly CanonicalComponent[]`, sorted by id, in `equivalence.ts`;
  - `bun circuits/h7-seed-bench/fork/snapshot.ts <circuit-dir> <out-dir>`, which dynamically imports `<circuit-dir>/board.ts`, `manifest.ts` and `population.ts` by the path given (no static import) and writes the four fitted networks through `canonicalNetwork`.

- [ ] **Step 1:** Verify the fork point: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype` exits 0. If it does not, stop and report: the prototype changed after this plan.
- [ ] **Step 2:** Write the failing tests:
  - `h7-seed-bench-isolation.test.ts`:
    - `no bench source or test imports or reads a prototype path`: scans `circuits/h7-seed-bench/**` and `tests/circuits/h7-seed-bench*` for the three prototype path prefixes in import specifiers and in string literals passed to fs reads;
    - negative control: a fixture string with such an import is caught;
  - `canonicalNetwork is order-independent, drops footprint and mpn, and keeps switch contacts and pot taper`. Contact pairs given in either order and positions in either order canonicalise alike;
  - `the fork-point snapshots equal canonicalNetwork of the bench's own fitted networks`, for all four, while the bench is still an unmodified copy. This is the proof that the copy is faithful.

  Run them and expect FAIL.
- [ ] **Step 3:** Copy, rename, write `canonicalNetwork` and the snapshot script. Run `bun circuits/h7-seed-bench/fork/snapshot.ts circuits/h7-seed-prototype tests/fixtures/h7-seed-bench/fork-point` and record the command in FORK.md. Run the tests and expect PASS. The copied circuit tests, the population and footprint tests among them, must PASS against the bench's own library with the same counts as their originals. None is suppressed to meet the task boundary.
- [ ] **Step 4:** Full checks. Commit "h7 Seed bench board: model forked from the prototype at 62f46517" and push.

