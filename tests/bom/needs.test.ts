import { test, expect } from "bun:test"
import { net, type Component } from "../../lib/model/types.ts"
import { boardCircuitFrom, type BoardCircuit } from "../../tools/perfboard/board-circuit.ts"
import { deriveRequiredNeeds, nothingToBuy } from "../../tools/bom/needs.ts"
import type { BoardRequirements, PositionRequirement } from "../../tools/bom/requirements.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"

/**
 * The grouping, physical and rating rules every line follows, through `deriveRequiredNeeds` with a
 * permissive requirement per component: a resistor or capacitor takes role `supply`, anything else an
 * envelope naming its part number (or its id). Each key's requirement suffix (` [supply]`,
 * ` [envelope:...]`) is dropped, so these tests read the kind, value, part and footprint the line
 * groups on; tests/bom/required-needs.test.ts covers the requirement half of the key.
 */
function derive(circuit: BoardCircuit, highestRailVolts: number, dissipation: ReadonlyMap<string, number>): readonly RequiredLine[] {
  const positions: Record<string, PositionRequirement> = {}
  for (const component of circuit.byRef.values()) {
    positions[component.id] = component.kind === "resistor" || component.kind === "capacitor"
      ? { kind: "role", role: "supply", constraints: [], why: "test" }
      : { kind: "envelope", why: "test", envelope: { named: component.part?.mpn ?? component.id, parameters: [], audioPath: false, checks: {} } }
  }
  const requirements: BoardRequirements = {
    positions, couplings: [], operating: { ambientC: { min: 0, max: 40 }, statement: "test" },
  }
  return deriveRequiredNeeds(circuit, highestRailVolts, dissipation, requirements, "test.ts")
    .map((line) => ({ ...line, key: line.key.replace(/ \[[^\]]*\]$/, "") }))
}

const RESISTOR_FOOTPRINT = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"
const CAP_FOOTPRINT = "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm"
const TRIMMER_FOOTPRINT = "Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical"
const PANEL_POT_FOOTPRINT = "Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical"
const HEADER_2_FOOTPRINT = "Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical"
const TO92_FOOTPRINT = "Package_TO_SOT_THT:TO-92_Inline"

const BJT_PIN_NUMBERS = { bjt: { emitter: "1", base: "2", collector: "3" } }

function resistor(id: string, ohms: number, footprint: string = RESISTOR_FOOTPRINT): Component {
  return {
    id, kind: "resistor", parameters: { ohms }, part: { footprint }, pins: {},
    units: [{ name: "MAIN", pins: { a: net(`${id}_A`), b: net(`${id}_B`) } }],
  }
}

function bareResistor(id: string, ohms: number): Component {
  return {
    id, kind: "resistor", parameters: { ohms }, pins: {},
    units: [{ name: "MAIN", pins: { a: net(`${id}_A`), b: net(`${id}_B`) } }],
  }
}

function capacitor(id: string, farads: number): Component {
  return {
    id, kind: "capacitor", parameters: { farads }, part: { footprint: CAP_FOOTPRINT }, pins: {},
    units: [{ name: "MAIN", pins: { a: net(`${id}_A`), b: net(`${id}_B`) } }],
  }
}

function bjt(id: string): Component {
  return {
    id, kind: "bjt", parameters: {},
    part: { mpn: "2N3904", footprint: TO92_FOOTPRINT }, pins: {},
    units: [{ name: "MAIN", pins: { emitter: net("E"), base: net("B"), collector: net("C") } }],
  }
}

function pot(
  id: string, ohms: number, footprint: string, mpn: string | undefined = undefined,
): Component {
  return {
    id, kind: "potentiometer", parameters: { ohms, taper: { type: "linear" } },
    part: { footprint, ...(mpn !== undefined ? { mpn } : {}) }, pins: {},
    units: [{ name: "MAIN", pins: { ccw: net("A"), wiper: net("B"), cw: net("C") } }],
  }
}

