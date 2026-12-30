Task 5 report: the bus file and its rules

Status: DONE_WITH_CONCERNS (see Concerns: VREF_A's current, and the header's current rating / row length).

Commits (all on feature/digital-pedal-platform, pushed; guard `git diff --quiet 1d87b315 HEAD -- ...` exit 0 before each):
- 2c7e5526 generic rule checker `tools/stack/bus-rules.ts` + `tests/stack/bus-rules.test.ts`
- 7b93e34c `circuits/h7-seed-stack/bus.ts`, `tests/circuits/h7-seed-stack-bus.test.ts`, CR-STACK-BUS in
  `docs/h7-seed-stack/decisions.md`
- 4b7d643f test names: figures moved out of names into a named constant

Files
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tools/stack/bus-rules.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/bus.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/stack/bus-rules.test.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/circuits/h7-seed-stack-bus.test.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/docs/h7-seed-stack/decisions.md (CR-STACK-BUS)

Interfaces: exactly as the brief (`BusLineClass`, `BusHeader`, `BusPin`, `busRuleViolations`). Extra exports:
`neighbourPins(n, total)`, `usbPartner(net)`, `BusRuleArgs` in bus-rules.ts; `BUS_HEADER_PARTS` in bus.ts.

TDD evidence
- bus-rules RED 1: module not found. RED 2 (true, assertion-level): stub returning [] -> 1 pass, 14 fail (every
  negative control failed, the compliant case passed). GREEN: 15 pass, 0 fail.
- stack bus RED: bus.ts moved aside -> 0 pass, 1 fail (module error). GREEN: 7 pass, 0 fail. Assertion-level evidence that
  the stack test can fail, by mutation probe on the real pinout: swapping POS1 (pin 14) with LED1 (pin 55) gives two
  "audio pin ... is beside switching pin 14 (LED1)" messages; swapping pins 28/29 gives "USB pair io_USB_C_DP /
  io_USB_C_DM is not on neighbouring pins". Review issue 41's three controls each produce "crossing net ... is not on the
  bus" (in the test).
- `bun run typecheck`: clean. Related tests (bus, bus-rules, crossing, crossing-nets): 31 pass, 0 fail.
- Full suite (`bun test --timeout 60000`, at 7b93e34c plus the test-name rename): 5246 pass, 16 skip, 0 fail, 5262 tests
  across 480 files (baseline: 0 fail, 16 skip).

The rules (one message per breach, naming pin and net)
- pins numbered 1..2 x columns, none twice, none missing (a spare is listed with net null), none outside;
- every crossing net on a pin; every bus net a crossing net; every bus net classed;
- audio pin: a ground neighbour, and no switching neighbour (neighbours: n-2, n+2, pair across; no diagonals);
- supply and ground nets: at least max(2, ceil(railAmps / amps_per_pin)) pins; a supply/ground net with no railAmps
  entry refuses with a message naming it (not defaulted);
- USB pairs: recognised by name suffix `_DP`/`_DM` (the interface carries no pair list); the pair on neighbouring pins,
  each data pin with a ground neighbour, a data net with its partner missing reported. The stack test asserts this
  convention finds exactly USB_DP/USB_DM and io_USB_C_DP/io_USB_C_DM. Note there are TWO USB pairs on the bus (Seed side
  io<->seed, receptacle side controls<->io); both are held to the rule.

The header
- Samtec ESQ elevated socket, lead style -14 (Samtec lists it as the PC/104 "Stackthrough" part), gold -G, double row -D.
  Source read: Samtec sheet F-212 "ESW, ESQ SERIES ELEVATED SOCKET", one page, Farnell copy
  https://www.farnell.com/datasheets/1596098.pdf. Current rating table, 6 positions (2x3) powered: 6.9 A at 20 C, 6.0 A
  at 40 C, 5.3 A at 60 C, 3.5 A at 95 C; `amps_per_pin` is the 95 C row. Samtec's own site returned 403/429 and Arrow's
  copy of the newer sheet (F-226) timed out twice.
