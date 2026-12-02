### Task 12: Assembly and bring-up notes, and the execution record

**Files:**
- Create: `docs/h7-seed-prototype/bring-up.md`
- Create: `docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/README.md`

**`bring-up.md` carries:**
- the shunt positions for each configuration;
- the USB operating rule, verbatim from the spec: USB data links off, or the cable unplugged, before reset or bootloader entry and while the ROM or Daisy bootloader runs; joined only once the owner's application runs;
- ST-Link as the expected load path;
- the Seed's USB reached from the underside;
- one fit per control position, pot or button, with the pull-up fitted only with a button;
- the trimmer settings for Rev5 and the board codec, from the model;
- for Rev7, and for any check Task 7 or 8 reported `open`, a calibration done before any full-scale signal:
  - every Seed-side trimmer starts at minimum gain;
  - with a small, known test level at the jack, measure the level at the Seed's header pin and read the level the firmware reports. Firmware is the owner's; this step only reads what it reports;
  - work out the header-to-codec transfer from those readings, and check it against the provisional bounds in `levels.ts`;
  - raise the trim towards full scale only within the setting that keeps the pin inside its absolute maximum;
  - record the measured figures, so `levels.ts` can turn the provisional figure into a verified one.

- [ ] **Step 1:** Write both files. The execution record says it is not findings, and that the rulings in `docs/h7-seed-prototype/decisions.md` bind.
- [ ] **Step 2:** Run `bun test`, `bun run typecheck` and `verify.sh`. Expected: green, and 17 `PASS`.
- [ ] **Step 3:** Commit: "h7 Seed prototype: bring-up notes and the plan's execution record".