function connector(id: string, footprint: string, symbol: string): Component {
  return {
    id, kind: "connector", parameters: {}, part: { footprint, symbol }, pins: {},
    units: [{ name: "MAIN", pins: { "1": net("X"), "2": net("Y") } }],
  }
}

/**
 * A diode fixture whose footprint is SYNTHETIC, and labelled so.
 *
 * `Diode_THT.pretty` exists on disk and has no `D_5mm`: its 5-series entries are
 * `D_5KP_*` and `D_5W_*`. Nothing here opens the footprint - the BOM's needs are
 * derived from kind, parameters and mpn - so the string is a placeholder rather
 * than a claim about a part. It carries the `SYNTHETIC` library prefix because an
 * unlabelled plausible name is how this repository has three times shipped a
 * KiCad name that does not exist.
 */
function diode(id: string): Component {
  return {
    id, kind: "diode", parameters: {}, part: { footprint: "SYNTHETIC:D_5mm", mpn: "1N4148" }, pins: {},
    units: [{ name: "MAIN", pins: { a: net("A"), k: net("K") } }],
  }
}

test("groups identical requirements, sorts designators naturally and computes ratings", () => {
  const components: readonly Component[] = [
    resistor("bias_resistor", 100_000),
    resistor("load_resistor", 100_000),
    resistor("small_resistor", 1_000),
    capacitor("input_cap", 1e-5),
    bjt("gain_transistor"),
    pot("gain_trim", 50_000, TRIMMER_FOOTPRINT, "RM-065"),
    pot("drive_pot", 25_000, PANEL_POT_FOOTPRINT),
    connector("input_header", HEADER_2_FOOTPRINT, "Connector_Generic:Conn_01x02"),
  ]
  const designators: Readonly<Record<string, string>> = {
    bias_resistor: "R2", load_resistor: "R10", small_resistor: "R5",
    input_cap: "C3", gain_transistor: "Q1", gain_trim: "RV1", drive_pot: "RV5",
    input_header: "J1",
  }
  const circuit = boardCircuitFrom({ blocks: [], components, ports: {} }, designators, BJT_PIN_NUMBERS)
  const dissipation = new Map([
    ["bias_resistor", 0.01],
    ["load_resistor", 0.2],
    ["small_resistor", 0.05],
  ])

  const lines = derive(circuit, 24, dissipation)
  const byKey = new Map(lines.map((line) => [line.key, line]))

  expect(lines).toHaveLength(8)

  const hundredK = byKey.get("resistor 100K R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal")
  expect(hundredK).toBeDefined()
  expect(hundredK?.designators).toEqual(["R2", "R10"])
  expect(hundredK?.quantity).toBe(2)
  expect(hundredK?.placement).toBe("on-board")
  expect(hundredK?.ohms).toBe(100_000)
  expect(hundredK?.physical).toEqual({ kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 })
  // minWatts is the group's max: max(2*0.01, 2*0.2) = 0.4
  expect(hundredK?.minWatts).toBeCloseTo(0.4)

  const oneK = byKey.get("resistor 1K R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal")
  expect(oneK?.designators).toEqual(["R5"])
  expect(oneK?.minWatts).toBeCloseTo(0.25)

  const cap = byKey.get("capacitor 10uF CP_Radial_D5.0mm_P2.00mm")
  expect(cap?.designators).toEqual(["C3"])
  expect(cap?.farads).toBe(1e-5)
  expect(cap?.minVolts).toBe(35) // rail 24 V x1.2 margin = 28.8, next standard rating is 35
  expect(cap?.physical).toEqual({ kind: "radial-electrolytic", maxDiameterMm: 5.0, leadSpacingMm: 2.0 })

  const transistor = byKey.get("bjt 2N3904 TO-92_Inline")
  expect(transistor?.designators).toEqual(["Q1"])
  expect(transistor?.partType).toBe("2N3904")
  expect(transistor?.physical).toEqual({ kind: "to92", pinOrder: ["emitter", "base", "collector"] })

  const trimmer = byKey.get("potentiometer 50K linear RM-065 Potentiometer_Runtron_RM-065_Vertical")
  expect(trimmer?.designators).toEqual(["RV1"])
  expect(trimmer?.ohms).toBe(50_000)
  expect(trimmer?.taper).toBe("linear")
  expect(trimmer?.partType).toBe("RM-065")
  expect(trimmer?.physical).toEqual({ kind: "trimmer", package: "RM-065" })

  const panelPotOffBoard = byKey.get("potentiometer 25K linear panel-pot")
  expect(panelPotOffBoard?.designators).toEqual(["RV5"])
  expect(panelPotOffBoard?.placement).toBe("off-board")
  expect(panelPotOffBoard?.ohms).toBe(25_000)
  expect(panelPotOffBoard?.taper).toBe("linear")
  expect(panelPotOffBoard?.physical).toEqual({ kind: "panel-pot" })

  const panelPotHeader = byKey.get("connector Conn_01x03 PinHeader_1x03_P2.54mm_Vertical")
  expect(panelPotHeader?.designators).toEqual(["RV5"])
  expect(panelPotHeader?.placement).toBe("on-board")
  expect(panelPotHeader?.physical).toEqual({ kind: "pin-header", rows: 1, pins: 3, pitchMm: 2.54 })

  const header = byKey.get("connector Conn_01x02 PinHeader_1x02_P2.54mm_Vertical")
  expect(header?.designators).toEqual(["J1"])
  expect(header?.placement).toBe("on-board")
  expect(header?.physical).toEqual({ kind: "pin-header", rows: 1, pins: 2, pitchMm: 2.54 })
})

