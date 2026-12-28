/**
 * THE SPAN TABLE AGAINST THE PARTS CATALOGUE: is the part whose geometry a
 * family records the part `parts/*.json` actually buys?
 *
 * **IT EXISTS BECAUSE THE ANSWER IS NO FOR ONE FAMILY AND NOTHING COULD SEE IT.**
 * `lib/kicad/lead-span.ts` records the DIN0207 family's geometry as Vishay
 * MBB/SMA 0207's, cited to Vishay document 28766. Nine `parts/resistor-*-0207.json`
 * files fit that same footprint with Yageo MFR-25FBF52-xxx.
 * `grep -rn "MFR-25\|Yageo" lib docs/stripboard` returned NOTHING: the geometry
 * stack had never heard of the part the BOM orders, and the only cross-table test
 * in the area was the footprint-coverage pair in `./lead-span.test.ts`, which is
 * about names rather than parts.
 *
 * **WHAT THAT COSTS, STATED RATHER THAN IMPLIED.** Both recorded bounds are a
 * different manufacturer's guarantees than the parts in the drawer. The FLOOR
 * does not move (the MFR-25's worst-case body gives the same five holes), but
 * `leadLengthMm` is the only dimension that sets the MAXIMUM, the recorded
 * 16-hole ceiling is `TOOL_MAX_SPAN_HOLES` clamping a 28mm VISHAY lead, and the
 * Yageo part's lead length is recorded nowhere. `MBB0207`'s own comment and
 * `docs/stripboard/pipeline-verification.md` §9.3 carry the rest.
 *
 * **THIS FILE DOES NOT CLOSE THE GAP - IT PINS IT.** No lead length is invented
 * here: closing it means reading the MFR-25's own figure off its datasheet. What
 * this file forecloses is the gap WIDENING in silence, which is what happened the
 * first time. `DIVERGENT` below records each mismatched catalogue series with its
 * reason (five for 0207 since the h7 Seed stack's parts list), and a part file
 * naming a manufacturer or series the span table has not heard of fails the
 * second test by name rather than being absorbed.
 *
 * **ITS OWN FILE** because `./lead-span.test.ts` is at 469 lines against this
 * repository's 300-500 ceiling, and because the seam is real: that file checks
 * the geometry against its own arithmetic and its own sources, this one checks it
 * against a different table maintained for a different purpose.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { LEAD_SPANS } from "../../lib/kicad/lead-span.ts"
import { isRecord } from "../../lib/guards.ts"

const REPO_ROOT = path.resolve(import.meta.dir, "..", "..")
const PARTS_DIR = path.join(REPO_ROOT, "parts")

interface CataloguePart {
  readonly file: string
  readonly manufacturer: string
  readonly mpn: string
  readonly package: string
}

/**
 * Every `parts/*.json` that states a package, read off disk.
 *
 * REFUSES A FILE IT CANNOT READ rather than skipping it, for the reason
 * `./footprint-library.ts` gives: a catalogue walk that silently dropped the one
 * divergent entry would be a check that passed by looking at less than it claims.
 */
function catalogueParts(): readonly CataloguePart[] {
  const found: CataloguePart[] = []
  for (const name of fs.readdirSync(PARTS_DIR).sort()) {
    if (!name.endsWith(".json")) continue
    const file = path.join(PARTS_DIR, name)
    const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
    if (!isRecord(parsed)) throw new Error(`${file} does not hold a JSON object`)
    const specs = parsed["specs"]
    if (!isRecord(specs)) continue
    const pkg = specs["package"]
    if (typeof pkg !== "string") continue
    const manufacturer = parsed["manufacturer"]
    const mpn = parsed["mpn"]
    if (typeof manufacturer !== "string" || typeof mpn !== "string") {
      throw new Error(
        `${file} states a package but no string manufacturer and mpn, so the part whose ` +
          "geometry the span table should be recording cannot be named. It is not skipped: a " +
          "part file with a package and no identity is exactly the entry this check exists to " +
          "notice.",
      )
    }
    found.push({ file: path.relative(REPO_ROOT, file), manufacturer, mpn, package: pkg })
  }
  return found
}

