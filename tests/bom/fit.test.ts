import { test, expect } from "bun:test"
import { misfits } from "../../tools/bom/fit.ts"
import type { BomLine } from "../../tools/bom/types.ts"
import type { CatalogEntry } from "../../tools/bom/catalog.ts"

function entry(overrides: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    id: "r_100k_0207",
    kind: "resistor",
    description: "100k resistor",
    specs: {},
    parameters: {}, evidence: [],
    why: "test fixture",
    stock: false,
    sources: [{ supplier: "Mouser", url: "https://mouser.com/x", currency: "USD", breaks: [{ quantity: 1, unitPrice: 0.1 }], checked: "2026-09-01", use: "standard" }],
    ...overrides,
  }
}

const AXIAL_RESISTOR_LINE: BomLine = {
  key: "resistor 100k 0207",
  placement: "on-board",
  designators: ["R2"],
  quantity: 1,
  kind: "resistor",
  ohms: 100_000,
  physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
  minWatts: 0.25,
}

test("wrong kind yields exactly the kind misfit, even when specs otherwise match", () => {
  const found = misfits(AXIAL_RESISTOR_LINE, entry({ kind: "potentiometer", specs: { ohms: 100_000 } }))
  expect(found).toEqual([{ field: "kind", needed: "resistor", found: "potentiometer" }])
})

test("a well-formed entry that meets every field has no misfits", () => {
  const found = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { ohms: 100_000, watts: 0.25, package: "0207", leadSpacingMm: 10.16 },
  }))
  expect(found).toEqual([])
})

test("ohms mismatch is a misfit naming both values", () => {
  const found = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { ohms: 47_000, watts: 0.25, package: "0207", leadSpacingMm: 10.16 },
  }))
  expect(found).toContainEqual({ field: "ohms", needed: "100000", found: "47000" })
})

test("ohms not stated on the entry is a misfit reading \"not stated\"", () => {
  const found = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { watts: 0.25, package: "0207", leadSpacingMm: 10.16 },
  }))
  expect(found).toContainEqual({ field: "ohms", needed: "100000", found: "not stated" })
})

test("watts below minWatts is a misfit; watts not stated is a misfit", () => {
  const under = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { ohms: 100_000, watts: 0.1, package: "0207", leadSpacingMm: 10.16 },
  }))
  expect(under).toContainEqual({ field: "watts", needed: ">= 0.25", found: "0.1" })

  const missing = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { ohms: 100_000, package: "0207", leadSpacingMm: 10.16 },
  }))
  expect(missing).toContainEqual({ field: "watts", needed: ">= 0.25", found: "not stated" })
})

test("watts at or above minWatts is not a misfit", () => {
  const exact = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { ohms: 100_000, watts: 0.25, package: "0207", leadSpacingMm: 10.16 },
  }))
  expect(exact.some((m) => m.field === "watts")).toBe(false)
})

test("axial resistor: the body decides the fit; lead spacing is not checked (leads are bent to pitch)", () => {
  const wrongBody = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { ohms: 100_000, watts: 0.25, package: "0805" },
  }))
  expect(wrongBody).toContainEqual({ field: "package", needed: "0207", found: "0805" })
  const noSpacing = misfits(AXIAL_RESISTOR_LINE, entry({
    specs: { ohms: 100_000, watts: 0.25, package: "0207" },
  }))
  expect(noSpacing).toEqual([])
})

const CAPACITOR_LINE: BomLine = {
  key: "capacitor 10uF CP_Radial_D5.0mm_P2.00mm",
  placement: "on-board",
  designators: ["C3"],
  quantity: 1,
  kind: "capacitor",
  farads: 1e-5,
  physical: { kind: "radial-electrolytic", maxDiameterMm: 5.0, leadSpacingMm: 2.0 },
  minVolts: 35,
}

test("electrolytic: diameter at or under the max is fine; over is a misfit", () => {
  const fitsSmaller = misfits(CAPACITOR_LINE, entry({
    kind: "capacitor", specs: { farads: 1e-5, volts: 35, diameterMm: 4.0, leadSpacingMm: 2.0 },
  }))
  expect(fitsSmaller.some((m) => m.field === "diameterMm")).toBe(false)

  const tooBig = misfits(CAPACITOR_LINE, entry({
    kind: "capacitor", specs: { farads: 1e-5, volts: 35, diameterMm: 6.3, leadSpacingMm: 2.0 },
  }))
  expect(tooBig).toContainEqual({ field: "diameterMm", needed: "<= 5", found: "6.3" })
})

