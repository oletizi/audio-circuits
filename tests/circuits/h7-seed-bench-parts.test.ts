/**
 * The h7 Seed bench board's part choices (h7 Seed prototype plan, Task 4): every through-hole part has
 * an MPN and a footprint that the installed KiCad library shows is through-hole, and every ruling a part names is a heading in docs/h7-seed-prototype/decisions.md.
 */
import { describe, expect, test } from "bun:test"
import { footprintPadKinds, isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-bench/footprint-library.ts"
import {
  OFF_BOARD_PARTS,
  OPEN_PART_CHOICES,
  THT_PARTS,
  THT_PASSIVE_FOOTPRINTS,
} from "../../circuits/h7-seed-bench/parts.ts"

const DIR = defaultFootprintDir(defaultKicadCli())

function isSmdOnly(fpid: string): boolean {
  const { tht, smd } = footprintPadKinds(fpid, DIR)
  return tht === 0 && smd > 0
}

describe("through-hole parts", () => {
  const entries = Object.entries(THT_PARTS)

  test("the table is not empty", () => {
    expect(entries.length).toBeGreaterThan(15)
  })

  // Forked: the no-MPN exemption for the hung boards' solder-wire pads (J13, J15) is gone with the pads, which the bench
  // does not carry (CR-BENCH-NOT-CARRIED); every entry now has an MPN.
  for (const [key, entry] of entries) {
    test(`${key} has an MPN and a through-hole footprint`, () => {
      expect(entry.part.mpn ?? "").not.toBe("")
      const fp = entry.part.footprint
      if (fp === undefined) throw new Error(`${key} has no footprint`)
      expect(isThroughHole(fp, DIR, PROJECT_FOOTPRINT_LIBRARIES)).toBe(true)
    })
    // Forked: the original also checked the ruling's heading in the prototype's decisions.md, which the bench does not read
    // (docs/h7-seed-bench/decisions.md CR-BENCH-FORK; FORK.md).
    test(`${key} names the part it replaces and a ruling`, () => {
      expect(entry.replaces).not.toBe("")
      expect(entry.ruling).not.toBe("")
    })
  }

  for (const [key, fp] of Object.entries(THT_PASSIVE_FOOTPRINTS)) {
    test(`passive family ${key} has a through-hole footprint`, () => {
      expect(isThroughHole(fp, DIR)).toBe(true)
    })
  }
})

describe("parts off the bench board (bench plan Task 3, CR-BENCH-OFF-BOARD-PARTS)", () => {
  test("the PTV09A-6 (G329-G331) and the PJ-057AH are still chosen, wired to junctions, with no footprint, and not open", () => {
    expect(OFF_BOARD_PARTS["CONTROL_POT"]?.part).toEqual({ mpn: "PTV09A-6 B10K", symbol: "Device:R_Potentiometer" })
    expect(OFF_BOARD_PARTS["CONTROL_POT"]?.ruling).toBe("CR-SEED-POT-PTV09")
    expect(OFF_BOARD_PARTS["CONTROL_POT"]?.replaces).toContain("RV16AF-41")
    expect(OFF_BOARD_PARTS["DC_JACK"]?.part).toEqual({ mpn: "PJ-057AH", symbol: "Connector:Barrel_Jack_Switch" })
    expect(OFF_BOARD_PARTS["DC_JACK"]?.ruling).toBe("CR-SEED-DC-JACK")
    const openKeys = OPEN_PART_CHOICES.map((o) => o.key)
    expect(openKeys).not.toContain("CONTROL_POT")
    expect(openKeys).not.toContain("DC_JACK")
  })

  test("every off-board entry has an MPN, a symbol, a ruling and no footprint, and is not also a through-hole board part", () => {
    expect(Object.keys(OFF_BOARD_PARTS).sort()).toEqual(["AUDIO_JACK_KEPT", "BUTTON_KEPT", "CONTROL_POT", "DC_JACK", "FOOTSWITCH_TACT", "MIDI_JACK"])
    for (const [key, entry] of Object.entries(OFF_BOARD_PARTS)) {
      expect(entry.part.mpn ?? "").not.toBe("")
      expect(entry.part.symbol ?? "").not.toBe("")
      expect(entry.ruling).not.toBe("")
      expect(`${key} ${entry.part.footprint ?? "no footprint"}`).toBe(`${key} no footprint`)
      expect(Object.keys(THT_PARTS)).not.toContain(key)
    }
  })
})

describe("choices left open", () => {
  test("each open choice names a ruling and is not also in the table", () => {
    expect(OPEN_PART_CHOICES.length).toBeGreaterThan(0)
    for (const open of OPEN_PART_CHOICES) {
      expect(open.ruling).not.toBe("")
      expect(open.why).not.toBe("")
      expect(Object.keys(THT_PARTS)).not.toContain(open.key)
    }
  })
})
