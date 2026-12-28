import { test, expect } from "bun:test"
import { needsText } from "../../tools/bom/needs-text.ts"
import type { BomLine } from "../../tools/bom/types.ts"

function line(overrides: Partial<BomLine> & Pick<BomLine, "kind" | "physical">): BomLine {
  return { key: "k", placement: "on-board", designators: ["X1"], quantity: 1, ...overrides }
}

test("axial resistor: value, body, lead spacing and power rating", () => {
  expect(needsText(line({
    kind: "resistor", ohms: 100_000, minWatts: 0.25,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
  }))).toBe("100K, 0207 axial, 10.16 mm leads, min 0.25 W")
})

test("a derived power rating is shown to three significant figures", () => {
  expect(needsText(line({
    kind: "resistor", ohms: 22, minWatts: 0.51234,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
  }))).toBe("22R, 0207 axial, 10.16 mm leads, min 0.513 W")
})

test("a derived power rating is rounded up, so the shown minimum is never below the real one", () => {
  const shown = (minWatts: number): string => needsText(line({
    kind: "resistor", ohms: 10, minWatts,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
  }))
  expect(shown(0.60031)).toBe("10R, 0207 axial, 10.16 mm leads, min 0.601 W")
  expect(shown(0.6)).toBe("10R, 0207 axial, 10.16 mm leads, min 0.6 W")
  expect(shown(0.9994)).toBe("10R, 0207 axial, 10.16 mm leads, min 1 W")
  expect(shown(0.25)).toBe("10R, 0207 axial, 10.16 mm leads, min 0.25 W")
  expect(shown(1.2341)).toBe("10R, 0207 axial, 10.16 mm leads, min 1.24 W")
})

test("radial electrolytic: value, maximum diameter, lead spacing and voltage rating", () => {
  expect(needsText(line({
    kind: "capacitor", farads: 10e-6, minVolts: 35,
    physical: { kind: "radial-electrolytic", maxDiameterMm: 6.3, leadSpacingMm: 2.5 },
  }))).toBe("10uF, radial, <= 6.3 mm dia, 2.5 mm leads, min 35 V")
})

test("TO-92: the named part and its pin order as letters", () => {
  expect(needsText(line({
    kind: "bjt", partType: "2N3904",
    physical: { kind: "to92", pinOrder: ["emitter", "base", "collector"] },
  }))).toBe("2N3904, TO-92, E-B-C")
})

test("trimmer: value, taper and package", () => {
  expect(needsText(line({
    kind: "potentiometer", ohms: 200_000, taper: "linear",
    physical: { kind: "trimmer", package: "RM-065" },
  }))).toBe("200K, linear, RM-065 trimmer")
})

test("a part number the physical text already states is not repeated", () => {
  expect(needsText(line({
    kind: "potentiometer", ohms: 1_000, taper: "linear", partType: "RM-065",
    physical: { kind: "trimmer", package: "RM-065" },
  }))).toBe("1K, linear, RM-065 trimmer")
})

test("pin header: pin count and pitch; a multi-row header also says its rows", () => {
  expect(needsText(line({
    kind: "connector", physical: { kind: "pin-header", rows: 1, pins: 3, pitchMm: 2.54 },
  }))).toBe("3-pin 2.54 mm header")
  expect(needsText(line({
    kind: "connector", partType: "TSW-102-07-G-D", physical: { kind: "pin-header", rows: 2, pins: 4, pitchMm: 2.54 },
  }))).toBe("TSW-102-07-G-D, 2x2 (4-pin) 2.54 mm header")
})

test("socket strip, axial diode, radial capacitor, TO-220, test loop and module", () => {
  expect(needsText(line({
    kind: "connector", physical: { kind: "socket-strip", rows: 1, pins: 20, pitchMm: 2.54 },
  }))).toBe("1x20 (20-pin) 2.54 mm socket strip")
  expect(needsText(line({
    kind: "diode", partType: "1N4148-TAP", minVolts: 12,
    physical: { kind: "axial-diode", body: "DO-35", leadSpacingMm: 7.62 },
  }))).toBe("1N4148-TAP, DO-35 axial, 7.62 mm leads, min 12 V")
  expect(needsText(line({
    kind: "capacitor", farads: 1e-5, minVolts: 16,
    physical: { kind: "radial-capacitor", maxDiameterMm: 8, leadSpacingMm: 3.5 },
  }))).toBe("10uF, non-polarised radial, <= 8 mm dia, 3.5 mm leads, min 16 V")
  expect(needsText(line({ kind: "ic", partType: "LM2940CT-12/NOPB", physical: { kind: "to220", pins: 3, mounting: "laid-down" } })))
    .toBe("LM2940CT-12/NOPB, TO-220-3")
  expect(needsText(line({ kind: "connector", partType: "5001", physical: { kind: "test-loop" } })))
    .toBe("5001, test loop")
  expect(needsText(line({
    kind: "ic", partType: "G6K-2P-Y-DC3", physical: { kind: "module", footprintName: "Relay_DPDT_Omron_G6K-2P-Y" },
  }))).toBe("G6K-2P-Y-DC3, part for footprint Relay_DPDT_Omron_G6K-2P-Y")
})

test("a switch says its poles and throws; an inductor its inductance", () => {
  const module = { kind: "module" as const, footprintName: "SW_PUSH_6mm" }
  expect(needsText(line({ kind: "switch", partType: "B3F-1000", poles: 1, throws: 1, physical: module })))
    .toBe("B3F-1000, 1P1T, part for footprint SW_PUSH_6mm")
  expect(needsText(line({ kind: "inductor", partType: "IM02BH472K", henries: 0.0047, physical: { ...module, footprintName: "L" } })))
    .toBe("4.7mH, IM02BH472K, part for footprint L")
})

test("panel pot: value, taper and placement", () => {
  expect(needsText(line({
    kind: "potentiometer", ohms: 25_000, taper: "log", placement: "off-board",
    physical: { kind: "panel-pot" },
  }))).toBe("25K, log, panel pot")
})

test("DIP: the part number, pin count, row spacing and pitch", () => {
  expect(needsText(line({
    kind: "ic", partType: "PT2399",
    physical: { kind: "dip", pins: 16, rowSpacingMm: 7.62, pitchMm: 2.54 },
  }))).toBe("PT2399, DIP-16, 7.62 mm rows, 2.54 mm pitch")
})
