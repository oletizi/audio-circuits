### Task 10: The board

**Files:**
- Create: `circuits/h7-seed-prototype/board.ts`
- Create: `circuits/h7-seed-prototype/manifest.ts`
- Create: `boards/h7-seed-prototype/perfboard.json`
- Create: `boards/h7-seed-prototype/Makefile`, following `boards/h7-pedal/`
- Test: `tests/circuits/h7-seed-prototype-board.test.ts`

**Interfaces:**
- Produces:
  - `h7SeedPrototype(): Network`, composing every block with `include()`, each port bound to the root net of its own name;
  - `DESIGNATORS`, `PIN_NUMBERS` and `PAGE_GROUPS`, one page per block;
  - `drawingPages()`, which is `drawingPagesFromNetwork(...)`;
  - `MANIFEST: PopulationManifest`:
    - seed-default: the whole codec path not fitted, the oscillator alternative on its empty option, every selector on `seed`, `usbLinks` `"off"`;
    - board-codec: the codec path fitted except the unchosen oscillator, exactly one oscillator chosen, every selector on `codec`, `usbLinks` `"off"`;
    - the six `pos<n>_fit` alternatives (Task 9), swept by the test rather than fixed;
  - `AUDIO_PATHS`, as waypoint chains (Task 2):
    - `seed`: each input jack, through the relay contact in the effect position, the common input stage, `sel_in_*` and the Seed-side level stage, to socket pin 16 or 17. Each socket pin 18 or 19, through the Seed-side level amplifier, `sel_out_*`, the common output stage and the relay contact, to the output jack;
    - `codec`: the same, with the ADC driver to the PCM3060's VIN pins, and the difference amplifier from its VOUT pins;
    - `digital`: each SAI line from the PCM3060 pin, through the isolation buffer, to socket pins 32–35, and the oscillator to the codec's clock pin;
    - all of these are checked with the relays energised, in the effect position. Bypass is checked on its own (Task 8, coils off), and is never accepted as an audio path.

- [ ] **Step 1: Write the failing tests:**
  - `populationFindings(h7SeedPrototype(), MANIFEST, dir, AUDIO_PATHS)` is empty, for every one of the 64 control-fit combinations;
  - negative control: `pos1_fit` set to pot with `r_pu1` still fitted is reported;
  - negative control: both oscillators chosen in board-codec is reported;
  - `checkInterface(h7SeedPrototype(), "prototype", sockets).mismatches` is empty;
  - `Seed default leaves the USB data links off`;
  - every component has a footprint;
  - `drawingPages()` returns one page per block.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests, then `bun test`, `bun run typecheck` and `verify.sh`. Expected: PASS, and 17 `PASS`.
- [ ] **Step 5:** Commit: "h7 Seed prototype: the board, its manifest, and its drawing pages".

