import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import {
  footprintFilePath,
  footprintPadKinds,
  footprintPads,
  isThroughHole,
  MECHANICAL_PADS,
  mechanicalPads,
} from "../../lib/kicad/footprint-pads.ts"
import {
  H7_SEED_PROTOTYPE_LIBRARY,
  PROJECT_FOOTPRINT_LIBRARIES,
} from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { H7_PLATFORM_FOOTPRINT_LIBRARY } from "../../circuits/h7-platform/footprint-library.ts"

// Negative-control ids are joined in code so the footprint-name sweep (footprint-sweep.ts) does not read them as claims of a real footprint.
const dir = defaultFootprintDir(defaultKicadCli())
const AXIAL = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal"
const TSSOP = "Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm"
const POT = "h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical"
/** The stack's byte-for-byte copy of POT (COPIED_FOOTPRINTS, circuits/h7-seed-stack/footprints.ts). */
const STACK_POT = "h7_seed_stack:Potentiometer_Bourns_PTV09A-6_Single_Vertical"
const DC_JACK = "h7_seed_prototype:BarrelJack_CUI_PJ-057AH_Horizontal"
const MOUNTING_HOLE = "MountingHole:MountingHole_2.1mm"
// Fixture footprints that are not real parts (tests/fixtures/pad-kinds.pretty), reached as a project library.
const FIXTURE_LIBRARIES = { Pad_Kinds_Fixture: path.join(import.meta.dir, "..", "fixtures", "pad-kinds.pretty") }
const fixture = (name: string): string => ["Pad_Kinds_Fixture", name].join(":")

describe("footprintPadKinds", () => {
  test("an axial resistor is two through-hole pads", () => {
    expect(footprintPadKinds(AXIAL, dir)).toEqual({ tht: 2, npth: 0, smd: 0 })
    expect(isThroughHole(AXIAL, dir)).toBe(true)
  })
  test("a TSSOP-28 is 28 smd pads", () => {
    expect(footprintPadKinds(TSSOP, dir)).toEqual({ tht: 0, npth: 0, smd: 28 })
    expect(isThroughHole(TSSOP, dir)).toBe(false)
  })
  test("an unknown library throws naming it", () => {
    expect(() => footprintPadKinds(["No_Such_Lib", "X"].join(":"), dir)).toThrow(/No_Such_Lib/)
  })
  test("an unknown footprint throws naming it", () => {
    expect(() => footprintPadKinds(["Package_SO", "No_Such_Footprint"].join(":"), dir)).toThrow(/No_Such_Footprint/)
  })
  test("a footprint of unplated holes alone is not through-hole: no hole carries a lead", () => {
    expect(footprintPadKinds(MOUNTING_HOLE, dir)).toEqual({ tht: 0, npth: 1, smd: 0 })
    expect(isThroughHole(MOUNTING_HOLE, dir)).toBe(false)
  })
  test("a footprint with plated through-hole pads and an smd pad is not through-hole", () => {
    expect(footprintPadKinds(fixture("Mixed_THT_SMD"), dir, FIXTURE_LIBRARIES)).toEqual({ tht: 2, npth: 0, smd: 1 })
    expect(isThroughHole(fixture("Mixed_THT_SMD"), dir, FIXTURE_LIBRARIES)).toBe(false)
  })
  test("a pad type it does not classify throws, naming the footprint, the pad and the type", () => {
    // Two unplated holes and a KiCad `connect` pad: before final review M4 the connect pad was dropped silently.
    const id = fixture("Unknown_Pad_Type")
    expect(() => footprintPadKinds(id, dir, FIXTURE_LIBRARIES)).toThrow(/Unknown_Pad_Type[\s\S]*pad "1"[\s\S]*"connect"/)
    expect(() => isThroughHole(id, dir, FIXTURE_LIBRARIES)).toThrow(/connect/)
  })
  test("an id without a library separator throws", () => {
    expect(() => footprintPadKinds("nolibrary", dir)).toThrow(/Library:Name/)
  })
})