test("an unknown footprint refuses naming the footprint and the known list", () => {
  const components: readonly Component[] = [diode("clip_diode")]
  const circuit = boardCircuitFrom({ blocks: [], components, ports: {} }, { clip_diode: "D1" }, {})
  expect(() => derive(circuit, 24, new Map())).toThrow(/"clip_diode"/)
  expect(() => derive(circuit, 24, new Map())).toThrow(/SYNTHETIC:D_5mm/)
  expect(() => derive(circuit, 24, new Map())).toThrow(/D_DO-35_SOD27_P<p>mm_Horizontal/)
})

test("a component with no footprint throws", () => {
  const components: readonly Component[] = [bareResistor("bare_resistor", 100)]
  const circuit = boardCircuitFrom({ blocks: [], components, ports: {} }, { bare_resistor: "R1" }, {})
  expect(() => derive(circuit, 24, new Map([["bare_resistor", 0.01]]))).toThrow(
    /"bare_resistor"/,
  )
})

test("a resistor missing from the dissipation map throws", () => {
  const components: readonly Component[] = [resistor("undissipated_resistor", 100)]
  const circuit = boardCircuitFrom({ blocks: [], components, ports: {} }, { undissipated_resistor: "R1" }, {})
  expect(() => derive(circuit, 24, new Map())).toThrow(/"undissipated_resistor"/)
})

function dipIc(id: string, mpn: string, footprint: string): Component {
  return {
    id, kind: "ic", parameters: {}, part: { mpn, footprint }, pins: {},
    units: [{ name: "MAIN", pins: { "1": net("X") } }],
  }
}

test("an ic derives one line carrying its DIP physical, designator and part type", () => {
  const footprint = "Package_DIP:DIP-16_W7.62mm"
  const circuit = boardCircuitFrom({ blocks: [], components: [dipIc("delay_ic", "PT2399", footprint)], ports: {} }, { delay_ic: "U1" }, {})
  const lines = derive(circuit, 24, new Map())
  expect(lines).toHaveLength(1)
  expect(lines[0]).toMatchObject({
    key: "ic PT2399 DIP-16_W7.62mm", kind: "ic", designators: ["U1"], quantity: 1,
    partType: "PT2399", placement: "on-board",
    physical: { kind: "dip", pins: 16, rowSpacingMm: 7.62, pitchMm: 2.54 },
  })
})

