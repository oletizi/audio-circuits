### Task 9: Controls, footswitches, LEDs, expression, HW_REV, MIDI, USB, spares, Seed sockets

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/panel.ts` (controls, footswitches, LEDs)
- Create: `circuits/h7-seed-prototype/blocks/io.ts` (expression, HW_REV, MIDI, USB, spares)
- Create: `circuits/h7-seed-prototype/blocks/seed.ts` (sockets, from `socketPads("prototype")`)
- Test: `tests/circuits/h7-seed-prototype-panel-io.test.ts`

**Requirements** (spec, "Per function" table):
- Each function sits on the contract pin the table names, using `contractNet()` for contract signals.
- Control positions carry both the pot and the button footprint, as EC-CONTROL-POSITIONS. Reuse `controlPositionNets(n)` and `CONTROL_POSITION` (`pedal-rulings.ts`).
- Each position is one `Alternative` (Task 2), `pos<n>_fit`, with options `pot: [rv_pos<n>]` and `button: [sw_btn<n>, r_pu<n>]`. The button's 10 kΩ pull-up belongs to the button option, so it is never fitted beside a pot, where it would pull the wiper towards the digital supply (`controls.ts`, button fit alone). The ids follow `VARIANT_POSITIONS` (`pedal-population.ts:99`).
- The full design leaves the fit per effect, with no default (`pedal-population.ts:13`), and the prototype keeps that. Controller ruling (the owner may override): the control fits are a build choice independent of the two audio configurations. The board test runs the population check over all 64 pot/button combinations in each configuration, and the bring-up notes say one fit per position.
- The button pull-ups' supply is not Seed pin 38. Found while revising this task: each pull-up draws 0.33 mA while its button is held, and pin 38 is unrated (S-2). They go to `3V3_PU` from Task 5.
- Footswitch series resistance is as in S-5. Each footswitch sits on its own small hung board (spec, "Outline"). It reaches the main board through the connection `FOOTSWITCH_CONNECTION` rules (`pedal-rulings.ts:214`), in through-hole parts. Both hung boards are in the model, as parts of the `panel` block.
- MIDI uses the full design's circuits with Task 4's through-hole substitutes, on two TRS Type A jacks.
- USB-C goes to pins 36/37 through a 2 × 2 data-link header `usb_links`. Pin 11 USB_EN_N drives nothing, and that is noted on the page.
- HW_REV has a divider value the full design does not use (a ruling, citing `HW_REV_STRAP`).
- The spare header carries SPARE1-5 and the two I²C pins.
- GND pins 20 and 40 are joined (S-4).

- [ ] **Step 1: Write the failing tests:**
  - every contract signal the table names reaches its function;
  - `no relay, LED, MIDI OUT or pull-up current is drawn from Seed pin 38`: trace each LED anode, relay coil, MIDI OUT loop and button pull-up to its supply net, and assert it is not the pin-38 net;
  - negative control: a fixture with a button pull-up on the pin-38 net is reported;
  - `usb_links` lies in series on both data lines.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: panel, I/O and Seed sockets".