test("electrolytic: lead spacing must equal, not merely fit", () => {
  const found = misfits(CAPACITOR_LINE, entry({
    kind: "capacitor", specs: { farads: 1e-5, volts: 35, diameterMm: 5.0, leadSpacingMm: 2.5 },
  }))
  expect(found).toContainEqual({ field: "leadSpacingMm", needed: "2", found: "2.5" })
})

test("electrolytic: volts below minVolts, or unstated, is a misfit", () => {
  const under = misfits(CAPACITOR_LINE, entry({
    kind: "capacitor", specs: { farads: 1e-5, volts: 25, diameterMm: 5.0, leadSpacingMm: 2.0 },
  }))
  expect(under).toContainEqual({ field: "volts", needed: ">= 35", found: "25" })
})

const TO92_LINE: BomLine = {
  key: "bjt 2N3904 TO-92_Inline",
  placement: "on-board",
  designators: ["Q1"],
  quantity: 1,
  kind: "bjt",
  partType: "2N3904",
  physical: { kind: "to92", pinOrder: ["emitter", "base", "collector"] },
}

test("to92: package and pinout must both match", () => {
  const ok = misfits(TO92_LINE, entry({
    kind: "bjt", mpn: "2N3904", specs: { type: "2N3904", package: "TO-92", pinout: ["emitter", "base", "collector"] },
  }))
  expect(ok).toEqual([])

  const wrongPackage = misfits(TO92_LINE, entry({
    kind: "bjt", mpn: "2N3904", specs: { package: "SOT-23", pinout: ["emitter", "base", "collector"] },
  }))
  expect(wrongPackage).toContainEqual({ field: "package", needed: "TO-92", found: "SOT-23" })

  const wrongPinout = misfits(TO92_LINE, entry({
    kind: "bjt", mpn: "2N3904", specs: { package: "TO-92", pinout: ["collector", "base", "emitter"] },
  }))
  expect(wrongPinout).toContainEqual({
    field: "pinout", needed: "emitter, base, collector", found: "collector, base, emitter",
  })

  const missingPinout = misfits(TO92_LINE, entry({ kind: "bjt", mpn: "2N3904", specs: { package: "TO-92" } }))
  expect(missingPinout).toContainEqual({ field: "pinout", needed: "emitter, base, collector", found: "not stated" })
})

const E_B_C = ["emitter", "base", "collector"]

test("type: a 2N3904BU order code whose specs.type is 2N3904 fits a 2N3904 line", () => {
  const found = misfits(TO92_LINE, entry({
    kind: "bjt", mpn: "2N3904BU", specs: { type: "2N3904", package: "TO-92", pinout: E_B_C },
  }))
  expect(found).toEqual([])
})

test("type: a wrong specs.type is a misfit, whatever the mpn says", () => {
  const found = misfits(TO92_LINE, entry({
    kind: "bjt", mpn: "2N3904", specs: { type: "2N5088", package: "TO-92", pinout: E_B_C },
  }))
  expect(found).toEqual([{ field: "type", needed: "2N3904", found: "2N5088" }])
})

test("type: a missing specs.type is \"not stated\", even when the mpn equals the line's part type", () => {
  const found = misfits(TO92_LINE, entry({ kind: "bjt", mpn: "2N3904", specs: { package: "TO-92", pinout: E_B_C } }))
  expect(found).toEqual([{ field: "type", needed: "2N3904", found: "not stated" }])
})

test("type: not checked when the line names no part type", () => {
  const noTypeNeeded: BomLine = { ...TO92_LINE, partType: undefined }
  const found = misfits(noTypeNeeded, entry({ kind: "bjt", specs: { package: "TO-92", pinout: E_B_C } }))
  expect(found).toEqual([])
})

const TRIMMER_LINE: BomLine = {
  key: "potentiometer 50K linear RM-065 Potentiometer_Runtron_RM-065_Vertical",
  placement: "on-board",
  designators: ["RV1"],
  quantity: 1,
  kind: "potentiometer",
  ohms: 50_000,
  taper: "linear",
  physical: { kind: "trimmer", package: "RM-065" },
}