/**
 * `specs.package` to the `LEAD_SPANS` footprint that package is fitted to.
 *
 * ENUMERATED BY NAME AND NOT PATTERN-MATCHED. A rule that turned "0207" into a
 * footprint name by string surgery would quietly match a package nobody checked;
 * an empty whitelist that refuses loudly beats a general rule that accepts a
 * guess, which is this repository's own posture. A package not in here is a
 * package whose geometry claim nobody has made, and the first test says how many
 * there are so the number cannot drift to zero unnoticed.
 */
const PACKAGE_FOOTPRINTS: ReadonlyMap<string, string> = new Map([
  ["0207", "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"],
])

/**
 * The recorded divergences: a package whose `LEAD_SPANS` geometry names a
 * DIFFERENT part from the one the catalogue buys.
 *
 * **BOTH SIDES ARE NAMED, AND THAT IS NOT BELT-AND-BRACES.** An entry recording
 * only the manufacturer the span table has would be satisfied by ANY catalogue
 * part for that package - a third manufacturer arriving tomorrow would be
 * absorbed by the entry written for Yageo, which is the widening this file exists
 * to prevent. MEASURED: with the value a bare `"Vishay"`, changing one part file
 * to Vitrohm MRE25-100K left the loop below silent. So an entry pins the
 * catalogue manufacturer as well, and a change to either side fails by name.
 */
interface RecordedDivergence {
  /** The manufacturer `parts/*.json` buys for this package, exactly as the part file names it. */
  readonly catalogue: string
  /** The series the catalogue part belongs to: its mpn must START with this. A manufacturer alone
   * would let a second series from the same maker be absorbed by an entry written for the first -
   * the same widening the two-sided naming above exists to prevent, one level down. */
  readonly series: string
  /** The part `LEAD_SPANS` records the geometry of (a substring of its `geometry.mpn`). */
  readonly recorded: string
  readonly why: string
}

/**
 * ONE ENTRY PER CATALOGUE SERIES. Until Task 7 of the plan "Parts lists for every board" the
 * 0207 package had one divergent series (Yageo MFR-25); that plan's h7 Seed stack research
 * added the model's own order codes for three values the MFR-25 does not cover or is not:
 * a 0 ohm jumper (Yageo ZOR-25) and the 10M and 22M high-ohmic parts (Vishay VR25). Each is
 * recorded with its own datasheet's body figures, and none records a lead length: no lead
 * length is invented here, as for the MFR-25. Task 7b (the owner's ruling G381) added two more:
 * a 0.6 W Vishay MBB0207 - the span table's own series, but taped - and a 1 W Vishay Dale CPF1.
 * Task 7c (the owner's ruling G382) replaced the CPF1 with a 5 % 1 W Vishay PR01, and the CPF1
 * record went with its part file.
 */
