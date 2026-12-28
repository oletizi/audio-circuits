import { test, expect } from "bun:test"
import { net, type Component } from "../../lib/model/types.ts"
import { noPartRuleFor, physicalFor } from "../../tools/bom/footprints.ts"

function resistor(id: string): Component {
  return { id, kind: "resistor", parameters: { ohms: 100 }, pins: {}, units: [{ name: "MAIN", pins: {} }] }
}

function bjt(id: string): Component {
  return {
    id, kind: "bjt", parameters: {},
    part: { mpn: "2N3904", footprint: "Package_TO_SOT_THT:TO-92_Inline" },
    pins: {},
    units: [{ name: "MAIN", pins: { emitter: net("E"), base: net("B"), collector: net("C") } }],
  }
}

const BJT_PIN_NUMBERS = { bjt: { emitter: "1", base: "2", collector: "3" } }

test("an axial resistor footprint parses its lead spacing", () => {
  const physical = physicalFor(
    "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal",
    resistor("r1"),
    {},
  )
  expect(physical).toEqual({ kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 })
})

test("a radial electrolytic footprint parses its body diameter and lead spacing", () => {
  const physical = physicalFor("Capacitor_THT:CP_Radial_D5.0mm_P2.00mm", resistor("c1"), {})
  expect(physical).toEqual({ kind: "radial-electrolytic", maxDiameterMm: 5.0, leadSpacingMm: 2.0 })
})

/**
 * The `C_Disc` family: the dimensions are read off the footprint FILE, not written from
 * memory. `/Applications/KiCad/.../Capacitor_THT.pretty/C_Disc_D5.0mm_W2.5mm_P2.50mm.kicad_mod`
 * (version 20260206) has `descr "... pin pitch=2.50mm, diameter*width=5*2.5mm^2 ..."` and
 * pads 1 and 2 at x 0 and x 2.5. So D is the diameter and P is the pitch, and the W
 * dimension deliberately becomes nothing: `Specs` has no field for a body thickness, so
 * there is nothing to compare it with and nothing is invented to pretend otherwise.
 */
test("a C_Disc capacitor footprint parses its body diameter and lead spacing", () => {
  const physical = physicalFor("Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm", resistor("c1"), {})
  expect(physical).toEqual({ kind: "disc-capacitor", maxDiameterMm: 5.0, leadSpacingMm: 2.5, mounting: "upright" })
})

test("a C_Disc footprint is not confused with the polarised CP_Radial family", () => {
  expect(physicalFor("Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm", resistor("c1"), {}).kind)
    .toBe("disc-capacitor")
  expect(physicalFor("Capacitor_THT:CP_Radial_D5.0mm_P2.50mm", resistor("c2"), {}).kind)
    .toBe("radial-electrolytic")
})

test("a TO-92 footprint takes its pin order from PIN_NUMBERS.bjt, sorted by pin number", () => {
  const physical = physicalFor("Package_TO_SOT_THT:TO-92_Inline", bjt("q1"), BJT_PIN_NUMBERS)
  expect(physical).toEqual({ kind: "to92", pinOrder: ["emitter", "base", "collector"] })
})

test("a TO-92 footprint with no PIN_NUMBERS.bjt throws naming the fix", () => {
  expect(() => physicalFor("Package_TO_SOT_THT:TO-92_Inline", bjt("q1"), {})).toThrow(
    /PIN_NUMBERS\["bjt"\]/,
  )
})

test("a trimmer footprint is recognised", () => {
  const physical = physicalFor(
    "Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical",
    resistor("rv1"),
    {},
  )
  expect(physical).toEqual({ kind: "trimmer", package: "RM-065" })
})

test("a pin header footprint parses its pin count", () => {
  const physical = physicalFor(
    "Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical",
    resistor("j1"),
    {},
  )
  expect(physical).toEqual({ kind: "pin-header", rows: 1, pins: 3, pitchMm: 2.54 })
})

test("an unrecognised footprint throws, naming it", () => {
  // A REAL footprint that this module does not recognise, not an invented one.
  // It named a bare C_0805 until tests/kicad/footprint-names.test.ts swept for
  // names the libraries do not hold; the library spells it
  // C_0805_2012Metric, verified against Capacitor_SMD.pretty on disk. An
  // unrecognised-footprint test needs a footprint the module cannot classify,
  // which a real SMD name satisfies, so nothing was gained by inventing one.
  expect(() => physicalFor("Capacitor_SMD:C_0805_2012Metric", resistor("c9"), {}))
    .toThrow(/Capacitor_SMD:C_0805/)
})

const DIP16_FOOTPRINT = "Package_DIP:DIP-16_W7.62mm"

function dipIc(footprint: string): Component {
  return {
    id: "delay_ic", kind: "ic", parameters: {}, part: { footprint },
    pins: {}, units: [{ name: "MAIN", pins: {} }],
  }
}

test("a DIP footprint yields its pin count, row spacing and pitch", () => {
  expect(physicalFor(DIP16_FOOTPRINT, dipIc(DIP16_FOOTPRINT), {})).toEqual({
    kind: "dip", pins: 16, rowSpacingMm: 7.62, pitchMm: 2.54,
  })
})