test("trimmer: package must equal RM-065; value and taper still checked", () => {
  const ok = misfits(TRIMMER_LINE, entry({
    kind: "potentiometer", specs: { ohms: 50_000, taper: "linear", package: "RM-065" },
  }))
  expect(ok).toEqual([])

  const wrongPackage = misfits(TRIMMER_LINE, entry({
    kind: "potentiometer", specs: { ohms: 50_000, taper: "linear", package: "RM-063" },
  }))
  expect(wrongPackage).toContainEqual({ field: "package", needed: "RM-065", found: "RM-063" })

  const wrongTaper = misfits(TRIMMER_LINE, entry({
    kind: "potentiometer", specs: { ohms: 50_000, taper: "log", package: "RM-065" },
  }))
  expect(wrongTaper).toContainEqual({ field: "taper", needed: "linear", found: "log" })
})

test("a passive's circuit part number names its footprint family, so a compatible part under its own mpn fits", () => {
  const namedLine: BomLine = { ...TRIMMER_LINE, partType: "RM-065" }
  const substitute = misfits(namedLine, entry({
    kind: "potentiometer", mpn: "PT6KV-503A2020", specs: { ohms: 50_000, taper: "linear", package: "RM-065" },
  }))
  expect(substitute).toEqual([])
})

const HEADER_LINE: BomLine = {
  key: "connector Conn_01x03 PinHeader_1x03_P2.54mm_Vertical",
  placement: "on-board",
  designators: ["RV5"],
  quantity: 1,
  kind: "connector",
  physical: { kind: "pin-header", rows: 1, pins: 3, pitchMm: 2.54 },
}

const HEADER_SPECS = { package: "pin-header", rows: 1, pins: 3, pitchMm: 2.54 }

test("header: package, rows, pins and pitch must all equal", () => {
  const ok = misfits(HEADER_LINE, entry({ kind: "connector", specs: HEADER_SPECS }))
  expect(ok).toEqual([])

  const wrongPins = misfits(HEADER_LINE, entry({ kind: "connector", specs: { ...HEADER_SPECS, pins: 2 } }))
  expect(wrongPins).toContainEqual({ field: "pins", needed: "3", found: "2" })

  const wrongPitch = misfits(HEADER_LINE, entry({ kind: "connector", specs: { ...HEADER_SPECS, pitchMm: 2.0 } }))
  expect(wrongPitch).toContainEqual({ field: "pitchMm", needed: "2.54", found: "2" })
})

test("header: a 2x02 header is not a 1x04 header, and a socket strip is not a header", () => {
  const twoByTwo: BomLine = { ...HEADER_LINE, physical: { kind: "pin-header", rows: 2, pins: 4, pitchMm: 2.54 } }
  const oneByFour = misfits(twoByTwo, entry({ kind: "connector", specs: { ...HEADER_SPECS, pins: 4 } }))
  expect(oneByFour).toEqual([{ field: "rows", needed: "2", found: "1" }])

  const socket = misfits(HEADER_LINE, entry({ kind: "connector", specs: { ...HEADER_SPECS, package: "socket-strip" } }))
  expect(socket).toEqual([{ field: "package", needed: "pin-header", found: "socket-strip" }])

  const unstatedRows = misfits(HEADER_LINE, entry({ kind: "connector", specs: { package: "pin-header", pins: 3, pitchMm: 2.54 } }))
  expect(unstatedRows).toEqual([{ field: "rows", needed: "1", found: "not stated" }])
})

test("socket strip: package, rows, pins and pitch must all equal", () => {
  const line: BomLine = { ...HEADER_LINE, physical: { kind: "socket-strip", rows: 1, pins: 20, pitchMm: 2.54 } }
  const specs = { package: "socket-strip", rows: 1, pins: 20, pitchMm: 2.54 }
  expect(misfits(line, entry({ kind: "connector", specs }))).toEqual([])
  expect(misfits(line, entry({ kind: "connector", specs: { ...specs, package: "pin-header" } })))
    .toEqual([{ field: "package", needed: "socket-strip", found: "pin-header" }])
})

const DIODE_LINE: BomLine = {
  key: "diode 1N4148-TAP D_DO-35_SOD27_P7.62mm_Horizontal",
  placement: "on-board", designators: ["D3"], quantity: 1, kind: "diode", partType: "1N4148-TAP",
  physical: { kind: "axial-diode", body: "DO-35", leadSpacingMm: 7.62 }, minVolts: 12,
}

