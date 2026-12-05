/**
 * The Seed prototype's part choices (h7 Seed prototype plan, Task 4): every through-hole part has
 * an MPN and a footprint that the installed KiCad library shows is through-hole, every codec-path
 * footprint resolves on disk and is surface-mount, the per-block maps cover the reused blocks
 * exactly, and every ruling a part names is a heading in docs/h7-seed-prototype/decisions.md.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { footprintPadKinds, isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { codecBlock } from "../../circuits/h7-platform/pedal/codec.ts"
import { codecSupBlock } from "../../circuits/h7-platform/pedal/codec-sup.ts"
import { saiIsoBlock } from "../../circuits/h7-platform/pedal/sai-iso.ts"
import { withFootprints } from "../../circuits/h7-seed-prototype/footprints.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import {
  CODEC_PATH_BLOCK_FOOTPRINTS,
  CODEC_PATH_FOOTPRINTS,
  CODEC_PATH_PACKAGES,
  OPEN_PART_CHOICES,
  THT_PARTS,
  THT_PASSIVE_FOOTPRINTS,
} from "../../circuits/h7-seed-prototype/parts.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
const DECISIONS = fs.readFileSync(
  path.join(import.meta.dir, "../../docs/h7-seed-prototype/decisions.md"),
  "utf8",
)

function isSmdOnly(fpid: string): boolean {
  const { tht, smd } = footprintPadKinds(fpid, DIR)
  return tht === 0 && smd > 0
}

describe("through-hole parts", () => {
  const entries = Object.entries(THT_PARTS)

  test("the table is not empty", () => {
    expect(entries.length).toBeGreaterThan(15)
  })

  /**
   * The one entry with no MPN: the hung boards' solder-wire pads (J13, J15), where the footswitch lead is soldered in
   * and no part is fitted (CR-SEED-FSW-WIRE-PADS). Named by key, never by kind, and held to no MPN and its stated value.
   */
  const NO_PART_FITTED: Readonly<Record<string, string>> = {
    FOOTSWITCH_WIRE_PADS: "J13 and J15: the footswitch lead soldered into the hung board, no part fitted",
  }

  for (const [key, entry] of entries) {
    test(`${key} has an MPN (or is the named no-part entry) and a through-hole footprint`, () => {
      if (NO_PART_FITTED[key] !== undefined) {
        expect({ mpn: entry.part.mpn, value: entry.part.value }).toEqual({ mpn: undefined, value: "solder wire 0.25 mm²" })
      } else {
        expect(entry.part.mpn ?? "").not.toBe("")
      }
      const fp = entry.part.footprint
      if (fp === undefined) throw new Error(`${key} has no footprint`)
      expect(isThroughHole(fp, DIR, PROJECT_FOOTPRINT_LIBRARIES)).toBe(true)
    })
    test(`${key} names the part it replaces and a ruling recorded in decisions.md`, () => {
      expect(entry.replaces).not.toBe("")
      expect(DECISIONS).toContain(`### ${entry.ruling}`)
    })
  }

  for (const [key, fp] of Object.entries(THT_PASSIVE_FOOTPRINTS)) {
    test(`passive family ${key} has a through-hole footprint`, () => {
      expect(isThroughHole(fp, DIR)).toBe(true)
    })
  }
})