test("an ic with no footprint is refused naming it", () => {
  const bare: Component = { ...dipIc("delay_ic", "PT2399", "x"), part: { mpn: "PT2399" } }
  const circuit = boardCircuitFrom({ blocks: [], components: [bare], ports: {} }, { delay_ic: "U1" }, {})
  expect(() => derive(circuit, 24, new Map())).toThrow(/"delay_ic"/)
})

test("two ics of one part type and footprint share one line", () => {
  const footprint = "Package_DIP:DIP-16_W7.62mm"
  const circuit = boardCircuitFrom(
    { blocks: [], components: [dipIc("a_ic", "PT2399", footprint), dipIc("b_ic", "PT2399", footprint)], ports: {} },
    { a_ic: "U1", b_ic: "U2" }, {})
  const lines = derive(circuit, 24, new Map())
  expect(lines).toHaveLength(1)
  expect(lines[0]?.designators).toEqual(["U1", "U2"])
})

/**
 * EVERY KIND THE MODEL HAS. The footprints are real names a circuit here uses, or a real
 * KiCad name where no circuit here uses that kind on a footprint yet (the switch, the
 * photoresistor and the inductor).
 */
function packaged(
  id: string, kind: Component["kind"], footprint: string, mpn: string | undefined,
  pins: readonly string[] = ["1", "2", "3"],
): Component {
  return {
    id, kind, parameters: {}, part: { footprint, ...(mpn !== undefined ? { mpn } : {}) }, pins: {},
    units: [{ name: "MAIN", pins: Object.fromEntries(pins.map((pin) => [pin, net(`${id}_${pin}`)])) }],
  }
}

function axialDiode(id: string, mpn: string | undefined): Component {
  return packaged(id, "diode", "Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal", mpn, ["anode", "cathode"])
}

function dualOpamp(id: string, mpn: string): Component {
  return {
    id, kind: "opamp", parameters: {}, part: { footprint: "Package_DIP:DIP-8_W7.62mm", mpn },
    pins: { "v+": net("VA"), "v-": net("GND") },
    units: [
      { name: "A", pins: { "in+": net("A_P"), "in-": net("A_N"), out: net("A_O") } },
      { name: "B", pins: { "in+": net("B_P"), "in-": net("B_N"), out: net("B_O") } },
    ],
  }
}

function switchPart(
  id: string, positions: readonly string[], contacts: Readonly<Record<string, readonly (readonly [string, string])[]>>,
): Component {
  return {
    id, kind: "switch", parameters: { positions, contacts },
    part: { footprint: "Button_Switch_THT:SW_PUSH_6mm", mpn: "TC-6610-17-100G" }, pins: {},
    units: [{ name: "MAIN", pins: { "1": net(`${id}_1`), "2": net(`${id}_2`) } }],
  }
}

const LDR_FOOTPRINT = "OptoDevice:R_LDR_5.1x4.3mm_P3.4mm_Vertical"
const INDUCTOR_FOOTPRINT = "Inductor_THT:L_Axial_L5.3mm_D2.2mm_P10.16mm_Horizontal_Vishay_IM-1"

function photoresistor(id: string, mpn: string | undefined): Component {
  return {
    id, kind: "photoresistor", parameters: { ohms: 1_000_000 },
    part: { footprint: LDR_FOOTPRINT, ...(mpn !== undefined ? { mpn } : {}) }, pins: {},
    units: [{ name: "MAIN", pins: { a: net(`${id}_A`), b: net(`${id}_B`) } }],
  }
}

function inductor(id: string, henries: number): Component {
  return {
    id, kind: "inductor", parameters: { henries }, part: { footprint: INDUCTOR_FOOTPRINT, mpn: "IM02BH472K" },
    pins: {}, units: [{ name: "MAIN", pins: { a: net(`${id}_A`), b: net(`${id}_B`) } }],
  }
}