test("axial diode: type, body and reverse voltage; lead spacing is not checked (leads are bent to pitch)", () => {
  const specs = { type: "1N4148-TAP", package: "DO-35", volts: 100 }
  expect(misfits(DIODE_LINE, entry({ kind: "diode", specs }))).toEqual([])
  expect(misfits(DIODE_LINE, entry({ kind: "diode", specs: { ...specs, package: "DO-41" } })))
    .toEqual([{ field: "package", needed: "DO-35", found: "DO-41" }])
  expect(misfits(DIODE_LINE, entry({ kind: "diode", specs: { ...specs, volts: 10 } })))
    .toEqual([{ field: "volts", needed: ">= 12", found: "10" }])
})

test("non-polarised radial capacitor: diameter at most and lead spacing equal", () => {
  const line: BomLine = {
    key: "capacitor 10uF UES1H100MPM C_Radial_D8.0mm_H11.5mm_P3.50mm", placement: "on-board", designators: ["C13"],
    quantity: 1, kind: "capacitor", farads: 1e-5, minVolts: 16,
    physical: { kind: "radial-capacitor", maxDiameterMm: 8, leadSpacingMm: 3.5 },
  }
  const specs = { farads: 1e-5, volts: 50, diameterMm: 8, leadSpacingMm: 3.5, polarised: false }
  expect(misfits(line, entry({ kind: "capacitor", specs }))).toEqual([])
  expect(misfits(line, entry({ kind: "capacitor", specs: { ...specs, diameterMm: 10 } })))
    .toEqual([{ field: "diameterMm", needed: "<= 8", found: "10" }])
})

test("polarity: a polarised part never fits a non-polarised line, nor the reverse, nor an unstated one", () => {
  const dims = { farads: 1e-5, volts: 50, diameterMm: 5, leadSpacingMm: 2 }
  const radial: BomLine = {
    ...CAPACITOR_LINE, minVolts: 16, physical: { kind: "radial-capacitor", maxDiameterMm: 5, leadSpacingMm: 2 },
  }
  const disc: BomLine = { ...radial, physical: { kind: "disc-capacitor", maxDiameterMm: 5, leadSpacingMm: 2 } }
  const electrolytic: BomLine = { ...CAPACITOR_LINE, minVolts: 16 }
  const polarisedPart = entry({ kind: "capacitor", specs: { ...dims, polarised: true } })
  const bipolarPart = entry({ kind: "capacitor", specs: { ...dims, polarised: false } })
  const unstated = entry({ kind: "capacitor", specs: dims })

  expect(misfits(radial, polarisedPart)).toEqual([{ field: "polarised", needed: "false", found: "true" }])
  expect(misfits(disc, polarisedPart)).toEqual([{ field: "polarised", needed: "false", found: "true" }])
  expect(misfits(electrolytic, bipolarPart)).toEqual([{ field: "polarised", needed: "true", found: "false" }])
  expect(misfits(radial, bipolarPart)).toEqual([])
  expect(misfits(electrolytic, polarisedPart)).toEqual([])
  expect(misfits(electrolytic, unstated)).toEqual([{ field: "polarised", needed: "true", found: "not stated" }])
})

test("TO-220: package and pin count", () => {
  const line: BomLine = {
    key: "ic LM2940CT-12/NOPB TO-220-3_Horizontal_TabDown", placement: "on-board", designators: ["U2"], quantity: 1,
    kind: "ic", partType: "LM2940CT-12/NOPB", physical: { kind: "to220", pins: 3 },
  }
  const specs = { type: "LM2940CT-12/NOPB", package: "TO-220", pins: 3 }
  expect(misfits(line, entry({ kind: "ic", specs }))).toEqual([])
  expect(misfits(line, entry({ kind: "ic", specs: { ...specs, pins: 5 } })))
    .toEqual([{ field: "pins", needed: "3", found: "5" }])
})

test("module and test loop: matched on type, whatever the line's kind", () => {
  const loop: BomLine = {
    key: "connector 5001 TestPoint_Loop_D2.50mm_Drill1.0mm", placement: "on-board", designators: ["TP10"],
    quantity: 1, kind: "connector", partType: "5001", physical: { kind: "test-loop" },
  }
  expect(misfits(loop, entry({ kind: "connector", specs: { type: "5001" } }))).toEqual([])
  expect(misfits(loop, entry({ kind: "connector", specs: {} })))
    .toEqual([{ field: "type", needed: "5001", found: "not stated" }])

  const relay: BomLine = {
    key: "ic G6K-2P-Y-DC3 Relay_DPDT_Omron_G6K-2P-Y", placement: "on-board", designators: ["K1"], quantity: 1,
    kind: "ic", partType: "G6K-2P-Y-DC3", physical: { kind: "module", footprintName: "Relay_DPDT_Omron_G6K-2P-Y" },
  }
  // One type misfit, not two: the kind rule and the module rule are the same check.
  expect(misfits(relay, entry({ kind: "ic", specs: { type: "G6K-2P-Y-DC5" } })))
    .toEqual([{ field: "type", needed: "G6K-2P-Y-DC3", found: "G6K-2P-Y-DC5" }])
})