- F-212 offers 01 thru 36 pins per row. The least column count the rules allow is 39 (the test computes the bound and
  asserts equality), so the header is two parts end to end: ESQ-120-14-G-D + ESQ-119-14-G-D (`BUS_HEADER_PARTS`;
  `BUS_HEADER.mpn` joins them). A test holds every audio and USB data pin's ground neighbour to the same part, so nothing
  relies on adjacency across the gap.
- Minimality: lower bound = supply pins (8 rails, each max(2, ceil(I/A))) + one pin per other net + ground pins
  (max of its sizing and ceil(pins needing ground / 3), as a ground pin has at most three neighbours) + 4 spares;
  columns = ceil(bound / 2). The pinout meets the bound exactly: 6 ground pins serve 13 audio + 4 USB data pins, and the
  header has exactly 4 reserved spares.

Rail currents (computed in bus.ts, values from a probe run, A)
| net | figure | source |
| --- | --- | --- |
| V_COIL | 0.1099 | supplies.ts rail3v3Loads "relay coils, two", faulted |
| V_LED | 0.040 | "LEDs, two" |
| V_MIDI | 0.1523 | MIDI OUT loop (faulted, shorted cable), Q_MIDI gate pull-up, MIDI OUT buffer, MIDI IN receiver |
| 3V3_PU | 0.0027 | button and footswitch pull-ups |
| VA_PROTO | 0.0291 | railVaBudget().totalA |
| VIN_MOD | 1.0 | bound: SCHOTTKY.ratedA, power_d_mod's 1N5819 rating (no Seed current in supplies.ts) |
| power_VIN_JACK | 1.1927 | VIN_MOD bound + vin9vCurrent(9 V x 0.95) |
| GND | 1.1927 | = power_VIN_JACK (all supplied current enters at the jack) |
| VREF_A | 0.015 | NOT supplies.ts: pin21.ts VREF_A_LIMITS.maxTransientA (contract limit) - deviation |
The four 3V3 branches are held by test to sum to rail3v3Budget().faultedA (each load counted once; a load on no branch
throws). At 3.5 A per pin every rail needs only the two-pin minimum.

Classes (judgment; non-obvious ones recorded in CR-STACK-BUS with reasons)
- ground: GND
- supply: VA_PROTO, VREF_A, VIN_MOD, power_VIN_JACK, V_COIL, V_LED, V_MIDI, 3V3_PU
- audio: bypass_IN_TIP_L/R, FX_IN_L/R, SEED_AUDIO_IN_L/R, SEED_AUDIO_OUT_L/R, FX_OUT_L/R, bypass_OUT_JACK_L/R, VMID_PROTO
- switching: USB_DP/DM, io_USB_C_DP/DM, io_USB_CC1/2, io_VBUS, io_USB_SHIELD, EXP_I2C_SCL/SDA, MIDI_UART_TX/RX,
  io_MIDI_OUT_TIP/RING, io_MIDI_IN_TIP/RING, LED1, LED2, RELAY_EN, SPARE1-5
- slow: POS1-6, EXPR_TIP, EXPR_DETECT, io_EXP_TIP_J, io_EXP_RING, io_EXP_RN, HW_REV, FSW1, FSW2, USB_VBUS_SENSE

