Task 5 review: the pedal's blocks and board skeleton (9f95549..00ce273)

### Spec Compliance

- ✅ Spec compliant. All four listed files created: circuits/h7-platform/pedal/build.ts (19 PEDAL_BLOCKS with controls_a/controls_b, the brief's exact list and group split), pedal/nets.ts, pedal/interface.ts; pedal-board.ts with h7Pedal, BLOCKS, DESIGNATORS, PIN_NUMBERS, PAGE_GROUPS, drawingPages; boards/h7-pedal/perfboard.json kind "pcb"; tests/circuits/h7-pedal.test.ts. All four Step 1 tests are present: the skeleton validates (h7-pedal.test.ts:70), the interface signal/NC checks (:89-126), one block and one designator per component (:147-158), provenance with an empty-provenance control (:161-185).
- Extra, judged acceptable: circuits/h7-platform/socket-pads.ts, shared with module/interface.ts (controller ruling), plus SOCKET_ONLY_NETS (controller ruling) and boards/h7-pedal/Makefile, which the board directory needs.
- ⚠️ Cannot verify from the diff: whether SHARED_NETS' `blocks` lists are correct. They are claims that Tasks 6, 8 and 10 must test, and nothing in this task exercises them beyond "names only ruled blocks". The controller should make sure those tasks' briefs carry a "reaches these blocks and no others" test.

### Strengths

- The pad mapping is single-sourced. socket-pads.ts:89-107 is the old module loop moved verbatim: same branch order, same `[...nets].sort()` ports, and only the error text gained the board name and a fix hint. So the module and the pedal cannot drift apart.
- The interface controls are exact-string assertions against checkInterface's real messages (interface-check.ts:93 and :103). Each mutates one pad of the real network, so they would fail if the check went silent.
- SOCKET_ONLY_NETS is tested in both directions. The root ports must equal the list exactly, with one pin each (test :129-134), and every unlisted signal must have two or more pins (:138-143). A forgotten removal and a premature removal each fail.
- The provenance check resolves every citation: the file exists, the line exists and is not blank, and each ruling is a heading. Each of its four controls covers a distinct failure.
- The document-named nets are tested against the text of their cited lines (test :196-205), so a mis-cited line fails.

### Named-risk checks (one each)

1. **Contract pins vs pads.** I read circuits/h7-platform/module-interface.json for pins 1, 4, 8, 11, 15, 16, 17, 18, 19, 20, 21, 22, 32, 38, 39 and 40. The results were SPARE1, LED2, RELAY_EN, USB_EN_N and MIDI_UART_RX; 16-19 reservedCompatibility with a null signal; 20 GND; 21 VREF_A; 22 POS1; 32 CODEC_DOUT; 38 3V3_D; 39 VIN_MOD; 40 GND. contract.ts:89-94 `socketPadFor` maps n<=20 to J_MOD_A pad n and n>=21 to J_MOD_B pad n-20, which agrees with architecture.md:127. socketPads therefore places pin 20 GND on J_MOD_A pad 20, pin 21 VREF_A on J_MOD_B pad 1 and pin 40 GND on J_MOD_B pad 20, and pins 16-19 are NC. The pin-by-pin test (h7-pedal.test.ts:92-108) asserts all 40 pads against the contract with an independent n / n-20 calculation, and counts 36 bound and 4 reserved. The cited lines also check out: architecture.md:181 (spares), :288 (rule 3), :292 (rule 7), :294 (rule 9) and parts.md:158 (801-43-020-10-012000) each say what they are cited for. PASS.
2. **The checkInterface controls.** interface-check.ts:91-105. A wrong net hits the `expected net` branch; on a non-carrier board, a reserved pin given a net hits the `reserved pin must be nc on a pedal` branch. The test asserts both exact messages (test :110-115). PASS.
3. **The module's network is unchanged.** The socket-pads.ts body is the deleted module loop, identical in effect, and the ports are the same sorted set. The report says the h7-module and h7-module-blocks tests and verify-root.sh pass and no drafted file changed. I did not re-run them. PASS on reading.
4. **CR-PEDAL-BLOCKS / CR-PEDAL-NETS.** Both are labelled "Controller ruling (the owner may override)" and carry "Costs if wrong", Set by and Carried in (decisions.md:2103, :2120); the test checks the label and costs. The inventory's "name not given" rows are inventory:55 (D_MIN cathode), :68 (follower outputs) and :72 (codec-side SAI). All are ruled: VIN_MSW, IN_FOLLOW_L/R, and BCK/LRCK/DOUT/DIN_CODEC. Task 3 ruled none of these nodes: a grep of pedal-rulings.ts and pedal-population.ts for VIN_MSW, FOLLOW, BCK, LRCK, VOUT, D_MIN and C_AC finds no conflicting name. The names Task 3 did rule are kept unchanged: VIN_FB at CR-PEDAL-FB-IN (decisions.md:1903), IN_RF_L/R at pedal-rulings.ts:104, POSn_NODE, FSWn_SW and MIDI_PIN4/5. The VOUT "_P/_N" alternative appears only in prose, in CR-PEDAL-NETS' Costs if wrong (decisions.md, CR-PEDAL-NETS "Costs if wrong" bullet). A grep of pedal/ and nets.ts finds no `_P` or `_N` alternative in code; nets.ts:100-103 declare the four names once. It is therefore a recorded rename condition, not a fallback. PASS.
5. **The provenance control.** tests/circuits/h7-pedal-provenance.ts:212-222: an empty or absent source returns a problem. Test :167-174 asserts the exact message for both the empty and the absent case. PASS.
6. **Sizes and casts.** The largest new file is h7-pedal.test.ts at 250 lines, then nets.ts at 158. A grep of the added lines for `any`, `as <Type>` and ts-ignore finds only `as const` (pedal/build.ts:21), which is a literal-narrowing assertion, not a cast. PASS.

### Issues

#### Critical (Must Fix)
None.

#### Important (Should Fix)
None.

#### Minor (Nice to Have)
- tests/circuits/h7-pedal.test.ts:138-143: the test "every other contract net reaches a pedal part besides its pad" is satisfied for GND by its two socket pads alone (J_MOD_A 20 and J_MOD_B 20 give 2 pins), so its name overstates what it holds today. Either rename it to "has two or more members", or count non-socket members.
- tests/circuits/h7-pedal-provenance.ts:197-198: the check proves a citation resolves, not that the cited line supports the claim, so `parts.md:158` would pass on any part. This is inherent in a mechanical check; state that limit in the file's header comment so later groups do not read a pass as verification.
- circuits/h7-platform/pedal/nets.ts:100-103: VOUTL+/- etc. take `kind: "ruling"` although their names come from schematic-checklist.md:110. The reason is that the line writes U+2212, so the text test cannot match. A `document` source with a `written` field carrying the U+2212 form, built in code, would keep the citation testable. Optional.
- decisions.md CR-PEDAL-NETS, "Costs if wrong": "the four output nets take `_P` and `_N` suffixes" decides the rename in advance. When the condition fires, the change should still be recorded as an amendment of this ruling, not applied silently. Consider wording it as "would take".

### Assessment

**Task quality:** Approved

**Reasoning:** The interface block is pinned pad by pad against the contract, with controls that would really fail. The shared pad builder keeps the module's network identical. Both rulings are labelled, costed and tested, and the socket-only mechanism is tested in both directions. The findings are naming and documentation polish only.