test("a DIP footprint with a malformed name is still refused, naming it", () => {
  const bad = "Package_DIP:DIP-16_Wwide"
  expect(() => physicalFor(bad, dipIc(bad), {})).toThrow(/Package_DIP:DIP-16_Wwide/)
})

/**
 * THE PCB BOARDS' FOOTPRINTS. Every name below the near-misses is one a circuit in this
 * repository actually uses (the h7 Seed stack's six module boards' full inventory), read
 * from the circuit modules rather than written from memory. The near-misses are real
 * KiCad names where a real one makes the point, and `SYNTHETIC:` where none does.
 */
function part(kind: Component["kind"], footprint: string, mpn: string | undefined = undefined): Component {
  return {
    id: `a_${kind}`, kind, parameters: {}, part: { footprint, ...(mpn !== undefined ? { mpn } : {}) },
    pins: {}, units: [{ name: "MAIN", pins: {} }],
  }
}

test("axial diode footprints parse their body and lead spacing", () => {
  const do35 = "Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal"
  const do41 = "Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal"
  expect(physicalFor(do35, part("diode", do35), {}))
    .toEqual({ kind: "axial-diode", body: "DO-35", leadSpacingMm: 7.62 })
  expect(physicalFor(do41, part("diode", do41), {}))
    .toEqual({ kind: "axial-diode", body: "DO-41", leadSpacingMm: 10.16 })
})

test("a vertical-mount diode footprint is a near-miss and refuses", () => {
  const vertical = "Diode_THT:D_DO-35_SOD27_P2.54mm_Vertical_AnodeUp"
  expect(() => physicalFor(vertical, part("diode", vertical), {})).toThrow(/D_DO-35_SOD27_P2\.54mm_Vertical_AnodeUp/)
})

test("a non-polarised radial capacitor footprint parses its diameter and lead spacing, not its height", () => {
  const radial = "Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm"
  expect(physicalFor(radial, part("capacitor", radial), {}))
    .toEqual({ kind: "radial-capacitor", maxDiameterMm: 8.0, leadSpacingMm: 3.5 })
  const noHeight = "SYNTHETIC:C_Radial_D8.0mm_P3.50mm"
  expect(() => physicalFor(noHeight, part("capacitor", noHeight), {})).toThrow(/C_Radial_D8\.0mm_P3\.50mm/)
})

test("a C_Disc footprint with the _LaidDown suffix, in any library, is a laid-down disc capacitor; an unknown variant refuses", () => {
  const laidDown = "h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown"
  expect(physicalFor(laidDown, part("capacitor", laidDown), {}))
    .toEqual({ kind: "disc-capacitor", maxDiameterMm: 12.0, leadSpacingMm: 7.5, mounting: "laid-down" })
  const tilted = "SYNTHETIC:C_Disc_D12.0mm_W4.5mm_P7.50mm_Tilted"
  expect(() => physicalFor(tilted, part("capacitor", tilted), {})).toThrow(/variant "_Tilted"/)
  const noWidth = "SYNTHETIC:C_Disc_D12.0mm_P7.50mm_LaidDown"
  expect(() => physicalFor(noWidth, part("capacitor", noWidth), {})).toThrow(/C_Disc_D12\.0mm_P7\.50mm_LaidDown/)
})

test("vertical pin sockets parse their rows, total pins and pitch", () => {
  const cases: readonly (readonly [string, number, number])[] = [
    ["Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical", 1, 20],
    ["Connector_PinSocket_2.54mm:PinSocket_2x14_P2.54mm_Vertical", 2, 28],
    ["Connector_PinSocket_2.54mm:PinSocket_2x32_P2.54mm_Vertical", 2, 64],
  ]
  for (const [footprint, rows, pins] of cases) {
    expect(physicalFor(footprint, part("connector", footprint), {}))
      .toEqual({ kind: "socket-strip", rows, pins, pitchMm: 2.54 })
  }
  const horizontal = "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Horizontal"
  expect(() => physicalFor(horizontal, part("connector", horizontal), {})).toThrow(/PinSocket_1x20_P2\.54mm_Horizontal/)
})

test("vertical pin headers parse their rows, total pins and pitch", () => {
  const cases: readonly (readonly [string, number, number])[] = [
    ["Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical", 1, 3],
    ["Connector_PinHeader_2.54mm:PinHeader_1x07_P2.54mm_Vertical", 1, 7],
    ["Connector_PinHeader_2.54mm:PinHeader_2x02_P2.54mm_Vertical", 2, 4],
  ]
  for (const [footprint, rows, pins] of cases) {
    expect(physicalFor(footprint, part("connector", footprint), {}))
      .toEqual({ kind: "pin-header", rows, pins, pitchMm: 2.54 })
  }
  const horizontal = "Connector_PinHeader_2.54mm:PinHeader_2x02_P2.54mm_Horizontal"
  expect(() => physicalFor(horizontal, part("connector", horizontal), {})).toThrow(/PinHeader_2x02_P2\.54mm_Horizontal/)
})

