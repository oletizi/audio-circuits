import fs from "node:fs"

interface Rec { ids: string[]; value: number; url: string; note: string }

const DK = "Digi-Key Product Information API, 2026-12-27"
const ECA_PDF = "https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf"
const TI_P = "https://www.ti.com/lit/ml/mpdi001/mpdi001.pdf"
const TI_N = "https://www.ti.com/lit/ml/mpdi002/mpdi002.pdf"
const MCP = "https://ww1.microchip.com/downloads/en/DeviceDoc/MCP6001-1R-1U-2-4-1-MHz-Low-Power-Op-Amp-DS20001733L.pdf"
const TN = "https://ww1.microchip.com/downloads/en/DeviceDoc/TN0702%20C080813.pdf"
const LP = "https://ww1.microchip.com/downloads/en/DeviceDoc/LP0701-P-Channel-Enhancement-Mode-Lateral-MOSFET-Data-Sheet-20005447A.pdf"
const H11 = "https://www.onsemi.com/pub/Collateral/H11L3M-D.PDF"
const KESH = "https://www.mouser.com/en/ProductDetail/KEMET"
void KESH

const recs: Rec[] = [
  {
    ids: ["electrolytic-100uf-50v-radial-8x11.5mm-3.5mm-esl-esr"], value: 13.5,
    url: "",
    note: "CORRECTED from the nominal 11.5 to the datasheet maximum. KEMET ESL datasheet A4074_ESL (fetched 2026-12-27), Dimensions table, size code GM: L 11.5 nominal, tolerance +-2.0 mm, so 13.5 mm at most. " + DK + ": 'Height - Seated (Max): 0.531 in (13.50mm)'.",
  },
  {
    ids: ["electrolytic-10uf-35v-radial-5x11mm"], value: 12,
    url: "https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/2452/ECA-xxM%20Series%2CTypeA.pdf",
    note: "Panasonic ECA-xxM Series Type A datasheet (Digi-Key copy, fetched 2026-12-27), Dimensions: note 'L < 16 : L+-1.0'; ECA-1VM100 is 5.0 x 11.0 mm (characteristics list), so 11.0 + 1.0 = 12.0 mm at most. " + DK + ": 'Height - Seated (Max): 0.472\" (12.00mm)'.",
  },
  {
    ids: ["electrolytic-22uf-35v-radial-5x11mm"], value: 12,
    url: "https://www.digikey.com/en/products/detail/nichicon/UPJ1V220MDD/2599317",
    note: DK + ", Digi-Key 493-17058-ND: 'Height - Seated (Max): 0.472\" (12.00mm)' (Size / Dimension 5.00mm dia). Nichicon's UPJ datasheet (CAT.8100M) does not print the 5 x 11 size, so this rests on the supplier's stated maximum; it is the 5 x 11 case at L + 1.0.",
  },
  {
    ids: ["electrolytic-10uf-50v-bipolar-radial-8x11.5mm-3.5mm-ues"], value: 13,
    url: "https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-ues.pdf",
    note: "Nichicon UES datasheet (fetched 2026-12-27), Radial Lead Type drawing: 'L +-1.5'; UES1H100MPM case size 8 x 11.5 (dimensions table), so 11.5 + 1.5 = 13.0 mm at most. " + DK + ": 'Height - Seated (Max): 0.512\" (13.00mm)'.",
  },
  {
    ids: ["electrolytic-22uf-16v-radial-5x11mm-2mm-eca", "electrolytic-22uf-25v-radial-5x11mm-2mm-eca", "electrolytic-22uf-35v-radial-5x11mm-2mm-eca"], value: 12,
    url: "https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/2452/ECA-xxM%20Series%2CTypeA.pdf",
    note: "CORRECTED from the nominal 11 to the datasheet maximum. Panasonic ECA-xxM Series Type A datasheet (Digi-Key copy, fetched 2026-12-27), Dimensions: note 'L < 16 : L+-1.0'; case size 5.0 x 11.0 mm, so 12.0 mm at most. " + DK + ": 'Height - Seated (Max): 0.472\" (12.00mm)'.",
  },
  {
    ids: [
      "electrolytic-10uf-35v-radial-5x11mm-2mm-esh", "electrolytic-10uf-50v-radial-5x11mm-2mm-esh",
      "electrolytic-22uf-25v-radial-5x11mm-2mm-esh", "electrolytic-22uf-35v-radial-5x11mm-2mm-esh",
      "electrolytic-22uf-50v-radial-5x11mm-2mm-esh",
    ], value: 12.5,
    url: "",
    note: "CORRECTED from the nominal 11 to the datasheet maximum. KEMET ESH datasheet A4005_ESH, Dimensions table size code C3: L 11.0 nominal, tolerance +-1.5 mm, so 12.5 mm at most. " + DK + ": 'Height - Seated (Max): 0.492\" (12.50mm)' (checked for ESH106M035AC3AA).",
  },
  {
    ids: ["electrolytic-100uf-35v-radial-8x11.5mm-3.5mm-upj"], value: 13,
    url: "https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-upj.pdf",
    note: "CORRECTED from the nominal 11.5 to the datasheet maximum. Nichicon UPJ datasheet CAT.8100M (fetched 2026-12-27), Radial Lead Type drawing: 'L +-1.5'; UPJ1V101MPD is 8 x 11.5 (dimensions table), so 13.0 mm at most. (Digi-Key states 'Height - Seated (Max): 0.453\" (11.50mm)', which is the nominal length and contradicts the datasheet tolerance; the datasheet figure is used.)",
  },
  {
    ids: ["ceramic-220pf-100v-c0g-radial-2.5mm-k221"], value: 5.6,
    url: "https://www.vishay.com/docs/45171/kseries.pdf",
    note: "Vishay K Series datasheet (document 45171, fetched 2026-12-27), dimensions table SIZE CODE 15: H max 4.0 mm plus maximum seating height SH for L2 of 1.6 mm = 5.6 mm (K221J15C0GH5TL2: size 15, lead style L2). " + DK + ": 'Height - Seated (Max): 0.220\" (5.60mm)'.",
  },
  {
    ids: ["ceramic-100pf-100v-c0g-radial-2.54mm-c315"], value: 4.66,
    url: "https://www.digikey.com/en/products/detail/kemet/C315C101G1G5TA/6562317",
    note: DK + ": 'Height - Seated (Max): 0.183\" (4.66mm)' for C315C101G1G5TA (Size 3.81mm x 2.54mm). KEMET C1049 datasheet, size 315: H maximum 0.120 (3.14) body; the supplier's seated maximum includes lead stand-off and is the value used (same basis as the other C315 entries).",
  },
  {
    ids: ["opamp-tlc2272acp-dip8", "opamp-tlc2272aip-dip8"], value: 5.08, url: TI_P,
    note: "TI mechanical drawing P (R-PDIP-T8), 4040082/E 04/2010 (fetched 2026-12-27; the P package named for the part in its datasheet): '0.200 (5,08) MAX' from the seating plane to the top of the body.",
  },
  {
    ids: ["ic-sn74hc125n-dip14", "ic-cd74hc125e-dip14"], value: 5.08, url: TI_N,
    note: "TI mechanical drawing N (R-PDIP-T**), 4040049/E 12/2002 (fetched 2026-12-27; both parts are 'PDIP (N) | 14' in their datasheets' orderable tables): '0.200 (5,08) MAX' from the seating plane to the top of the body.",
  },
  {
    ids: ["opamp-mcp6002-i-p-dip8", "opamp-mcp6002-e-p-dip8"], value: 5.33, url: MCP,
    note: "Microchip MCP6001/1R/1U/2/4 datasheet DS20001733L (fetched 2026-12-27), p. 30, 8-Lead PDIP (P) drawing C04-018-P: 'Top to Seating Plane A  MAX .210' inch = 5.33 mm.",
  },
  {
    ids: ["mosfet-tn0702n3-g-n-channel-to92"], value: 5.33, url: TN,
    note: "Microchip/Supertex TN0702 datasheet (fetched 2026-12-27), '3-Lead TO-92 Package Outline (N3)' table, symbol A (body height above the seating plane): MAX .210 inch = 5.33 mm.",
  },
  {
    ids: ["mosfet-lp0701n3-g-p-channel-to92"], value: 5.33, url: LP,
    note: "Microchip LP0701 datasheet DS20005447A (fetched 2026-12-27), p. 9, '3-Lead TO-92 Package Outline (L/LL/N3)' table, symbol A (body height above the seating plane): MAX .210 inch = 5.33 mm.",
  },
  {
    ids: ["ic-h11l1m-optocoupler-dip6", "ic-h11l1vm-optocoupler-dip6"], value: 5.08, url: H11,
    note: "onsemi H11L1M/H11L2M/H11L3M datasheet (fetched 2026-12-27), p. 6, PDIP6 CASE 646BX (the 'DIP 6-Pin' orderable package of H11L1M and H11L1VM): '5.08 (MAX)' from the seating plane to the top of the body.",
  },
  {
    ids: ["pin-header-3position-2.54mm"], value: 8.38,
    url: "https://suddendocs.samtec.com/catalog_english/tsw_th.pdf",
    note: "Samtec TSW series (F-226, fetched 2026-12-27), lead style -07: A (overall pin) 10.92 [.430] less B (tail) 2.54 [.100] = 8.38 mm above the board (insulator 2.54 + post 5.84); " + DK + ": 'Insulation Height: 2.54mm' + 'Contact Length - Mating: 5.84mm'. The sheet prints no tolerance on these, so 8.38 is the printed dimension, not a maximum with a tolerance added.",
  },
  {
    ids: ["pin-header-3position-2.54mm-amphenol-g800l"], value: 10.62,
    url: "https://www.digikey.com/en/products/detail/amphenol-icc-commercial-products/G800LR305018EU/",
    note: DK + ": 'Insulation Height: 0.100\" (2.54mm)' plus 'Contact Length - Mating: 0.318\" (8.08mm)' = 10.62 mm above the board. Amphenol's datasheet (cdn.amphenol-cs.com ... bwb_agilbrick_2_54mm_btb_header_g800.pdf) answered HTTP 403, so this rests on the supplier's stated parameters and no tolerance is known.",
  },
  {
    ids: ["pin-header-3position-2.54mm-sullins-prpc", "pin-header-1x07-2.54mm-sullins-prpc", "pin-header-2x02-2.54mm-sullins-prpc"], value: 8.74,
    url: "https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/386/xRxCzzzSxxN-RC_ST_11635-B.pdf",
    note: "CORRECTED from the nominal 8.34 to the datasheet maximum. Sullins drawing 11635 rev B (fetched 2026-12-27): head dim 0.230 [5.84] (termination AA) on top of the insulator .098 [2.50]; 'UNLESS OTHERWISE SPECIFIED ... .XXX= +-.008 [.20]', so 2.50 + 0.20 + 5.84 + 0.20 = 8.74 mm at most. " + DK + ": 'Insulation Height: 2.5 mm' + 'Contact Length - Mating: 5.84 mm'.",
  },
  {
    ids: ["socket-dip6-open-frame-tin-7.62mm", "socket-dip8-open-frame-tin-7.62mm", "socket-dip14-open-frame-tin-7.62mm"], value: 5.3,
    url: "https://www.te.com/commerce/DocumentDelivery/DDEController?Action=srchrtrv&DocNm=2199298&DocType=Customer%20Drawing&DocLang=English&DocFormat=pdf&PartCntxt=1-2199298-2",
    note: "TE customer drawing 2199298 rev A1 'DIP SOCKET, .300 CENTER LINE LADDER STYLE' (fetched 2026-12-27; one drawing for every position count), side view: body 5.10 high; the drawing's general tolerance block gives 2 PLC +-0.2 [.008], so 5.10 + 0.2 = 5.30 mm at most. te.com product page for 1-2199298-2: 'Profile Height from PCB : 5.1 mm'. The tolerance on the 5.10 is the general one, not a dimension-specific one.",
  },
  {
    ids: ["trimmer-10k-linear-rm065", "trimmer-20k-linear-rm065"], value: 4,
    url: "https://www.pk-components.de/fileadmin/Datenblaetter/PIHER/11-PT6v03.pdf",
    note: "Piher PT6 datasheet (fetched 2026-12-27), p. 3, 'V = horizontal mounting - vertical adjustment' side view: body 4 mm from the board face (the 5 beside it is the 2 x 2.5 terminal span; body diameter 6.3 is across the board). The drawing prints no tolerance on the 4, so this is the printed dimension, not a maximum with a tolerance added (the bench heights record circuits/h7-seed-bench/layout/heights.ts takes the same 4.0).",
  },
]

