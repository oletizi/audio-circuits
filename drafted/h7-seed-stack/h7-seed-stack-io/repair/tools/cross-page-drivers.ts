/**
 * THE h7-seed-stack-io NETS WHOSE DRIVER IS ON ANOTHER PAGE - the stack's io board's own declared table (h7 Seed stack
 * plan 2, Task 7, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/cross-page-drivers.ts`) and edited for this board, under
 * CR-MODULE-CROSS-PAGE-DRIVERS and CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (`docs/h7-platform/decisions.md`).
 *
 * NO ENTRY, AND WHY. An entry names a driving pin on another page of the same board, for a net whose only driven pin on a
 * page is an input (`pin_not_driven`) or a power input (`power_pin_not_driven`). The bench's one entry is VA_PROTO,
 * driven by U2's OUT on the power page for the audio pages' op-amps; neither U2 nor any part on VA_PROTO but the header
 * is on this board.
 *
 * The input pins on this board are all on the io page, read from the io draft's lib_symbols (make draw,
 * `build/draw/h7-seed-stack-io/io/io.kicad_sch`): U17's (`Amplifier_Operational:MCP6002-xP`) pins 2, 3, 5 and 6, U18's
 * (`74xx:74LS125`) OE and A pins 1, 2, 4, 5, 9, 10, 12 and 13, and Q5's (`Transistor_FET:Q_PMOS_SGD`) gate, pin 2. Each
 * shares its net with a passive or driving pin on the same page, as on the bench's io page, which needed no entry: U17
 * pin 2 with its own output pin 1 (io_EXP_BUF), pin 3 with R114 (io_EXP_IN), pin 6 with its output pin 7 and pin 5 with
 * GND's passive pins; U18 pin 1 with R120 and R121 (io_MIDI_TX_BUF), its A pins on GND and its other OE pins on V_MIDI
 * (passive pins of R121, R122, R129, Q5, C85 and C86 there); Q5's gate with U18's pin 3 (`tri_state`) and R122
 * (io_MIDI_GATE). The thirteen nets of the four parts this board does not carry (J35, J36, J37 and J19, on the controls
 * board, plan 2 decision 4), each a port of the io block here, reach no input pin on the io page (their io pins are R111,
 * R112, R116, R123-R128, R130-R133, C80, C87, D12, J20 and U19 pin 1, all passive), so removing the parts leaves no input
 * without its driver. The power inputs (GND,
 * VREF_A, V_MIDI) have no driver anywhere on the board and take PWR_FLAGs instead, all three on the root (`pwr-flag-homes.ts`;
 * V_MIDI's by root-flags.ts's rule 3, CR-STACK-ROOT-FLAG-RULE-3). The bus page
 * holds only the header's passive pins, so it neither drives nor needs a driver. `checkCrossPageDrivers` holds each entry
 * to the model on every run.
 *
 * DATA ONLY.
 */
import type { CrossPageDriver } from "../../../../../draughting/pages/cross-page-drivers.ts"

/** The ruling this table is declared under; the shared tools' messages name it. */
export const RULING = "CR-MODULE-CROSS-PAGE-DRIVERS"

/** Empty: no net on this board is driven from another of its pages (above). */
export const CROSS_PAGE_DRIVERS: readonly CrossPageDriver[] = []