function boardOf(components: readonly Component[], pinNumbers: Readonly<Record<string, Readonly<Record<string, string>>>> = {}) {
  const designators = Object.fromEntries(components.map((component, index) => [component.id, `X${index + 1}`]))
  return boardCircuitFrom({ blocks: [], components, ports: {} }, designators, pinNumbers)
}

test("diode, opamp, ic (TO-220, TO-92, relay, DC-DC), switch, inductor and photoresistor each derive a line", () => {
  const circuit = boardOf([
    axialDiode("clamp_diode", "1N4148-TAP"),
    dualOpamp("buffer_amp", "TLC2272ACP"),
    packaged("rail_regulator", "ic", "Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown", "LM2940CT-12/NOPB"),
    packaged("bypass_fet", "ic", "Package_TO_SOT_THT:TO-92_Inline", "TN0702N3-G"),
    packaged("bypass_relay", "ic", "h7_platform:Relay_DPDT_Omron_G6K-2P-Y", "G6K-2P-Y-DC3",
      ["1", "2", "3", "4", "5", "6", "7", "8"]),
    packaged("logic_converter", "ic", "Converter_DCDC:Converter_DCDC_RECOM_R-78E-0.5_THT", "R-78E3.3-0.5"),
    switchPart("tap_switch", ["released", "pressed"], { released: [], pressed: [["1", "2"]] }),
    inductor("filter_inductor", 0.0047),
    photoresistor("gain_cell", "NSL-19M51"),
  ])

  const lines = derive(circuit, 12, new Map())
  expect(lines.map((line) => line.key).sort()).toEqual([
    "diode 1N4148-TAP D_DO-35_SOD27_P7.62mm_Horizontal",
    "ic G6K-2P-Y-DC3 Relay_DPDT_Omron_G6K-2P-Y",
    "ic LM2940CT-12/NOPB TO-220-3_Horizontal_TabDown",
    "ic R-78E3.3-0.5 Converter_DCDC_RECOM_R-78E-0.5_THT",
    "ic TN0702N3-G TO-92_Inline",
    "inductor 4.7mH IM02BH472K L_Axial_L5.3mm_D2.2mm_P10.16mm_Horizontal_Vishay_IM-1",
    "opamp TLC2272ACP DIP-8_W7.62mm",
    "photoresistor NSL-19M51 R_LDR_5.1x4.3mm_P3.4mm_Vertical",
    "switch TC-6610-17-100G 1P1T SW_PUSH_6mm",
  ])
  const byKey = new Map(lines.map((line) => [line.key, line]))
  expect(byKey.get("ic LM2940CT-12/NOPB TO-220-3_Horizontal_TabDown")?.physical).toEqual({ kind: "to220", pins: 3, mounting: "laid-down" })
  expect(byKey.get("ic TN0702N3-G TO-92_Inline")?.physical).toEqual({ kind: "to92-no-pinout" })
  expect(byKey.get("ic G6K-2P-Y-DC3 Relay_DPDT_Omron_G6K-2P-Y")?.physical)
    .toEqual({ kind: "module", footprintName: "Relay_DPDT_Omron_G6K-2P-Y" })
  expect(byKey.get("opamp TLC2272ACP DIP-8_W7.62mm")).toMatchObject({
    kind: "opamp", partType: "TLC2272ACP", quantity: 1,
    physical: { kind: "dip", pins: 8, rowSpacingMm: 7.62, pitchMm: 2.54 },
  })
})

test("a diode line carries its part type, an axial-diode physical and the rail as its reverse voltage, unrounded", () => {
  const lines = derive(boardOf([axialDiode("clamp_a", "BAT43-TAP"), axialDiode("clamp_b", "BAT43-TAP")]), 13.5, new Map())
  expect(lines).toHaveLength(1)
  expect(lines[0]).toMatchObject({
    kind: "diode", partType: "BAT43-TAP", designators: ["X1", "X2"], quantity: 2,
    physical: { kind: "axial-diode", body: "DO-35", leadSpacingMm: 7.62 },
    // The rail itself, NOT requiredCapacitorVolts' rating series (which would give 25).
    minVolts: 13.5,
  })
})

