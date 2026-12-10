Task 10 fix round 1 re-review (2b37aa8..537aac7)

### Finding Verdicts

- **I1. symbolPinConnection numbered a dual op-amp with the single op-amp kind table** - ADDRESSED. draughting/pages/cross-page-drivers.ts now numbers every pin of the component with `pinNumberFor` (multi-unit through `symbolPins`), keeps the pins that get the entry's number, and returns a `SymbolPinResolution` (net or problem). tests/draught/cross-page-pin-resolution.test.ts: 7 pass. Mutation check: replacing the `pinNumberFor` call with the kind-table numbering (`board.pinNumbers[kind]?.[pin] ?? pin`) in a scratch edit made 4 of the 7 fail (pins 2/4/5 and 1/7/8 cases and both checkCrossPageDrivers cases, including the 5V_A-on-U18-pin-5 refusal); file restored from a scratchpad copy, `git status` clean afterwards.
- **M1. analog.md:184 vs AIO-21 disagreement unrecorded** - ADDRESSED. Recorded on the PESD line of CR-PEDAL-ANALOG-READINGS (decisions.md diff, with the reading and cost if wrong) and in the ESD constant and header of jacks-byp.ts.
- **M2. R_O clause states one reading of AIO-11** - ADDRESSED. Second reading added on the R_O line; "under either reading R_O stays".
- **M3. Rulings depart from the entry form; NETS-AMENDED has no Alternatives** - ADDRESSED. Alternatives (1)-(3) added to CR-PEDAL-NETS-AMENDED; Why clause on the Label line of all three.
- **M4. 22M proven at two points** - ADDRESSED. tests/kicad/value-notation.test.ts adds 12.5M, 15M format and 22.1M refused.
- **M5. "Driver" is a connectivity claim** - ADDRESSED. The connectivity-not-drive sentence is in CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED and in the pedal cross-page-drivers.ts header.
- **M6. C10U_50V defined in several blocks; doubled blank lines** - ADDRESSED. Exported once from pedal-parts.ts (with a PEDAL_PARTS entry citing parts.md:57); copies removed from in-fe, adc-drv, out and ldo-vmid; blank lines and unused imports removed. Identical value in the ldo-vmid copy; pedal replay into a new empty dir reached every sha256 (all pages, codec byte-identical), so the model is unchanged.
- **M7. ambiguous number reported as missing** - ADDRESSED (folded into I1); the message names the ambiguity and the pins, asserted by test.
- **M8. part counts unreconciled** - ADDRESSED. RECORD.md paragraph added (in_fe 23 = 21 + 2 GND pads; out 31 = 29 listed + 2 pads; the B11 heading's "about 28" is one below its own list).

M9 and M10 not re-raised.

### Checks run
- tests/draught/cross-page-pin-resolution.test.ts: 7 pass, 0 fail.
- `bun run typecheck`: clean.
- decisions.md: 2317 lines at 2b37aa8 and at HEAD (unchanged). The test-citation grep I tried (`--include` under zsh) did not run; the line count is unchanged and edits are inside the three entries, so no later line moved. I did not run the full suite; the implementer reports 3359 pass / 1 known failure and the covering tests I ran pass.
- Module `draughting/pages/verify-root.sh drafted/h7-platform/h7-module`: "every check passed". Module erc-control.sh (drafted/h7-platform/h7-module/repair/tools/): "every control came out as stated".
- Pedal replay.sh into a new empty dir: "replay.sh: every sha256 reached". Pedal erc-control.sh: "every control came out as stated". Run one at a time.
- Working tree after all checks: `git status` empty.

### New Breakage in the Fix Diff
None found. One thing noticed in the new code: `symbolPinConnection` returns a problem (not a throw-through) when `pinNumberFor` refuses any pin of the component, even a pin unrelated to the entry's number; this only affects a component with an unnumberable pin, which the drawing would refuse as well. Not a defect.

### Out-of-Scope Observations
- Carried concern (hierarchy-flags.ts `modelPinNets`): REAL. Line 49 calls `pinNumberFor(c, key, ...)` with the raw unit pin name (`in+`) for a multi-unit component, and pinNumberFor requires `A/in+` for those. Measured: `modelPinNets(h7Pedal board)` throws on ldo_vmid_u_vmid ("has no pin in+ ... multi-unit package, a unit's pin is named <unit>/<pin>"). It is used by root-drivers.ts:30, so Task 11's root checks will refuse until it uses `pinKey(c, unit, key)`. Not fixed, per instruction.

### Verdict
**Fix round:** All findings addressed, no new Critical/Important breakage.