describe("parts on the project footprint library (Task 4b)", () => {
  test("the PTV09A-6 (G329-G331) and the PJ-057AH are chosen, on h7_seed_prototype footprints, and no longer open", () => {
    expect(THT_PARTS["CONTROL_POT"]?.part.footprint).toBe(["h7_seed_prototype", "Potentiometer_Bourns_PTV09A-6_Single_Vertical"].join(":"))
    expect(THT_PARTS["CONTROL_POT"]?.part.mpn).toBe("PTV09A-6 B10K")
    expect(THT_PARTS["CONTROL_POT"]?.part.symbol).toBe("Device:R_Potentiometer")
    expect(THT_PARTS["CONTROL_POT"]?.ruling).toBe("CR-SEED-POT-PTV09")
    expect(THT_PARTS["CONTROL_POT"]?.replaces).toContain("RV16AF-41")
    expect(THT_PARTS["DC_JACK"]?.part.footprint).toBe(["h7_seed_prototype", "BarrelJack_CUI_PJ-057AH_Horizontal"].join(":"))
    expect(THT_PARTS["DC_JACK"]?.part.mpn).toBe("PJ-057AH")
    expect(THT_PARTS["DC_JACK"]?.ruling).toBe("CR-SEED-DC-JACK")
    const openKeys = OPEN_PART_CHOICES.map((o) => o.key)
    expect(openKeys).not.toContain("CONTROL_POT")
    expect(openKeys).not.toContain("DC_JACK")
    expect(DECISIONS).not.toContain("### CR-SEED-OPEN-POT")
    expect(DECISIONS).not.toContain("### CR-SEED-OPEN-DC-JACK")
  })
})

describe("choices left open", () => {
  test("each open choice names a ruling recorded in decisions.md and is not also in the table", () => {
    expect(OPEN_PART_CHOICES.length).toBeGreaterThan(0)
    for (const open of OPEN_PART_CHOICES) {
      expect(DECISIONS).toContain(`### ${open.ruling}`)
      expect(open.why).not.toBe("")
      expect(Object.keys(THT_PARTS)).not.toContain(open.key)
    }
  })
})

describe("codec-path footprints", () => {
  test("every value resolves on disk and is surface-mount", () => {
    const values = Object.values(CODEC_PATH_FOOTPRINTS)
    expect(values.length).toBeGreaterThan(30)
    for (const fp of values) expect(isSmdOnly(fp)).toBe(true)
  })

  test("every Task 6 package constant resolves on disk and is surface-mount", () => {
    const values = Object.values(CODEC_PATH_PACKAGES)
    expect(values.length).toBeGreaterThan(5)
    for (const fp of values) expect(isSmdOnly(fp)).toBe(true)
  })

  test("each block's map covers that block exactly", () => {
    expect(() => withFootprints(codecBlock(), CODEC_PATH_BLOCK_FOOTPRINTS.codec)).not.toThrow()
    expect(() => withFootprints(codecSupBlock(), CODEC_PATH_BLOCK_FOOTPRINTS.codecSup)).not.toThrow()
    expect(() => withFootprints(saiIsoBlock(), CODEC_PATH_BLOCK_FOOTPRINTS.saiIso)).not.toThrow()
  })

  test("the flat map is the union of the block maps", () => {
    const union = {
      ...CODEC_PATH_BLOCK_FOOTPRINTS.codec,
      ...CODEC_PATH_BLOCK_FOOTPRINTS.codecSup,
      ...CODEC_PATH_BLOCK_FOOTPRINTS.saiIso,
    }
    expect(CODEC_PATH_FOOTPRINTS).toEqual(union)
    const sizes = Object.values(CODEC_PATH_BLOCK_FOOTPRINTS).map((m) => Object.keys(m).length)
    expect(Object.keys(CODEC_PATH_FOOTPRINTS).length).toBe(sizes.reduce((a, b) => a + b, 0))
  })

  test("the SG-210STF is the only oscillator: the through-hole one found is open, not placed", () => {
    expect(isSmdOnly(CODEC_PATH_FOOTPRINTS.u_xo ?? "")).toBe(true)
    expect(Object.keys(THT_PARTS)).not.toContain("OSCILLATOR_12M288_THT")
    const open = OPEN_PART_CHOICES.find((o) => o.key === "OSCILLATOR_12M288_THT")
    expect(open?.ruling).toBe("CR-SEED-OSCILLATOR")
    expect(open?.why ?? "").toContain("not orderable")
  })
})
