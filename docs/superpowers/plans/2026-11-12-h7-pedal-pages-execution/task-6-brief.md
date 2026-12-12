### Task 6: Model the power group

Blocks: entry, pf, modsw, prail and ldo_vmid. U_VMID is a whole OPA1688 dual, so this group needs Tasks 1 and 2.

**Files:** create `circuits/h7-platform/pedal/{entry,pf,modsw,prail,ldo-vmid}.ts`. Modify `pedal-board.ts` and `tests/circuits/h7-pedal.test.ts`.

**Sources:**
- `power.md` :25-63, :117-147, :437-474 and :489;
- `parts.md`'s pedal power rows;
- `chk` PWR-xx;
- the inventory's §1.3 B1–B5, which lists each part with its citation;
- U_PRAIL's network, which is the module's power network copied (`power.md`; `module/power.ts` shows the module's transcription, not a source).

- [ ] **Step 1: Write the failing tests,** for each block:
  - its parts and values, each against its cited line;
  - its ports;
  - its multi-unit parts' unit wiring: U_VMID A → VMID_L, B → VMID_R (`chk:131`).
  - For the whole group: VIN_A, VIN_MOD, 5V_A and 3V3_P each reach the blocks §1.2 lists, and no others.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement one block per commit,** each block's tests green before the next.
- [ ] **Step 4: Verify.**
  - Run the tests, typecheck, `make -C boards/h7-pedal check` and the port `verify.sh`.
  - Narrow PEDAL-POWER-PARTS-TO-MODEL to what is still unmodelled or unrated. Ratings are quantities: they close only on a check against R-PF-9, so the row stays open for those.
  - Commit and push.

