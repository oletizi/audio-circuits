### Task 7: Draw the power group, and the interface page

**Files:**
- Create: `drafted/h7-platform/h7-pedal/`, holding the sheets, `RECORD.md`, `repair/` and the board's tables (`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`).

- [ ] **Step 1:** Run `make draught-doctor`, then `make -C boards/h7-pedal draw`. Record each page's advisory and paper overshoot.
- [ ] **Step 2: Repair each page in this order:** interface, entry, pf, modsw, prail, ldo_vmid. For each page:
  - repair it with akcli, committing the op-lists under `repair/<block>/` and extending `replay.sh`;
  - `draughting/pages/verify.sh` exits 0, which means 0 model disagreements, 0 port labels on the wrong net, and 0 ERC errors under the one-block root;
  - render it;
  - add a `RECORD.md` section, with status UNREVIEWED and every ruling the page rests on;
  - commit and push.
- [ ] **Step 3: The controller sends each page to the owner** with a question and nothing else, as it lands. A verdict asking for a change comes before the next page.