const DIVERGENT: ReadonlyMap<string, readonly RecordedDivergence[]> = new Map([
  [
    "0207",
    [
      {
        catalogue: "Yageo",
        series: "MFR-25",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The span table records Vishay MBB/SMA 0207's dimensions as a conservative stand-in. " +
          "The FLOOR is unaffected - the MFR-25's worst-case body gives the same five holes - but " +
          "the 16-hole CEILING is TOOL_MAX_SPAN_HOLES clamping a 28mm Vishay lead, and the Yageo " +
          "part's lead length is recorded nowhere. See MBB0207's comment in lib/kicad/lead-span.ts.",
      },
      {
        catalogue: "Yageo",
        series: "ZOR-25",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 0 ohm jumper the power board's links order (parts/resistor-0r-jumper-zor-25-0207.json). " +
          "Yageo ZOR datasheet (April 1, 2024 V.2) Dimensions table: ZOR-25 L = 6.3 +- 0.5mm, dia = " +
          "2.3 +- 0.3mm. The FLOOR does not move: worst-case body 6.8 + 2 x 0.8 = 8.4mm, 4 steps, 5 " +
          "holes, as for the MFR-25. Its worst-case diameter, 2.6mm, is 0.1mm over MBB/SMA's 2.5mm. " +
          "The part is taped (52 in the order code, a 52.4mm tape per the catalogue entry) and its " +
          "lead length is recorded nowhere, so the 28mm-lead ceiling is unverified for it.",
      },
      {
        catalogue: "Vishay / BC Components",
        series: "VR25",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 10M and 22M high-ohmic resistors (parts/resistor-10m-metal-glaze-0207-vr25.json, " +
          "parts/resistor-22m-metal-film-vr25-0207.json): same maker, different series from the one " +
          "the span table records. Vishay VR25/VR37/VR68 datasheet (doc 28907, Rev. 03-Jun-2025) " +
          "DIMENSIONS table: VR25 L1 max 6.5mm, D max 2.5mm, DIN size 0207 - the MBB/SMA body's own " +
          "figures, so the FLOOR does not move (6.5 + 2 x 0.8 = 8.1mm, 5 holes). The entries record " +
          "no lead length and the order code's A1 packaging is ammo tape, which MBB0207's own " +
          "leadLengthBasis says its 28mm untaped lead does not cover, so the ceiling is unverified.",
      },
      {
        catalogue: "Vishay Beyschlag",
        series: "MBB0207",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 0.6 W 100 ohm R35/R43 on audio-out (parts/resistor-100r-metal-film-600mw-0207-mbb.json, " +
          "G381). The span table's OWN series and body (doc 28766 p. 13: Dmax 2.5mm, Lmax 6.5mm), so " +
          "the FLOOR is the recorded one; it diverges in packaging only: the order code's RP is " +
          "taped on a reel (53mm tape, doc 28766 p. 6), which MBB0207's own leadLengthBasis says its " +
          "28mm untaped lead does not cover, so the ceiling is unverified for it.",
      },
      {
        catalogue: "Vishay / BC Components",
        series: "PR01",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 1 W 10 ohm R127 on io (parts/resistor-10r-metal-film-1w-0207-pr01.json, G381 and G382). " +
          "Vishay BCcomponents PR01/PR02/PR03 datasheet (doc 28729, rev. 08-Jul-2025) DIMENSIONS, " +
          "straight lead type: PR01 D max 2.5mm, L1 max 6.5mm, L2 max 8.0mm, DIN size 0207. The FLOOR " +
          "does not move even at L2: 8.0 + 2 x 0.8 = 9.6mm, 4 steps, 5 holes; D max 2.5mm is MBB/SMA's " +
          "own. The order code's R5 is a 52mm taped reel pack and the entry records no lead length, so " +
          "the 28mm-lead ceiling is unverified.",
      },
      {
        catalogue: "Yageo",
        series: "CFR-25",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The carbon-film 5 percent second sources (parts/resistor-*-carbon-film-cfr-25jb-0207.json " +
          "and ...-cfr-25jr-0207.json). Yageo CFR series datasheet (V.3, 3 Apr 2024) DIMENSIONS table, " +
          "row CFR-25: L 6.3 +- 0.5mm, D 2.4 +- 0.2mm. The FLOOR does not move: worst-case body 6.8 + " +
          "2 x 0.8 = 8.4mm, 5 holes, as for the MFR-25; worst-case D 2.6mm is 0.1mm over MBB/SMA's " +
          "2.5mm. The entries record no lead length (the 52 in the order code is a taped pack), so the " +
          "28mm-lead ceiling is unverified for them.",
      },
      {
        catalogue: "Yageo",
        series: "MF0207",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 0.6 W 100 ohm second sources (parts/resistor-100r-metal-film-600mw-0207-mf0-fre52.json " +
          "and ...-mf0-fte52.json). Yageo MF0 datasheet (V.4, 13-Jan-2026) Dimensions: MF0207 L 6.3 +- " +
          "0.5mm, D 2.4 +- 0.2mm. The FLOOR does not move: 6.8 + 2 x 0.8 = 8.4mm, 5 holes; worst-case " +
          "D 2.6mm is 0.1mm over MBB/SMA's 2.5mm. The entries record no lead length and the 52 order " +
          "code is taped, so the 28mm-lead ceiling is unverified.",
      },
      {
        catalogue: "Yageo",
        series: "FMP100",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 1 W 10 ohm second sources (parts/resistor-10r-metal-film-1w-0207-fmp100-jr52.json and " +
          "...-fmp100-jt52.json). Yageo FMP series datasheet (V.9, 13 Jan 2026) DIMENSIONS table, row " +
          "FMP100: L 6.3 +- 0.5mm, D 2.4 +- 0.2mm. The FLOOR does not move: 6.8 + 2 x 0.8 = 8.4mm, 5 " +
          "holes; worst-case D 2.6mm is 0.1mm over MBB/SMA's 2.5mm. The entries record no lead length " +
          "and the 52 order code is taped, so the 28mm-lead ceiling is unverified.",
      },
      {
        catalogue: "TE Connectivity",
        series: "LR1F",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 0.6 W 100 ohm TE LR1F100R (parts/resistor-100r-metal-film-600mw-0207-te-lr1f.json). " +
          "TE LR series datasheet, Dimensions: LR1 L 6.2 +- 0.5mm, D 2.3 +- 0.2mm. The FLOOR does not " +
          "move: worst-case body 6.7 + 2 x 0.8 = 8.3mm, 4 steps, 5 holes; worst-case D 2.5mm is " +
          "MBB/SMA's own. The entry records no lead length, so the 28mm-lead ceiling is unverified.",
      },
      {
        catalogue: "KOA Speer",
        series: "MF1/4",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The 1.5M 1 percent KOA MF1/4DCT52R1504F (parts/resistor-1m5-metal-film-koa-mf-0207.json). " +
          "KOA MF/MFS/RK datasheet, dimensions table: MF1/4 L 6.3 +- 0.5mm, D 2.3 +- 0.3mm. The FLOOR " +
          "does not move: 6.8 + 2 x 0.8 = 8.4mm, 5 holes; worst-case D 2.6mm is 0.1mm over MBB/SMA's " +
          "2.5mm. The entry records no lead length and is taped (52), so the 28mm-lead ceiling is " +
          "unverified.",
      },
      {
        catalogue: "Stackpole Electronics",
        series: "CF14",
        recorded: "Vishay MBB/SMA 0207",
        why:
          "The carbon-film 5 percent CF14JT parts (parts/resistor-*-carbon-film-cf14-0207.json). " +
          "UNVERIFIED AGAINST A DATASHEET: Stackpole's datasheet (seielect.com SEI-CF_CFM.pdf) was " +
          "not readable, so the only figures are Digi-Key's stated 2.30mm D x 6.00mm L, which are " +
          "nominals with no tolerance. At that nominal the body is inside MBB/SMA's 6.5mm and 2.5mm, so " +
          "the FLOOR is expected not to move, but the worst-case length is unsourced and this entry " +
          "does not claim it. No lead length is recorded either, so the ceiling is unverified. " +
          "Closing it means reading the tolerance off the Stackpole datasheet.",
      },
    ],
  ],
])

/** The recorded divergence a catalogue part falls under, if any. */
function divergenceFor(part: CataloguePart, recordedMpn: string): RecordedDivergence | undefined {
  return (DIVERGENT.get(part.package) ?? []).find((entry) =>
    recordedMpn.includes(entry.recorded) && part.manufacturer === entry.catalogue && part.mpn.startsWith(entry.series))
}

test("every catalogue package this check knows about resolves to a recorded span family", () => {
  // THE GUARD AGAINST CHECKING NOTHING. Both tests below loop over the
  // intersection of the catalogue and PACKAGE_FOOTPRINTS, so an emptied map or a
  // renamed footprint would make them pass over no parts at all.
  expect(PACKAGE_FOOTPRINTS.size).toBeGreaterThan(0)
  for (const footprint of PACKAGE_FOOTPRINTS.values()) {
    expect(LEAD_SPANS.has(footprint), `${footprint} is not in LEAD_SPANS`).toBe(true)
  }
  const matched = catalogueParts().filter((part) => PACKAGE_FOOTPRINTS.has(part.package))
  expect(matched.length, "the 0207 resistors alone are nine files").toBeGreaterThanOrEqual(9)
})

test("a part whose span geometry names a different manufacturer is a RECORDED divergence", () => {
  // The property: for every catalogue part fitted to a recorded family, either
  // the family's geometry.mpn names that part, or the package is in DIVERGENT
  // with the manufacturer the table actually records. Anything else fails, which
  // is what keeps a tenth divergent part from being absorbed in silence.
  const unaccounted: string[] = []
  for (const part of catalogueParts()) {
    const footprint = PACKAGE_FOOTPRINTS.get(part.package)
    if (footprint === undefined) continue
    const entry = LEAD_SPANS.get(footprint)
    if (entry === undefined) throw new Error(`${footprint} left LEAD_SPANS`)
    // A RIGID FAMILY RECORDS A PACKAGE RATHER THAN AN ORDERABLE PART (`part`,
    // not `mpn`), so there is no manufacturer claim to compare and no divergence
    // to have. Mapping such a package here would be asking a question the data
    // does not answer; it refuses rather than reading `part` as an mpn.
    if (entry.geometry.kind !== "formable") {
      throw new Error(
        `${footprint} is a ${entry.geometry.kind} family, which records a package rather than ` +
          "an orderable part, so PACKAGE_FOOTPRINTS must not map a catalogue package to it: " +
          "there is no manufacturer claim to check. Remove the mapping in " +
          "tests/kicad/lead-span-parts.test.ts, or record the family as formable with the " +
          "part's own datasheet.",
      )
    }
    const recorded = entry.geometry.mpn
    if (recorded.includes(part.mpn) || recorded.includes(part.manufacturer)) continue
    if (divergenceFor(part, recorded) !== undefined) continue
    unaccounted.push(
      `${part.file}: ${part.manufacturer} ${part.mpn} against geometry.mpn "${recorded}"`,
    )
  }
  expect(
    unaccounted,
    "each of these is a part whose recorded geometry is some other part's, with no entry in " +
      "DIVERGENT saying so",
  ).toEqual([])
  // AND EVERY RECORDED DIVERGENCE STILL APPLIES TO A PART THAT EXISTS. An entry
  // for a series nothing buys is a tolerance nobody can check, and it rots
  // silently - the same reason ./lead-span.test.ts checks the orphan direction.
  const parts = catalogueParts()
  for (const [pkg, entries] of DIVERGENT) {
    for (const entry of entries) {
      const label = `${pkg} ${entry.catalogue} ${entry.series}`
      const buys = parts.some((part) =>
        part.package === pkg && part.manufacturer === entry.catalogue && part.mpn.startsWith(entry.series))
      expect(buys, `${label} is in DIVERGENT and nothing in parts/ buys it`).toBe(true)
      expect(entry.why.length, `${label}'s divergence has no reason`).toBeGreaterThan(80)
    }
  }
})

test("the 0207 divergence is the one on record, and it is the one the span table has", () => {
  // ASSERTED BY VALUE, so DIVERGENT cannot quietly become a list that absorbs
  // anything: the recorded geometry really does name Vishay and really does not
  // name Yageo, and the catalogue really does buy Yageo. If the span table is
  // corrected to the MFR-25, this test fails and this whole file's reason for
  // existing goes with it - which is the right way for a recorded gap to end.
  const footprint = PACKAGE_FOOTPRINTS.get("0207")
  if (footprint === undefined) throw new Error("the 0207 mapping left PACKAGE_FOOTPRINTS")
  const entry = LEAD_SPANS.get(footprint)
  if (entry === undefined) throw new Error(`${footprint} left LEAD_SPANS`)
  if (entry.geometry.kind !== "formable") throw new Error("the 0207 family must be formable")
  expect(entry.geometry.mpn).toContain("Vishay MBB/SMA")
  expect(entry.geometry.mpn).not.toContain("Yageo")
  expect(entry.geometry.mpn).not.toContain("VR25")
  const resistors = catalogueParts().filter((part) => part.package === "0207")
  expect(resistors.filter((part) => part.mpn.startsWith("MFR-25")).length, "the MFR-25 files alone are nine")
    .toBeGreaterThanOrEqual(9)
  // Every 0207 part is one of the recorded series by name - not merely some
  // manufacturer the table has heard of - so a sixth series fails here too.
  for (const part of resistors) {
    expect(divergenceFor(part, entry.geometry.mpn), `${part.file}: ${part.manufacturer} ${part.mpn}`)
      .toBeDefined()
  }
  // AND THE UNVERIFIED DIMENSION IS NAMED: the ceiling rests on a lead length
  // that is the Vishay MBB/SMA part's, and no 0207 part file records its own.
  // This asserts the absence, so the day somebody records one the entries
  // above move with the table rather than being left behind.
  for (const part of resistors) {
    const text = fs.readFileSync(path.join(REPO_ROOT, part.file), "utf8")
    expect(text.toLowerCase(), part.file).not.toContain("leadlength")
  }
  expect(entry.geometry.leadLengthMm, "the recorded ceiling's basis is Vishay's 28mm lead")
    .toBe(28.0)
})
