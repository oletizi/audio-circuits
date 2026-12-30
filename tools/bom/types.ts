/**
 * Types for deriving a board's parts-list needs from its circuit.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md
 */
import type { ComponentKind } from "../../lib/model/types.ts"
import type { PositionRequirement } from "./requirements.ts"

/** Whether a body stands up off the board or lies on it, as the footprint's name says. */
export type Mounting = "upright" | "laid-down"

/** The physical facts a footprint implies, for matching a catalog part to a line. */
export type Physical =
  | { readonly kind: "axial-resistor"; readonly body: "0207"; readonly leadSpacingMm: number }
  | { readonly kind: "radial-electrolytic"; readonly maxDiameterMm: number; readonly leadSpacingMm: number }
  /**
   * A two-lead, NON-POLARISED capacitor body at a fixed pitch - KiCad's `C_Disc`
   * footprint family. It names the FOOTPRINT's body style and not the part's: the part
   * fitted may be a literal ceramic disc or a radial dipped block, and
   * `parts/ceramic-100nf-50v-x7r-radial-2.5mm.json` records that no genuine 0.1 uF disc
   * is sold at 2.5 mm lead spacing at all. So only the two dimensions a datasheet and
   * this footprint both state bind: the body's extent across the lead axis
   * (`maxDiameterMm`, the footprint's `D`) and the pitch (`leadSpacingMm`, its `P`).
   * The footprint's `W` - the body's thickness - has NO `Specs` field to compare with
   * (tools/bom/catalog.ts), so it is deliberately absent here rather than carried as a
   * number nothing checks. `mounting` is "laid-down" for the `_LaidDown` variant (the body lies on
   * the board, so a board's height bound does not apply: tools/bom/needs.ts), else "upright".
   */
  | {
      readonly kind: "disc-capacitor"; readonly maxDiameterMm: number; readonly leadSpacingMm: number
      readonly mounting: Mounting
    }
  /**
   * A NON-POLARISED radial capacitor body - KiCad's `C_Radial` family, distinct from the
   * polarised `CP_Radial`. The footprint's `H` (body height) is deliberately absent: `Specs`
   * has no height field to compare it with, as with the disc family's `W`.
   */
  | { readonly kind: "radial-capacitor"; readonly maxDiameterMm: number; readonly leadSpacingMm: number }
  /** An axial diode body. Its leads are bent to the footprint's pitch on the bench, so - as for
   * an axial resistor - only the body binds a part; `leadSpacingMm` is carried for the reader. */
  | { readonly kind: "axial-diode"; readonly body: "DO-35" | "DO-41"; readonly leadSpacingMm: number }
  /** A TO-92 TRANSISTOR (kind bjt). `pinOrder`: pin names sorted by footprint pin number, from
   * PIN_NUMBERS["bjt"], compared with the entry's datasheet pinout. */
  | { readonly kind: "to92"; readonly pinOrder: readonly string[] }
  /** A TO-92 part of any other kind (a MOSFET modelled as an ic, say): its pin assignment is fixed
   * by the device, which the position's envelope names (tools/bom/requirement-fit.ts), so no pinout
   * is compared here - the same principle as `module`. */
  | { readonly kind: "to92-no-pinout" }
  /** `mounting`: "upright" for `_Vertical`, "laid-down" for `_Horizontal_TabDown` / `_Horizontal_TabUp`. */
  | { readonly kind: "to220"; readonly pins: number; readonly mounting: Mounting }
  | { readonly kind: "trimmer"; readonly package: "RM-065" }
  /** `pins` is the TOTAL count (rows x pins per row), which is how a datasheet states it. */
  | { readonly kind: "pin-header"; readonly rows: number; readonly pins: number; readonly pitchMm: number }
  /** A female pin-socket strip; `pins` is the total, as for `pin-header`. */
  | { readonly kind: "socket-strip"; readonly rows: number; readonly pins: number; readonly pitchMm: number }
  /** A wire test loop. Its footprint fixes only a hole; the part is the circuit's `part.mpn`. */
  | { readonly kind: "test-loop" }
  /**
   * A footprint drawn for one manufacturer's own body - a relay, a DC-DC converter, a switch,
   * a jack, a photoresistor, a wound inductor - whose part is named only by the position's
   * envelope (tools/bom/requirement-fit.ts), so nothing physical is checked. `footprintName` is the
   * footprint's name (without its library), for the reader.
   */
  | { readonly kind: "module"; readonly footprintName: string }
  /**
   * A dual-in-line package. `rowSpacingMm` is the footprint's `W` - the distance
   * between the two pad rows - which a DIP datasheet states and a socket must match.
   * Body length has NO field: it follows from the pin count at this pitch, so a
   * number nothing independently checks is deliberately absent.
   */
  | { readonly kind: "dip"; readonly pins: number; readonly rowSpacingMm: number; readonly pitchMm: number }
  | { readonly kind: "panel-pot" }

/** One line of a board's derived needs: a requirement shared by every designator it covers. */
export interface BomLine {
  /** Stable, human-readable; built from kind, value, taper, part type and footprint. */
  readonly key: string
  readonly placement: "on-board" | "off-board"
  /** Sorted naturally (R2 before R10). */
  readonly designators: readonly string[]
  readonly quantity: number
  readonly kind: ComponentKind
  readonly ohms?: number
  readonly farads?: number
  /** Inductors: the inductance. No current rating is derived (tools/bom/line-input.ts). */
  readonly henries?: number
  readonly taper?: "linear" | "log"
  /** Switches: derived from the model's positions and contacts (tools/bom/switch-contacts.ts). */
  readonly poles?: number
  readonly throws?: number
  /** The part number the circuit model names (`part.mpn`), when it names one (e.g. 2N3904). It is
   * part of a non-passive line's key and shown to the reader; which part a position may take is its
   * envelope's to say (tools/bom/requirement-fit.ts), so it is never compared with a catalog entry. */
  readonly partType?: string
  readonly physical: Physical
  /** Capacitors: the board's highest supply rail with margin, rounded up to the next standard
   * rating. Diodes: the board's highest supply rail itself, unrounded (reverse voltage). */
  readonly minVolts?: number
  /** Resistors: operating-point dissipation x 2, never less than 0.25 W. */
  readonly minWatts?: number
}

/** A line grouped by its position's full requirement (tools/bom/needs.ts `deriveRequiredNeeds`). */
export type RequiredLine = BomLine & {
  /** Component ids of the designators, sorted. */
  readonly componentIds: readonly string[]
  readonly requirement: PositionRequirement
  /** The board's body-height bound (BoardRequirements `bodyHeightMaxMm`), on a line whose body stands
   * upright; absent where the board declares none or the body lies flat. */
  readonly bodyHeightMaxMm?: number
  /** The board's body-height bound where the owner waived it for a prototype (G403), on a line whose body
   * stands upright: not checked, and a pick over it is flagged "prototype only". `acceptance` is the waiver. */
  readonly prototypeHeightBound?: { readonly maxMm: number; readonly acceptance: string }
}

/**
 * Designators whose footprint has NOTHING TO BUY - a bare plated pad, say - grouped by
 * footprint (`NO_PART_FOOTPRINTS`, tools/bom/footprints.ts). They yield no line, and are
 * listed in `BOM.md` by name rather than dropped, so every model part is accounted for.
 */
export interface NothingToBuy {
  /** The footprint's name, without its library. */
  readonly footprintName: string
  /** What the footprint is, in words, from its rule. */
  readonly what: string
  /** Sorted naturally. */
  readonly designators: readonly string[]
}
