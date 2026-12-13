### Task 4: Part choices: through-hole parts and the codec path's footprints

**Files:**
- Create: `circuits/h7-seed-prototype/parts.ts`
- Create: `docs/h7-seed-prototype/decisions.md`
- Test: `tests/circuits/h7-seed-prototype-parts.test.ts`

Use the `part-researcher` agent for orderable parts.

**Through-hole parts to choose.** Each is named against the full-design part it replaces, as the spec's "What is left to the builder" asks.

| Function | Full-design part | Requirement |
| --- | --- | --- |
| Op-amps, the common and Seed-side stages | OPA1688 (SMD) | through-hole dual, rail-to-rail where the stage needs it |
| Relays | G6K-2F-Y (`pedal-parts.ts:132`) | through-hole DPDT; coil voltage matched to the coil supply ruling |
| Relay driver | AO3400A | through-hole N-MOSFET or BJT, with a flyback diode |
| Footswitch | Schurter LSH (SMD) | 6 × 6 through-hole tact switch (spec Decisions) |
| LED switch | AO3401A / 2N7002 | through-hole |
| MIDI IN opto, MIDI OUT driver | full design (`midi-i2c.ts`) | through-hole |
| MIDI jacks | none named | 3.5 mm TRS, through-hole (owner: Type A) |
| USB-C | `USB_C_RECEPTACLE` | through-hole, USB 2.0 |
| DC jack | `DC_JACK` | through-hole |
| Seed sockets | `MODULE_SOCKET` | 2 × (1 × 20) female, 2.54 mm, through-hole |
| Selector headers | none | 1 × 3, 2.54 mm, with shunts |
| USB data links | none | 2 × 2, 2.54 mm, with shunts |
| Spare header | none | 1 × 7, 2.54 mm: SPARE1-5 and I²C |
| Supply regulators | TPS62933F buck (SMD) | through-hole linear or module (Task 5) |
| Reverse-polarity diode | none | through-hole |
| Expression-network parts | LM66100 and others | through-hole substitutes |

Kept parts: RV16AF-41, TC-6610 if it is through-hole (check its footprint), WP7113ID, NMJ6HCD2.

**Codec-path footprints, not fitted.** Give every part of `codecBlock`, `codecSupBlock` and `saiIsoBlock`, and of the codec path's supply, ADC driver and difference amplifier (Task 6), a KiCad footprint. Each must match its data sheet's package, and each name is verified on disk.

**The oscillator.** Look for a through-hole 12.288 MHz 3.3 V oscillator that can stand in for the SG-210STF. If one exists and matches its data sheet's output and supply, its footprint goes beside the leadless one, as a second part on the same nets. The two are one `Alternative` in the manifest (Task 10): exactly one is fitted when the codec path is fitted, and neither in seed-default. The spec makes this the builder's to find. Record what was found either way.

**What `parts.ts` exports:**
- one `PartSpec` per through-hole part, with `footprint` and `mpn`;
- `CODEC_PATH_FOOTPRINTS: Readonly<Record<string, string>>`, keyed by component id within its block.

- [ ] **Step 1: Write the failing test.**
  - Every `PartSpec` in `parts.ts` has a footprint, and `isThroughHole` holds for each.
  - Every value in `CODEC_PATH_FOOTPRINTS` resolves with `footprintPadKinds`.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Research and rule. For each choice, record one entry in `docs/h7-seed-prototype/decisions.md`, labelled "Controller ruling (the owner may override)". The entry names:
  - the replaced part;
  - the data sheet: number, revision, page and URL;
  - the footprint name as found on disk;
  - one orderable source.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: through-hole part choices and codec-path footprints".

