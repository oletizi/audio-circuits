Task 5 review: the bus file and its rules (8d53992f..4b7d643f)

### Spec Compliance

- ✅ Spec compliant. Every brief item has its hunk:
  - `tools/stack/bus-rules.ts:544-566` exports `BusLineClass`, `BusHeader`, `BusPin` and `busRuleViolations` with the brief's signature (args factored into `BusRuleArgs`, same shape).
  - Rules, one message per breach naming pin and net: numbering 1..2 x columns, none twice, none missing (diff 583-596); crossing net not on the bus (619); bus net crosses nothing (621); unclassed (622); audio needs a ground neighbour and no switching neighbour (625-633); supply/ground on max(2, ceil(I/A)) pins, missing current refuses (635-651); USB pair on neighbouring pins, each data pin beside ground (653-665).
  - `circuits/h7-seed-stack/bus.ts` exports `BUS_HEADER`, `BUS_PINS`, `NET_CLASSES`, `RAIL_AMPS` (diff 58-210). Rail currents are derived in code from `supplies.ts`, with a throw for a 3V3 load on no branch (bus.ts diff 169-183). VREF_A's source deviation is recorded in CR-STACK-BUS and has been ruled on (progress.md, concern 1).
  - `tests/stack/bus-rules.test.ts` has the compliant case and every negative control the brief names: audio without ground (443), audio beside a relay drive (447), rail on one pin (454), GND on one pin (468), crossing net missing (473), non-crossing net present (477), pin numbered twice (486), USB pair split (499). It adds further controls: current-sized rail, missing current, unclassed, outside pin, USB without ground, USB partner missing.
  - `tests/circuits/h7-seed-stack-bus.test.ts:318-327`: `[]` for all 64 fits, and issue 41's three removals each produce the exact "crossing net ... is not on the bus" message, with a guard that the net was on the bus first.
  - Header: 2-row 2.54 mm, MPN and per-pin current cited to F-212 (bus.ts diff 42-64). Column count asserted equal to a computed lower bound with four spares (test 338-351). Exactly 4 null pins (75-78).
- ⚠️ Cannot verify from the diff: "the pinout is one source file the model, every board and the rig read; no board restates it". Nothing reads `bus.ts` yet. A later task must make board pin maps import `BUS_PINS`, and the "board's pin map differs from the bus file" check also belongs to a later task.

### Strengths

- `busRuleViolations` is circuit-agnostic. Its adjacency is one small exported function (`neighbourPins`, diff 569-572), and the stack test reuses that same function rather than re-deriving it.
- The minimality claim can fail. The test computes a real lower bound: supply pins, plus one pin per signal net, plus ground pins at no fewer than ceil(needing-ground / 3), since a ground pin has at most three neighbours. It then asserts equality with the header's columns. The pinout passes the rules at that count, so the column count is shown to be the least.
- The 3V3 branch currents are held by test to `rail3v3Budget().faultedA` (test 377-380), so a load cannot be dropped or counted twice. A load on no branch throws, and the message names what to fix (bus.ts diff 173-179).
- The seam between the two parts is handled conservatively. The rules count adjacency across the gap, which only makes the switching rule stricter there. A separate test (353-375) forbids any audio or USB data pin from relying on a ground across the gap.
- The USB pair-split control places DM diagonally from DP (pins 6/7), so the same control also checks that diagonals are not counted as neighbours.

Named risk (a): each net's class against what it carries. I checked `circuits/h7-seed-bench/blocks/io.ts`, `panel.ts`, `bypass.ts`, `audio-in.ts` and `audio-out.ts`. The class lists total 61 nets, which matches Task 4's 61 crossing nets, and the bus test requires every bus net to be classed.
- No audio-carrying net is classed slow or supply. The 12 signal nets classed audio are the jack, relay-to-stage and Seed audio nets. VMID_PROTO is the bias every level stage rides on (audio-in.ts:89-94, audio-out.ts:108-112), so classing it audio is the cautious call.
- POS1-6 are 10 k / 100 nF filtered nodes to ADC pins (panel.ts:13-21). EXPR_*, io_EXP_* and HW_REV (a VREF_A divider with 100 nF, io.ts:122-124) carry no audio. Slow is right for all of them.
- No relay, LED, MIDI or USB net is classed audio. RELAY_EN drives Q_BYP's gate (bypass.ts:17, 73). LED1/2 drive the LED FET gates (panel.ts:30-33). The MIDI, UART and USB nets are switching.
- io_VBUS goes only to the sense divider; the receptacle comment says "VBUS on no rail" (io.ts:161, 174). Classing it switching is therefore right, and the two-pin supply rule correctly does not apply. USB_VBUS_SENSE is filtered by c_vbus_sense on io (io.ts:176), so slow holds. The CC and shield nets as switching are cautious calls I accept.
- Concern 5 (class calls): accepted, with the one Minor below on the switched-load supplies.

