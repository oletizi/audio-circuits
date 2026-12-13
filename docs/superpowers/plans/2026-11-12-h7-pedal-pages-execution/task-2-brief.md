### Task 2: Pedal part specs and symbols

**Files:**
- Create: `circuits/h7-platform/pedal-parts.ts`, holding one exported `PartSpec` per pedal part type: value or MPN, symbol, `symbolPins` for multi-unit parts, and `DATASHEET_PIN_NAMES` entries with types.
- Modify, if needed: `circuits/h7-platform/h7-platform.kicad_sym`, for project symbols only.
- Test: `tests/circuits/h7-pedal-parts.test.ts`

**Interfaces:**
- Consumes Task 1's `symbolPins`.
- Produces the part constants that Tasks 6, 8 and 9 import. Name them for the part, as `module-parts.ts` does (e.g. `OPA1688`, `PCM3060`, `TPS7A49`).
- **Kinds (controller ruling, recorded in decisions.md as CR-PEDAL-KINDS):** no new kind is added.
  - MOSFETs, relays, regulators, supervisors, logic, isolators, the USB switch, ESD parts, bidirectional TVS diodes, the oscillator and the ideal diode are `ic`, as the module and carrier precedent does.
  - Diodes, Schottkys, Zeners and LEDs are `diode`, with `PIN_NUMBERS.diode = { cathode: "1", anode: "2" }`. Check that on disk for each symbol used.
  - Switching jacks are `switch` (`lib/model/types.ts:72-90`). Pots are `potentiometer`.
  - Which end of `Device:R_Potentiometer` is `ccw` is not in the repository. Rule it in CR-PEDAL-KINDS, citing the symbol's pin graphics, with this cost if wrong: every control's direction reverses.
- Symbols, from the inventory §4.3, each to be re-verified on disk:
  - **OPA1688 (no stock symbol).** Fetch SBOS724A. If a 3-unit stand-in matches names, numbers and types, use it, citing the page. Otherwise make a project symbol.
  - **TPS7A4901DGNR.** `TPS7A4101DGN` is not a pin match, because PWR-08 puts NR/SS on pin 6. So it gets a project symbol from SBVS121E unless a stock match exists.
  - **TPS7A2433DBVR, AOD4185, PMEG4005AEA, BAS116H, PESD12VL1BA and BZT52C12.** Fetch each data sheet. Use a matching stock symbol, or make a project symbol.
  - **SN74LVC3G34DCTR.** Use the 4-unit stock `74xGxx:74LVC3G34` through Task 1, if its types match SCES366L.
  - **Every other part.** Use the stock symbol the inventory names, with its types checked.

- [ ] **Step 1: Write the failing tests:**
  - every pedal `ic` and `diode` part's symbol matches its `DATASHEET_PIN_NAMES` by name, number AND electrical type, read from the installed library or the project library;
  - **control:** the module's old `Power_Supervisor:TPS3839DBZ` is rejected as a stand-in for TLV803EA29DBZR (U_CRST), because of its pin-2 type;
  - every multi-unit part declares `symbolPins` covering every unit;
  - every part's provenance cites a data sheet document, revision and page, or a `docs/h7-platform/` line.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement.** Fetch each data sheet. Record each fetch (URL, document, revision) in the report and in the part's provenance. If a data sheet cannot be fetched, that part's symbol stays unchosen: the part is left undrawn, and the page says so. Record CR-PEDAL-KINDS and each stand-in or project-symbol ruling (CR-PEDAL-SYMBOL-<part>).
- [ ] **Step 4: Verify,** then commit and push.