test("switch: poles and throws must equal; inductor: henries must equal; photoresistor: type", () => {
  const module = { kind: "module" as const, footprintName: "SW_PUSH_6mm" }
  const sw: BomLine = {
    key: "switch X 1P1T SW_PUSH_6mm", placement: "on-board", designators: ["S1"], quantity: 1, kind: "switch",
    partType: "X", poles: 1, throws: 1, physical: module,
  }
  expect(misfits(sw, entry({ kind: "switch", specs: { type: "X", poles: 1, throws: 1 } }))).toEqual([])
  expect(misfits(sw, entry({ kind: "switch", specs: { type: "X", poles: 2, throws: 1 } })))
    .toEqual([{ field: "poles", needed: "1", found: "2" }])

  const coil: BomLine = {
    key: "inductor 4.7mH Y L", placement: "on-board", designators: ["L1"], quantity: 1, kind: "inductor",
    partType: "Y", henries: 0.0047, physical: { ...module, footprintName: "L" },
  }
  expect(misfits(coil, entry({ kind: "inductor", specs: { type: "Y", henries: 0.0047 } }))).toEqual([])
  expect(misfits(coil, entry({ kind: "inductor", specs: { type: "Y", henries: 0.001 } })))
    .toEqual([{ field: "henries", needed: "0.0047", found: "0.001" }])

  const ldr: BomLine = {
    key: "photoresistor Z R_LDR", placement: "on-board", designators: ["R1"], quantity: 1, kind: "photoresistor",
    partType: "Z", physical: { ...module, footprintName: "R_LDR" },
  }
  expect(misfits(ldr, entry({ kind: "photoresistor", specs: { type: "W" } })))
    .toEqual([{ field: "type", needed: "Z", found: "W" }])
})

const PANEL_POT_LINE: BomLine = {
  key: "potentiometer 25K linear panel-pot",
  placement: "off-board",
  designators: ["RV5"],
  quantity: 1,
  kind: "potentiometer",
  ohms: 25_000,
  taper: "linear",
  physical: { kind: "panel-pot" },
}

test("panel pot: only value and taper are checked, nothing physical", () => {
  const ok = misfits(PANEL_POT_LINE, entry({ kind: "potentiometer", specs: { ohms: 25_000, taper: "linear" } }))
  expect(ok).toEqual([])

  const wrongOhms = misfits(PANEL_POT_LINE, entry({ kind: "potentiometer", specs: { ohms: 10_000, taper: "linear" } }))
  expect(wrongOhms).toEqual([{ field: "ohms", needed: "25000", found: "10000" }])
})

const DIP_LINE: BomLine = {
  key: "ic PT2399 DIP-16_W7.62mm",
  placement: "on-board",
  designators: ["U1"],
  quantity: 1,
  kind: "ic",
  partType: "PT2399",
  physical: { kind: "dip", pins: 16, rowSpacingMm: 7.62, pitchMm: 2.54 },
}

test("dip: pins, row spacing and pitch must all equal; a wrong row spacing is a misfit by name", () => {
  const ok = misfits(DIP_LINE, entry({
    kind: "ic", specs: { type: "PT2399", pins: 16, rowSpacingMm: 7.62, pitchMm: 2.54 },
  }))
  expect(ok).toEqual([])

  const wrongRows = misfits(DIP_LINE, entry({
    kind: "ic", specs: { type: "PT2399", pins: 16, rowSpacingMm: 15.24, pitchMm: 2.54 },
  }))
  expect(wrongRows).toEqual([{ field: "rowSpacingMm", needed: "7.62", found: "15.24" }])

  const unstated = misfits(DIP_LINE, entry({
    kind: "ic", specs: { type: "PT2399", pins: 16, pitchMm: 2.54 },
  }))
  expect(unstated.map((m) => m.field)).toEqual(["rowSpacingMm"])
})