let changed = 0
for (const rec of recs) {
  for (const id of rec.ids) {
    const file = `parts/${id}.json`
    let t = fs.readFileSync(file, "utf8")
    const orig = JSON.parse(t)
    const num = String(rec.value)
    if (orig.parameters && "body-height-mm" in orig.parameters) {
      t = t.replace(/"body-height-mm": [0-9.]+/, `"body-height-mm": ${num}`)
    } else if (orig.parameters) {
      t = t.replace(/"parameters": \{\n/, `"parameters": {\n    "body-height-mm": ${num},\n`)
    } else {
      t = t.replace(/\n  "evidence": \[/, `\n  "parameters": {\n    "body-height-mm": ${num}\n  },\n  "evidence": [`)
    }
    const existing = orig.evidence.find((e: { spec: string }) => e.spec === "param:body-height-mm")
    const url = rec.url !== "" ? rec.url : existing?.url
    if (!url) throw new Error(`${id}: no url`)
    const ev = { spec: "param:body-height-mm", url, note: rec.note }
    const evText = JSON.stringify(ev, null, 2).split("\n").map((l) => "    " + l).join("\n")
    if (orig.evidence.some((e: { spec: string }) => e.spec === "param:body-height-mm")) {
      const re = /\{\n\s*"spec": "param:body-height-mm",[\s\S]*?\n    \}/
      if (!re.test(t)) throw new Error(`${id}: evidence entry not matched`)
      t = t.replace(re, () => evText.trimStart())
    } else {
      const marker = "\n  ],\n  \"why\""
      if (!t.includes(marker)) throw new Error(`${id}: no evidence end marker`)
      t = t.replace(marker, () => `,\n${evText}${marker}`)
    }
    const check = JSON.parse(t)
    if (check.parameters["body-height-mm"] !== rec.value) throw new Error(`${id}: value not set`)
    if (check.evidence.filter((e: { spec: string }) => e.spec === "param:body-height-mm").length !== 1) throw new Error(`${id}: evidence count`)
    fs.writeFileSync(file, t)
    changed++
    console.log("updated", id, rec.value)
  }
}
console.log("changed", changed)
