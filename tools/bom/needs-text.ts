/**
 * A parts-list line's requirement in plain words, for `BOM.md`'s "Needs" column:
 * value, taper, the named part number, the physical constraint, and the ratings -
 * e.g. "100K, 0207 axial, 10.16 mm leads, min 0.25 W". Shown for chosen and
 * unchosen lines alike, so a reader (or the researcher) can see what each line
 * asks for without reading its key. Deterministic: numbers only, no dates.
 *
 * Design: docs/superpowers/specs/2026-09-30-bom-design.md
 */
import { capacitanceText, inductanceText, resistanceText } from "../../lib/kicad/value-notation.ts"
import type { BomLine, Physical } from "./types.ts"

/** "emitter" -> "E": a TO-92 pin order as the letters a datasheet pinout uses. */
function pinLetter(pin: string): string {
  return pin.charAt(0).toUpperCase()
}

/** "1x20 (20-pin)": rows by pins per row, then the total a datasheet states. */
function gridText(rows: number, pins: number): string {
  return `${rows}x${pins / rows} (${pins}-pin)`
}

function physicalText(physical: Physical): string {
  switch (physical.kind) {
    case "axial-resistor":
      return `${physical.body} axial, ${physical.leadSpacingMm} mm leads`
    case "radial-electrolytic":
      return `radial, <= ${physical.maxDiameterMm} mm dia, ${physical.leadSpacingMm} mm leads`
    // "non-polarised" rather than "disc": the footprint family is C_Disc, but the part
    // fitted need not be a literal disc (see tools/bom/types.ts), and what a buyer has
    // to get right is that it is NOT an electrolytic.
    case "disc-capacitor":
      return `non-polarised, <= ${physical.maxDiameterMm} mm dia, ${physical.leadSpacingMm} mm leads`
    case "radial-capacitor":
      return `non-polarised radial, <= ${physical.maxDiameterMm} mm dia, ${physical.leadSpacingMm} mm leads`
    case "axial-diode":
      return `${physical.body} axial, ${physical.leadSpacingMm} mm leads`
    case "to92":
      return `TO-92, ${physical.pinOrder.map(pinLetter).join("-")}`
    case "to92-no-pinout":
      return "TO-92"
    case "to220":
      return `TO-220-${physical.pins}`
    case "trimmer":
      return `${physical.package} trimmer`
    // A single-row header keeps the wording it has always had, so a committed BOM.md does
    // not change; a multi-row one says its rows, which is what tells a 2x2 from a 1x4.
    case "pin-header":
      return physical.rows === 1
        ? `${physical.pins}-pin ${physical.pitchMm} mm header`
        : `${gridText(physical.rows, physical.pins)} ${physical.pitchMm} mm header`
    case "socket-strip":
      return `${gridText(physical.rows, physical.pins)} ${physical.pitchMm} mm socket strip`
    case "test-loop":
      return "test loop"
    case "module":
      return `part for footprint ${physical.footprintName}`
    case "dip":
      return `DIP-${physical.pins}, ${physical.rowSpacingMm} mm rows, ${physical.pitchMm} mm pitch`
    case "panel-pot":
      return "panel pot"
  }
}

/**
 * Three significant figures, ROUNDED UP: a derived power rating (dissipation x 2) is not a
 * round number, and the shown minimum must never be below the real one. Rounded to nearest,
 * a 0.60031 W need read "min 0.6 W", so a person shopping from BOM.md would buy a 0.6 W
 * part that the fit check then refuses with no visible reason; it now reads "min 0.601 W".
 */
function wattsText(watts: number): string {
  const nearest = Number(watts.toPrecision(3))
  if (nearest >= watts) return String(nearest)
  const step = 10 ** (Math.floor(Math.log10(nearest)) - 2)
  return String(Number((nearest + step).toPrecision(3)))
}

export function needsText(line: BomLine): string {
  const parts: string[] = []
  if (line.ohms !== undefined) parts.push(resistanceText(line.ohms, line.key))
  if (line.farads !== undefined) parts.push(capacitanceText(line.farads, line.key))
  if (line.henries !== undefined) parts.push(inductanceText(line.henries, line.key))
  if (line.taper !== undefined) parts.push(line.taper)
  // A trimmer's part type is its package ("RM-065"), already in the physical text: said once.
  const physical = physicalText(line.physical)
  if (line.partType !== undefined && !physical.includes(line.partType)) parts.push(line.partType)
  if (line.poles !== undefined && line.throws !== undefined) parts.push(`${line.poles}P${line.throws}T`)
  parts.push(physical)
  if (line.minVolts !== undefined) parts.push(`min ${line.minVolts} V`)
  if (line.minWatts !== undefined) parts.push(`min ${wattsText(line.minWatts)} W`)
  return parts.join(", ")
}