test("a loop test point is a test-loop; a low-profile loop is a near-miss and refuses", () => {
  const loop = "TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm"
  expect(physicalFor(loop, part("connector", loop, "5001"), {})).toEqual({ kind: "test-loop" })
  const lowProfile = "TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm_LowProfile"
  expect(() => physicalFor(lowProfile, part("connector", lowProfile, "5001"), {}))
    .toThrow(/TestPoint_Loop_D2\.50mm_Drill1\.0mm_LowProfile/)
})

test("a loop test point the circuit names no part for refuses, naming part.mpn", () => {
  const loop = "TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm"
  expect(() => physicalFor(loop, part("connector", loop), {})).toThrow(/part\.mpn/)
})

test("a bare-pad test point is not a part to buy, and physicalFor says so rather than classifying it", () => {
  const pad = "TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm"
  expect(noPartRuleFor(pad)?.what).toBe("bare test pad")
  expect(noPartRuleFor("TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm")).toBeUndefined()
  expect(() => physicalFor(pad, part("connector", pad), {})).toThrow(/nothing to buy/)
})

test("TO-220 footprints parse their pin count; an unknown mounting refuses", () => {
  const tabDown = "Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown"
  expect(physicalFor(tabDown, part("ic", tabDown, "LM2940CT-12/NOPB"), {})).toEqual({ kind: "to220", pins: 3, mounting: "laid-down" })
  const vertical = "Package_TO_SOT_THT:TO-220-3_Vertical"
  expect(physicalFor(vertical, part("ic", vertical, "LM2940CT-12/NOPB"), {})).toEqual({ kind: "to220", pins: 3, mounting: "upright" })
  const sideways = "SYNTHETIC:TO-220-3_Horizontal_TabSideways"
  expect(() => physicalFor(sideways, part("ic", sideways), {})).toThrow(/TO-220-3_Horizontal_TabSideways/)
})

test("a TO-92 ic with no PIN_NUMBERS is matched by type: its order code fixes its pinout", () => {
  const to92 = "Package_TO_SOT_THT:TO-92_Inline"
  expect(physicalFor(to92, part("ic", to92, "TN0702N3-G"), {})).toEqual({ kind: "to92-no-pinout" })
})

test("a TO-92 ic the circuit names no part type for refuses, naming part.mpn", () => {
  const to92 = "Package_TO_SOT_THT:TO-92_Inline"
  expect(() => physicalFor(to92, part("ic", to92), {})).toThrow(/part\.mpn/)
})

test("relay and DC-DC converter footprints are modules named by the circuit's part number", () => {
  const relay = "h7_platform:Relay_DPDT_Omron_G6K-2P-Y"
  expect(physicalFor(relay, part("ic", relay, "G6K-2P-Y-DC3"), {}))
    .toEqual({ kind: "module", footprintName: "Relay_DPDT_Omron_G6K-2P-Y" })
  const converter = "Converter_DCDC:Converter_DCDC_RECOM_R-78E-0.5_THT"
  expect(physicalFor(converter, part("ic", converter, "R-78E3.3-0.5"), {}))
    .toEqual({ kind: "module", footprintName: "Converter_DCDC_RECOM_R-78E-0.5_THT" })
})

test("switch, jack, photoresistor and inductor bodies are modules named by the circuit's part number", () => {
  const cases: readonly (readonly [Component["kind"], string, string])[] = [
    ["switch", "Button_Switch_THT:SW_PUSH_6mm", "SW_PUSH_6mm"],
    ["switch", "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal", "Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal"],
    ["photoresistor", "OptoDevice:R_LDR_5.1x4.3mm_P3.4mm_Vertical", "R_LDR_5.1x4.3mm_P3.4mm_Vertical"],
    ["inductor", "Inductor_THT:L_Axial_L5.3mm_D2.2mm_P10.16mm_Horizontal_Vishay_IM-1",
      "L_Axial_L5.3mm_D2.2mm_P10.16mm_Horizontal_Vishay_IM-1"],
  ]
  for (const [kind, footprint, name] of cases) {
    expect(physicalFor(footprint, part(kind, footprint, "X-1"), {})).toEqual({ kind: "module", footprintName: name })
  }
})

test("a module footprint the circuit names no part for refuses, naming part.mpn", () => {
  const relay = "h7_platform:Relay_DPDT_Omron_G6K-2P-Y"
  expect(() => physicalFor(relay, part("ic", relay), {})).toThrow(/part\.mpn/)
  const nearMiss = "SYNTHETIC:RelayDPDT_G6K"
  expect(() => physicalFor(nearMiss, part("ic", nearMiss, "G6K-2P-Y-DC3"), {})).toThrow(/RelayDPDT_G6K/)
})

test("an unknown footprint's refusal names it and lists the recognised set", () => {
  const unknown = "Capacitor_SMD:C_0805_2012Metric"
  expect(() => physicalFor(unknown, part("capacitor", unknown), {})).toThrow(/PinSocket_<r>x<n>/)
  expect(() => physicalFor(unknown, part("capacitor", unknown), {})).toThrow(/D_DO-35_SOD27/)
})