The pinout (column = header column; odd pins one row, even pins the other)
| col | pin | net | class | pin | net | class |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | bypass_IN_TIP_L | audio | 2 | VA_PROTO | supply |
| 2 | 3 | GND | ground | 4 | FX_IN_L | audio |
| 3 | 5 | bypass_IN_TIP_R | audio | 6 | VA_PROTO | supply |
| 4 | 7 | FX_IN_R | audio | 8 | VREF_A | supply |
| 5 | 9 | GND | ground | 10 | SEED_AUDIO_IN_R | audio |
| 6 | 11 | SEED_AUDIO_IN_L | audio | 12 | VREF_A | supply |
| 7 | 13 | SEED_AUDIO_OUT_L | audio | 14 | POS1 | slow |
| 8 | 15 | GND | ground | 16 | FX_OUT_L | audio |
| 9 | 17 | SEED_AUDIO_OUT_R | audio | 18 | POS2 | slow |
| 10 | 19 | FX_OUT_R | audio | 20 | POS3 | slow |
| 11 | 21 | GND | ground | 22 | bypass_OUT_JACK_R | audio |
| 12 | 23 | bypass_OUT_JACK_L | audio | 24 | POS4 | slow |
| 13 | 25 | VMID_PROTO | audio | 26 | POS5 | slow |
| 14 | 27 | GND | ground | 28 | USB_DP | switching |
| 15 | 29 | io_USB_C_DP | switching | 30 | USB_DM | switching |
| 16 | 31 | io_USB_C_DM | switching | 32 | GND | ground |
| 17 | 33 | io_USB_CC1 | switching | 34 | io_USB_CC2 | switching |
| 18 | 35 | io_VBUS | switching | 36 | io_USB_SHIELD | switching |
| 19 | 37 | USB_VBUS_SENSE | slow | 38 | POS6 | slow |
| 20 | 39 | EXPR_TIP | slow | 40 | EXPR_DETECT | slow |
| 21 | 41 | io_EXP_TIP_J | slow | 42 | io_EXP_RING | slow |
| 22 | 43 | io_EXP_RN | slow | 44 | HW_REV | slow |
| 23 | 45 | FSW1 | slow | 46 | FSW2 | slow |
| 24 | 47 | EXP_I2C_SCL | switching | 48 | EXP_I2C_SDA | switching |
| 25 | 49 | MIDI_UART_TX | switching | 50 | MIDI_UART_RX | switching |
| 26 | 51 | io_MIDI_OUT_TIP | switching | 52 | io_MIDI_OUT_RING | switching |
| 27 | 53 | io_MIDI_IN_TIP | switching | 54 | io_MIDI_IN_RING | switching |
| 28 | 55 | LED1 | switching | 56 | LED2 | switching |
| 29 | 57 | RELAY_EN | switching | 58 | SPARE1 | switching |
| 30 | 59 | SPARE2 | switching | 60 | SPARE3 | switching |
| 31 | 61 | SPARE4 | switching | 62 | SPARE5 | switching |
| 32 | 63 | V_LED | supply | 64 | V_LED | supply |
| 33 | 65 | V_MIDI | supply | 66 | V_MIDI | supply |
| 34 | 67 | 3V3_PU | supply | 68 | 3V3_PU | supply |
| 35 | 69 | V_COIL | supply | 70 | V_COIL | supply |
| 36 | 71 | VIN_MOD | supply | 72 | VIN_MOD | supply |
| 37 | 73 | power_VIN_JACK | supply | 74 | power_VIN_JACK | supply |
| 38 | 75 | spare | - | 76 | spare | - |
| 39 | 77 | spare | - | 78 | spare | - |
Columns 1-20 are ESQ-120 (part 1), 21-39 ESQ-119 (part 2).

Concerns
1. VREF_A has no current in supplies.ts (the brief's resolution allowed only supplies.ts, else NEEDS_CONTEXT). I used
   the contract's VREF_A transient limit from circuits/h7-seed-bench/pin21.ts (VREF_A_LIMITS.maxTransientA), which the
   bench's own budget test holds pin 21's loads under, and recorded the deviation in CR-STACK-BUS. It does not change the
   pin count (two-pin minimum governs). Controller: accept, or rule another source / reclassify.
2. VIN_MOD is sized by a bound (the series 1N5819's 1.0 A rating), not a Seed figure; derived in code from supplies.ts
   with the calculation cited, as the resolution allows. GND = power_VIN_JACK by the same bound.
3. The header: the F-212 sheet read is the 2012 one. Its current table is headed "ESW mated with TSW"; no separate ESQ
   mated with ESQ (stacking) figure is stated. Newer sheet F-226 could not be fetched (a search summary claims 5.7 A
   per pin, 2 pins powered, for ESQ mated with TSW; not read, not used). F-212's 36 per row forces two parts; a newer
   sheet may allow one part. Recorded as Open in CR-STACK-BUS. No footprint was named, so no KiCad library check was due.
4. Class judgments to review: VMID_PROTO as audio; io_VBUS/CC/shield as switching; FSW1/2 as slow; SPARE1-5 and the
   expansion I2C as switching.
5. USB pairs are found by the `_DP`/`_DM` name convention because the fixed interface carries no pair list; the stack
   test pins that the convention finds exactly the bus's two pairs.