test("a diode the circuit names no part type for refuses, naming part.mpn", () => {
  expect(() => derive(boardOf([axialDiode("clamp_diode", undefined)]), 12, new Map()))
    .toThrow(/"clamp_diode"[\s\S]*part\.mpn/)
})

test("an opamp's line carries its part type and its envelope", () => {
  const [line] = derive(boardOf([dualOpamp("buffer_amp", "TLC2272ACP")]), 12, new Map())
  expect(line).toMatchObject({ kind: "opamp", partType: "TLC2272ACP", requirement: { kind: "envelope" } })
})

test("a bare-pad test point yields no line and is reported as nothing to buy", () => {
  const pad = (id: string): Component => packaged(id, "connector", "TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm", undefined, ["1"])
  const loop = packaged("gnd_loop", "connector", "TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm", "5001", ["1"])
  const circuit = boardOf([pad("tp_a"), pad("tp_b"), loop])
  const lines = derive(circuit, 12, new Map())
  expect(lines.map((line) => line.key)).toEqual(["connector 5001 TestPoint_Loop_D2.50mm_Drill1.0mm"])
  expect(lines[0]?.physical).toEqual({ kind: "test-loop" })
  expect(nothingToBuy(circuit)).toEqual([{
    footprintName: "TestPoint_THTPad_D2.0mm_Drill1.0mm", what: "bare test pad", designators: ["X1", "X2"],
  }])
})

test("an inductor carries its inductance in the key and on the line, and no current rating", () => {
  const [line] = derive(boardOf([inductor("filter_inductor", 0.0047)]), 12, new Map())
  expect(line).toMatchObject({ kind: "inductor", henries: 0.0047, partType: "IM02BH472K" })
  expect(line?.minVolts).toBeUndefined()
  expect(line?.minWatts).toBeUndefined()
})

test("a ferrite bead refuses: it is rated by impedance, and no rule compares one", () => {
  const bead: Component = {
    ...inductor("supply_bead", 2.6e-7),
    part: { footprint: INDUCTOR_FOOTPRINT, mpn: "BLM21PG221SN1D", beadImpedance: { ohms: 220, hertz: 100e6 } },
  }
  expect(() => derive(boardOf([bead]), 12, new Map())).toThrow(/"supply_bead"[\s\S]*impedance/)
})

test("a switch's poles and throws come from the model's positions and contacts", () => {
  const dpdt = switchPart("bypass_switch", ["a", "b"], {
    a: [["c1", "a1"], ["c2", "a2"]], b: [["c1", "b1"], ["c2", "b2"]],
  })
  const centreOff = switchPart("boost_cut", ["boost", "off", "cut"], {
    boost: [["common", "boost"]], off: [], cut: [["common", "cut"]],
  })
  const lines = derive(boardOf([dpdt, centreOff]), 12, new Map())
  const byId = new Map(lines.map((line) => [line.designators[0], line]))
  expect(byId.get("X1")).toMatchObject({ poles: 2, throws: 2 })
  expect(byId.get("X2")).toMatchObject({ poles: 1, throws: 2 })
})

test("a switch whose contacts are one pole bridging two terminals counts one pole, not two", () => {
  const bridging = switchPart("shorting_switch", ["open", "shorted"], {
    open: [], shorted: [["common", "t1"], ["common", "t2"]],
  })
  const [line] = derive(boardOf([bridging]), 12, new Map())
  expect(line).toMatchObject({ poles: 1, throws: 1 })
})

test("a switch closing no contact in any position refuses: its poles and throws cannot be derived", () => {
  const inert = switchPart("unused_switch", ["no plug", "plug in"], { "no plug": [], "plug in": [] })
  expect(() => derive(boardOf([inert]), 12, new Map())).toThrow(/"unused_switch"[\s\S]*poles/)
})