Named risk (b): adjacency against the stated numbering, including the seam. `neighbourPins` returns n-2, n+2 and n+1 (odd) or n-1 (even), clipped to 1..total. That matches "odd pins one row, even the other; n beside n-2, n+2 and its pair across", with no diagonals. Part 1 is columns 1-20 (pins 1-40) and part 2 is columns 21-39 (pins 41-78). The rules treat 39-41 and 40-42 as neighbours across the gap. That is stricter for the switching rule, and the cross-part ground test covers the permissive direction. I hand-checked every audio pin (1, 4, 5, 7, 10, 11, 13, 16, 17, 19, 22, 23, 25) and every USB data pin (28-31) against the reported table. Each has a ground at n±2 or across, and none has a switching neighbour. Pin 27 GND beside 28 USB_DP is not a breach, because the rule applies only to audio pins. All of these sit in part 1.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. `circuits/h7-seed-stack/bus.ts` diff 136: V_COIL, V_LED and V_MIDI are classed `supply`, yet each carries its load's switched current. V_MIDI carries the MIDI OUT current loop at UART rate, V_LED the LED current as LED1/2 switch, and V_COIL the relay coil pulses. The spec's rule keeps audio apart from "relay drives, LEDs, MIDI". These rails meet it today only because the pinout puts them at pins 63-70, far from any audio pin. No rule or test would catch a later reshuffle that put V_MIDI beside an audio line. Fix: either add a test that no audio pin neighbours these three, or record in CR-STACK-BUS that they are switched-load supplies placed away from audio by choice. CR-STACK-BUS does not mention them now.
2. Concern 6, USB pairs found by the `_DP`/`_DM` suffix (`tools/stack/bus-rules.ts` diff 574-581): accepted given the fixed interface. The rule is loud for a false match (a non-USB `_DM` net would be held to the pair rule and refuse visibly). It is silent for a USB pair named otherwise. The stack test (test 333-336) pins the matches to the expected four, but it cannot catch a USB data net that does not match. That is a blind spot in the generic tool, not in this bus. The comment at diff 537-540 already says so; no change needed unless a later circuit names its pair differently.
3. `circuits/h7-seed-stack/bus.ts` diff 31: "`NET_CLASSES`: each bus net's class, read from the parts on the net (`crossingNets` over `h7SeedStack`)" reads as if the classes were derived in code. They are a hand-written table of judgments (CR-STACK-BUS). Reword to say the classes are judged from the parts on each net and recorded in CR-STACK-BUS.
4. Not a rule breach: pin 11 SEED_AUDIO_IN_L is beside pin 13 SEED_AUDIO_OUT_L, and pin 17 SEED_AUDIO_OUT_R is beside pin 19 FX_OUT_R. An input next to a gained output is a possible coupling path. Both are low-impedance nodes at 2.54 mm on a short header, so I expect it to be negligible. Noted only for the first stack's noise measurement, which CR-STACK-BUS already names as the check.
5. `tools/stack/bus-rules.ts` diff 588: a non-integer pin is reported as "outside the header's pins 1 to N". This is a slightly misleading message for a case that cannot arise from `BUS_PINS`.

### Assessment

**Task quality:** Approved

**Reasoning:** The checker implements every brief rule with adjacency that matches the stated two-row numbering, including the seam. The stack's pinout passes it for all 64 fits at a column count shown to be the least. Every net's class matches what it carries in the bench model. The remaining points are a gap in the class taxonomy for the switched-load supplies and wording.