describe("footprintPadKinds with a project library", () => {
  test("the project libraries are the h7 Seed prototype's footprints.pretty and the platform's (the relay, G351)", () => {
    expect(PROJECT_FOOTPRINT_LIBRARIES).toEqual({ h7_platform: H7_PLATFORM_FOOTPRINT_LIBRARY, h7_seed_prototype: H7_SEED_PROTOTYPE_LIBRARY })
    expect(H7_SEED_PROTOTYPE_LIBRARY.endsWith(path.join("circuits", "h7-seed-prototype", "footprints.pretty"))).toBe(true)
  })
  test("the PTV09A-6: three pins and two plated lug slots, all through-hole, and no hole for the axis boss", () => {
    // Bourns PTV09 Series REV. 01/25 p. 1, RECOMMENDED PCB LAYOUT (HORIZONTAL/REAR MOUNT): 3 x 1.0 pins and two 2.2 x
    // 1.8 slots; no hole on the axis (CR-SEED-POT-PTV09). The slots are the "MP" pads, on no net.
    expect(footprintPadKinds(POT, dir, PROJECT_FOOTPRINT_LIBRARIES)).toEqual({ tht: 5, npth: 0, smd: 0 })
    expect(isThroughHole(POT, dir, PROJECT_FOOTPRINT_LIBRARIES)).toBe(true)
    expect(footprintPads(POT, dir, PROJECT_FOOTPRINT_LIBRARIES).map((p) => p.number)).toEqual(["1", "2", "3", "MP", "MP"])
    expect([...mechanicalPads(POT, MECHANICAL_PADS)]).toEqual(["MP"])
  })
  test("the RV16AF-41's footprint is gone from the project library (superseded by the PTV09A-6, G329)", () => {
    expect(fs.existsSync(path.join(H7_SEED_PROTOTYPE_LIBRARY, ["Potentiometer_Alpha_RV16AF-41", "Vertical.kicad_mod"].join("_")))).toBe(false)
  })
  test("the PJ-057AH: three slotted terminals, plated, and one unplated locating peg hole", () => {
    // Same Sky PJ-057AH (09/12/2024) p. 2, Recommended PCB Layout: 3-(3.0 x 0.8) slots, one 2.10 peg hole.
    expect(footprintPadKinds(DC_JACK, dir, PROJECT_FOOTPRINT_LIBRARIES)).toEqual({ tht: 3, npth: 1, smd: 0 })
    expect(isThroughHole(DC_JACK, dir, PROJECT_FOOTPRINT_LIBRARIES)).toBe(true)
  })
  test("a project footprint resolves to its file in the project library, not the installed root", () => {
    expect(footprintFilePath(POT, dir, PROJECT_FOOTPRINT_LIBRARIES)).toBe(
      path.join(H7_SEED_PROTOTYPE_LIBRARY, "Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod"),
    )
  })
  test("without the project map, a project fpid is an unknown library", () => {
    expect(() => footprintPadKinds(POT, dir)).toThrow(/h7_seed_prototype/)
  })
  test("an unknown project footprint throws naming it", () => {
    const missing = ["h7_seed_prototype", "No_Such_Project_Footprint"].join(":")
    expect(() => footprintPadKinds(missing, dir, PROJECT_FOOTPRINT_LIBRARIES)).toThrow(/No_Such_Project_Footprint/)
  })
  test("a project library whose directory is absent throws naming it", () => {
    const absent = path.join(os.tmpdir(), "no-such-project-footprints-4b.pretty")
    const fpid = ["Absent_Project_Lib", "X"].join(":")
    expect(() => footprintPadKinds(fpid, dir, { Absent_Project_Lib: absent })).toThrow(/Absent_Project_Lib/)
  })
  test("a nickname present in both the installed root and the project map throws", () => {
    // Package_DIP is installed; naming a project library by it would make the fpid resolve from two places.
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shadow-"))
    const shadow = path.join(tmp, "Package_DIP.pretty")
    fs.mkdirSync(shadow)
    try {
      const fpid = ["Package_DIP", "DIP-8_W7.62mm"].join(":")
      expect(() => footprintPadKinds(fpid, dir, { Package_DIP: shadow })).toThrow(/both/)
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  })
})

describe("footprintPads and the per-footprint mechanical-pad entry", () => {
  test("every pad is listed in file order, a repeated number as two pads", () => {
    const pads = footprintPads("Button_Switch_THT:SW_PUSH_6mm", dir).map((p) => p.number)
    expect(pads).toEqual(["1", "1", "2", "2"])
  })
  test("an unnumbered pad keeps its empty number", () => {
    const pads = footprintPads(DC_JACK, dir, PROJECT_FOOTPRINT_LIBRARIES)
    expect(pads.some((p) => p.number === "" && p.type === "np_thru_hole")).toBe(true)
  })
  test("a footprint's entry excuses exactly the pads it names, and no entry excuses none", () => {
    const table = { [AXIAL]: ["MP"] }
    expect([...mechanicalPads(AXIAL, table)]).toEqual(["MP"])
    expect(mechanicalPads(TSSOP, table).size).toBe(0)
  })
  test("the committed table names the PTV09A-6's two lug slots, \"MP\", in the prototype's library and the stack's copy, and nothing else", () => {
    expect(MECHANICAL_PADS).toEqual({ [POT]: ["MP"], [STACK_POT]: ["MP"] })
  })
})