test("a switch position with no contacts entry refuses rather than reading it as open", () => {
  const missing = switchPart("half_switch", ["released", "pressed"], { pressed: [["1", "2"]] })
  expect(() => derive(boardOf([missing]), 12, new Map())).toThrow(/"half_switch"[\s\S]*"released"/)
})

test("a photoresistor is bought by part type: no ohms on the line, and no part type refuses", () => {
  const [line] = derive(boardOf([photoresistor("gain_cell", "NSL-19M51")]), 12, new Map())
  expect(line).toMatchObject({ kind: "photoresistor", partType: "NSL-19M51" })
  expect(line?.ohms).toBeUndefined()
  expect(() => derive(boardOf([photoresistor("gain_cell", undefined)]), 12, new Map()))
    .toThrow(/"gain_cell"[\s\S]*part\.mpn/)
})

test("a TO-92 ic with no PIN_NUMBERS derives a TO-92 line with no pinout to compare; its envelope names the device", () => {
  const [line] = derive(boardOf([packaged("bypass_fet", "ic", "Package_TO_SOT_THT:TO-92_Inline", "TN0702N3-G")]), 12, new Map())
  expect(line).toMatchObject({ kind: "ic", partType: "TN0702N3-G", physical: { kind: "to92-no-pinout" }, requirement: { kind: "envelope" } })
})

test("an ic the circuit names no part type for refuses, naming part.mpn: a TO-220 ic and a DIP ic", () => {
  const regulator = packaged("rail_regulator", "ic", "Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown", undefined)
  expect(() => derive(boardOf([regulator]), 12, new Map())).toThrow(/"rail_regulator"[\s\S]*part\.mpn/)
  const delay = { ...dipIc("delay_ic", "PT2399", "Package_DIP:DIP-16_W7.62mm"), part: { footprint: "Package_DIP:DIP-16_W7.62mm" } }
  expect(() => derive(boardOf([delay]), 12, new Map())).toThrow(/"delay_ic"[\s\S]*part\.mpn/)
})

test("a bjt with no PIN_NUMBERS[\"bjt\"] still refuses", () => {
  expect(() => derive(boardOf([bjt("gain_transistor")]), 12, new Map())).toThrow(/PIN_NUMBERS\["bjt"\]/)
})

function zener(id: string, symbol: string | undefined): Component {
  const base = axialDiode(id, "1N5242B")
  return { ...base, part: { ...base.part, ...(symbol !== undefined ? { symbol } : {}) } }
}

test("a zener (a D_Zener symbol, in any library) has no rail reverse-voltage requirement", () => {
  for (const symbol of ["Device:D_Zener", "SomeLib:D_Zener_Small"]) {
    const [line] = derive(boardOf([zener("bias_zener", symbol)]), 12, new Map())
    expect(line).toMatchObject({ kind: "diode", partType: "1N5242B" })
    expect(line?.minVolts).toBeUndefined()
  }
})

test("every other diode keeps the rail rule, including one with no symbol", () => {
  for (const symbol of ["Diode:1N4148", undefined]) {
    const [line] = derive(boardOf([zener("clamp", symbol)]), 12, new Map())
    expect(line?.minVolts).toBe(12)
  }
})

test("two test loops with different net labels, the same footprint and part, are one line of quantity 2", () => {
  const loop = (id: string, label: string): Component => {
    const base = packaged(id, "connector", "TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm", "5001", ["1"])
    return { ...base, part: { ...base.part, value: label } }
  }
  const lines = derive(boardOf([loop("tp_gnd", "GND"), loop("tp_va", "VA")]), 12, new Map())
  expect(lines).toHaveLength(1)
  expect(lines[0]).toMatchObject({
    key: "connector 5001 TestPoint_Loop_D2.50mm_Drill1.0mm", quantity: 2, designators: ["X1", "X2"],
  })
})
