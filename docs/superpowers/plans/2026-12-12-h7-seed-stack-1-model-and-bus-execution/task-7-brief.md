### Task 7: The bus pinout, drawn, for the owner's verdict

**Files:**
- Create: `docs/h7-seed-stack/bus-pinout/render.ts` (writes `pinout.svg` and `pinout.png`), the rendered files
- Test: `tests/circuits/h7-seed-stack-pinout-render.test.ts`

The drawing is the header seen from the front of a board: two rows of numbered pins, each labelled with its net in
plain words beside the net name, coloured by class (ground, supply, audio, switching, slow, spare), with a key. It is
rendered from `bus.ts` and nothing else.

- [ ] **Step 1: Write the failing test:** the render's SVG names every pin number once and every bus net at least once;
  rendering twice gives identical bytes.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `render.ts`; render; commit the script and the files.
- [ ] **Step 4: Owner verdict (controller).** Send `pinout.png` first. Then, in a message holding only the question:
  *"What is your verdict on this bus pinout for the h7 Seed stack?"* Record the answer verbatim as the next G entry in
  `docs/known-gaps.md`, with the pinout's sha256. A change asked for goes back to Task 5, then this task again.
- [ ] **Step 5: Commit** the record.
