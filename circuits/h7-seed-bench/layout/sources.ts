/**
 * The documents the bench board's layout data cites, and the citation form every height and volume uses.
 *
 * A figure cites `[doc:<id> <page>]` through `cite()`, which refuses an id this registry does not hold, so a source
 * string cannot name a document nobody read.
 *
 * WHERE EACH ENTRY COMES FROM. Every entry but one is TRANSCRIBED from the box version's registry
 * (`circuits/h7-seed-prototype/layout/sources.ts` at the fork point 62f46517), which records each as read on
 * 2026-12-02 (`copy`: "fetched" downloaded from `url`, "pedals-copy" the vendor's drawing as the pedals envelope study
 * saved it). Only the documents the bench's heights and volumes cite are carried. The bench does not import that file
 * (the plan's Global Constraints), so this is a copy with its provenance, not a shared registry.
 *
 * The exception is `samtec-tsw`, RE-FETCHED by Task 7 on 2026-12-08 for the junctions' fitted header height: the PDF
 * at `url` (2 pages, Adobe InDesign, created 2025-10-20, modified 2025-11-07; sha256
 * 3a5770b11668f4e5a11ba9ceeb4817a23f467b8507e3592f55fb6bd8f96e71bc), read with pdftotext: lead style -07, A (overall)
 * (10.92) .430, B (tail) (2.54) .100, C (post) (5.84) .230.
 */

export interface FetchedDocument {
  readonly title: string
  readonly number: string
  readonly revision: string
  readonly url: string
  readonly copy: "fetched" | "pedals-copy"
}

const PEDALS = "https://github.com/oletizi/pedals/blob/5b926d0aaf002d3ea111786f6ab9cdb72b8a913e/h7-platform/interface-analysis/sources"

export const FETCHED_DOCUMENTS: Readonly<Record<string, FetchedDocument>> = {
  "usb-c-r2": { title: "Universal Serial Bus Type-C Cable and Connector Specification", number: "USB Type-C Spec R2.0", revision: "Release 2.0, August 2019", url: "https://www.usb.org/sites/default/files/USB%20Type-C%20Spec%20R2.0%20-%20August%202019.pdf", copy: "fetched" },
  "samtec-ffsd": { title: "FFSD .050 x .050 double row female IDC assembly (marketing print)", number: "FFSD-XX-X-XX.XX-01-X-X-XXX-MKT", revision: "AW", url: "https://suddendocs.samtec.com/prints/ffsd-xx-x-xx.xx-01-x-x-xxx-mkt.pdf", copy: "fetched" },
  "millmax-p53": { title: "Mill-Max catalogue page 53 (800/801/803 series, FIG. 4 801-XX-0__-10-012000)", number: "p. 53", revision: "as saved by the pedals study", url: `${PEDALS}/MillMax-800-803-p53.pdf`, copy: "pedals-copy" },
  "omron-g6k": { title: "Omron G6K surface-mounting / THT relay", number: "Cat. No. K106-E1-11", revision: "K106-E1-11", url: "https://omronfs.omron.com/en_US/ecb/products/pdf/en-g6k.pdf", copy: "fetched" },
  "gct-usb4085": { title: "GCT USB4085 USB 2.0 Type C receptacle, dip type, PCB top mount (drawing)", number: "USB4085 B PCN", revision: "B, 28/02/23", url: "https://gct.co/files/drawings/usb4085.pdf", copy: "fetched" },
  "samtec-tsw": { title: "Samtec TSW/HTSW series catalog page (re-fetched 2026-12-08, sha256 3a5770b1...f96e71bc)", number: "F-226", revision: "PDF created 2025-10-20, modified 2025-11-07", url: "https://suddendocs.samtec.com/catalog_english/tsw_th.pdf", copy: "fetched" },
  "samtec-snt": { title: "Samtec SNT/MNT/2SN/SNM shunts catalog page", number: "F-226", revision: "PDF dated 2025-10-20", url: "https://suddendocs.samtec.com/catalog_english/snt.pdf", copy: "fetched" },
  "recom-r78e": { title: "RECOM R-78E-0.5", number: "R-78E-0.5", revision: "REV. 9/2025", url: "https://recom-power.com/pdf/Innoline/R-78E-0.5.pdf", copy: "fetched" },
  "vishay-1n4148": { title: "Vishay 1N4148 small signal fast switching diode", number: "Document 81857", revision: "Rev. 1.6, 07-Nov-2024", url: "https://www.vishay.com/docs/81857/1n4148.pdf", copy: "fetched" },
  "onsemi-1n5221b": { title: "onsemi 1N5221B series zener", number: "1N5221B/D", revision: "Rev. 5, November 2023", url: "https://www.onsemi.com/pub/Collateral/1N5221B-D.PDF", copy: "fetched" },
  "vishay-bat42": { title: "Vishay BAT42, BAT43", number: "Document 85660", revision: "Rev. 2.2, 12-May-2025", url: "https://www.vishay.com/docs/85660/bat42.pdf", copy: "fetched" },
  "onsemi-1n5817": { title: "onsemi 1N5817-1N5819 Schottky", number: "1N5817/D", revision: "Rev. 11, August 2021", url: "https://www.onsemi.com/pub/Collateral/1N5817-D.PDF", copy: "fetched" },
  "kingbright-wp7113id": { title: "Kingbright WP7113ID T-1 3/4 (5mm) lamp", number: "DSAF0012 / 1101005042", revision: "V.14A, 01/08/2026", url: "https://www.KingbrightUSA.com/images/catalog/SPEC/WP7113ID.pdf", copy: "fetched" },
  "ti-pdip-p": { title: "TI P (R-PDIP-T8) plastic dual-in-line package", number: "4040082 (MPDI001B)", revision: "E, 04/2010", url: "https://www.ti.com/lit/ml/mpdi001b/mpdi001b.pdf", copy: "fetched" },
  "ti-pdip-n": { title: "TI N (R-PDIP-T**) plastic dual-in-line package", number: "4040049 (MPDI002C)", revision: "E, 12/2002", url: "https://www.ti.com/lit/ml/mpdi002c/mpdi002c.pdf", copy: "fetched" },
  "microchip-mcp6002": { title: "Microchip MCP6001/1R/1U/2/4", number: "DS20001733L", revision: "L (package drawing C04-018-P Rev E)", url: "https://ww1.microchip.com/downloads/en/DeviceDoc/MCP6001-1R-1U-2-4-1-MHz-Low-Power-Op-Amp-DS20001733L.pdf", copy: "fetched" },
  "onsemi-h11l3m": { title: "onsemi H11L1M, H11L2M, H11L3M", number: "H11L3M/D", revision: "Rev. 4, September 2024 (case 646BX, 98AON13449G)", url: "https://www.onsemi.com/pub/Collateral/H11L3M-D.PDF", copy: "fetched" },
  "ti-lm2940": { title: "TI LM2940x 1-A low dropout regulator", number: "SNVS769J", revision: "J, revised December 2014 (NDE0003B mechanical data)", url: "https://www.ti.com/lit/ds/symlink/lm2940-n.pdf", copy: "fetched" },
  "supertex-tn0702": { title: "Supertex TN0702 N-channel MOSFET", number: "DSFP-TN0702", revision: "C080813", url: "https://ww1.microchip.com/downloads/en/DeviceDoc/TN0702%20C080813.pdf", copy: "fetched" },
  "microchip-lp0701": { title: "Microchip LP0701 P-channel MOSFET", number: "DS20005447A", revision: "A, October 2018", url: "https://ww1.microchip.com/downloads/en/DeviceDoc/LP0701-P-Channel-Enhancement-Mode-Lateral-MOSFET-Data-Sheet-20005447A.pdf", copy: "fetched" },
  "piher-pt6": { title: "Piher PT6 6 mm carbon trimmer potentiometer", number: "PT6", revision: "as served by pk-components.de (no revision printed)", url: "https://www.pk-components.de/fileadmin/Datenblaetter/PIHER/11-PT6v03.pdf", copy: "fetched" },
  "nichicon-upj": { title: "Nichicon UPJ series", number: "CAT.8100M", revision: "CAT.8100M", url: "https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-upj.pdf", copy: "fetched" },
  "nichicon-upj-8100j": { title: "Nichicon UPJ series, CAT.8100J (Nichicon's document as hosted by a distributor, read 2026-12-04, sha256 7c6e48cc...2ab80b; the current CAT.8100M no longer lists the 5 mm sizes)", number: "CAT.8100J", revision: "CAT.8100J", url: "https://static.chipdip.ru/lib/567/DOC011567095.pdf", copy: "fetched" },
  "panasonic-m-a": { title: "Panasonic aluminum electrolytic capacitors, radial lead type, M-A series (read 2026-12-04, sha256 d8728a94...158cb)", number: "ABA0000C1218", revision: "01-Sep-25", url: "https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf", copy: "fetched" },
  "nichicon-ues": { title: "Nichicon UES series", number: "CAT.8100N", revision: "CAT.8100N", url: "https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-ues.pdf", copy: "fetched" },
  "vishay-s-series": { title: "Vishay BCcomponents S series ceramic disc", number: "Document 28515", revision: "08-Sep-2025", url: "https://www.vishay.com/docs/28515/sseries.pdf", copy: "fetched" },
  // Transcribed from the fork's registry: the documents its OPEN reasons read "so far" (C_Disc, R_Axial), now cited.
  "vishay-k-series": { title: "Vishay K series radial MLCC", number: "Document 45171", revision: "05-Sep-2025", url: "https://www.vishay.com/docs/45171/kseries.pdf", copy: "fetched" },
  "yageo-mfr": { title: "YAGEO MFR metal film resistors, product specification (chipdip copy)", number: "MFR", revision: "V.3, September 27, 2023", url: "https://static.chipdip.ru/lib/500/DOC040500052.pdf", copy: "fetched" },
  "vishay-vr25": { title: "Vishay VR25, VR37, VR68 high-ohmic/high-voltage resistors", number: "Document 28907", revision: "03-Jun-2025", url: "https://www.vishay.com/docs/28907/vr25vr37vr68.pdf", copy: "fetched" },
  // Fetched by Task 7 fix round 1, 2026-12-09 (controller ruling R8), each read with pdftotext or, where the drawing is
  // an image, rendered with pdftoppm and read; the sha256 is the downloaded file's.
  "ti-pcm3060": { title: "TI PCM3060 (sha256 08c16a77...2dee8c7e)", number: "SLAS533B", revision: "March 2007, revised March 2008 (PW mechanical data 4040064-7/G 02/11)", url: "https://www.ti.com/lit/ds/symlink/pcm3060.pdf", copy: "fetched" },
  "ti-tps7a24": { title: "TI TPS7A24 (sha256 9feb7ada...fa457e05)", number: "SBVS386E", revision: "August 2019, revised September 2022 (DBV0005A 4214839/K 08/2024)", url: "https://www.ti.com/lit/ds/symlink/tps7a24.pdf", copy: "fetched" },
  "ti-sn74lvc1g34": { title: "TI SN74LVC1G34 (sha256 67596fcc...7ca72391)", number: "SCES519O", revision: "December 2003, revised October 2025 (DBV0005A 4214839/K 08/2024)", url: "https://www.ti.com/lit/ds/symlink/sn74lvc1g34.pdf", copy: "fetched" },
  "ti-tlv803e": { title: "TI TLV803E (sha256 63952e40...2bf96a18)", number: "SLVSES2J", revision: "August 2018, revised May 2021 (DBZ0003A 4214838/F 08/2024)", url: "https://www.ti.com/lit/ds/symlink/tlv803e.pdf", copy: "fetched" },
  "ti-sn74lvc3g34": { title: "TI SN74LVC3G34 (sha256 d541afbc...c2e1faec)", number: "SCES366L", revision: "August 2001, revised October 2015 (DCT0008A 4220784/D 10/2025)", url: "https://www.ti.com/lit/ds/symlink/sn74lvc3g34.pdf", copy: "fetched" },
  "ti-opa1688": { title: "TI OPA1688 (sha256 b4a4d89f...e591faf2)", number: "SBOS724A", revision: "September 2015, revised June 2022 (D0008A 4214825/C 02/2019)", url: "https://www.ti.com/lit/ds/symlink/opa1688.pdf", copy: "fetched" },
  "ti-tps7a49": { title: "TI TPS7A49 (sha256 f98168c5...63a7322c)", number: "SBVS121E", revision: "August 2010, revised May 2015 (DGN0008D 4225481/A 11/2019)", url: "https://www.ti.com/lit/ds/symlink/tps7a49.pdf", copy: "fetched" },
  "aos-ao3400a": { title: "Alpha & Omega AO3400A (sha256 9c60d0b6...a88c5033)", number: "AO3400A", revision: "Rev 3.1, July 2023", url: "https://www.aosmd.com/res/datasheets/AO3400A.pdf", copy: "fetched" },
  "aos-sot23": { title: "Alpha & Omega SOT23 package outline (sha256 b6fac64d...3d8c5408)", number: "PO-00001", revision: "Version N", url: "https://www.aosmd.com/sites/default/files/res/package/SOT23.pdf", copy: "fetched" },
  "aos-sot23a": { title: "Alpha & Omega SOT23A standard package outline (sha256 49ba16bf...8334c6cf)", number: "PO-00026", revision: "Version G", url: "https://www.aosmd.com/sites/default/files/res/packaging_information/SOT23A.pdf", copy: "fetched" },
  "nxp-pmeg4005aea": { title: "NXP PMEG2005AEA; PMEG3005AEA; PMEG4005AEA very low VF MEGA Schottky barrier rectifiers, Farnell's copy (sha256 92ec3c24...e2609d45)", number: "Product data sheet", revision: "2003 Aug 20", url: "https://www.farnell.com/datasheets/684565.pdf", copy: "fetched" },
  "epson-sg210stf": { title: "Seiko Epson SG2016CAN / SG-210STF / SG3225CAN / SG5032CAN / SG7050CAN crystal oscillator (sha256 0d223ef1...1f3f0904)", number: "SG-210STF_en", revision: "PDF created 2026-07-10", url: "https://download.epsondevice.com/td/pdf/brief/SG-210STF_en.pdf", copy: "fetched" },
  "panasonic-ft": { title: "Panasonic surface mount aluminum electrolytic capacitors FT, Farnell's copy (sha256 8e36221e...817154d9)", number: "FT", revision: "Feb. 2011", url: "https://www.farnell.com/datasheets/1244238.pdf", copy: "fetched" },
  "samsung-mlcc-2512": { title: "Samsung Electro-Mechanics MLCC catalog (sha256 99f87a70...f952e0b7)", number: "MLCC_2512", revision: "PDF created 2026-07-20", url: "https://m.samsungsem.com/resources/file/global/support/product_catalog/MLCC_2512.pdf", copy: "fetched" },
  "uniohm-thick-film": { title: "Uniroyal (UniOhm) thick film chip resistors 01005-2512, chipdip copy (sha256 fe03cc80...bffb5f0e)", number: "Data sheet", revision: "V.3, Feb.12,2019", url: "https://static.chipdip.ru/lib/668/DOC012668116.pdf", copy: "fetched" },
  "kemet-goldmax-2003": { title: "KEMET multilayer ceramic capacitors, axial and radial leaded, Golden Max, CERN's copy (sha256 935cb3bf...2e8fb8ba)", number: "KEMET radial/axial catalogue", revision: "PDF dated 2003-03-03", url: "https://sy-dep-epc-lpc.web.cern.ch/components/datasheets/epc-lpc%20(converters)/C320%20CERAMIC%20CAPACITOR%20(KEMET).pdf", copy: "fetched" },
  "tdk-fg": { title: "TDK FG series leaded MLCC (halogen free) (sha256 1263a271...6a4f676b)", number: "leadmlcc_halogenfree_fg_en", revision: "20181102", url: "https://extranet.mandieselturbo.com/electronics/datasheets/TDK/FG_Series/Old/leadmlcc_halogenfree_fg_en.pdf", copy: "fetched" },
  "yageo-zor": { title: "YAGEO ZOR series product specification, sic-components copy (sha256 1381b68b...05b29369)", number: "ZOR", revision: "V.0, August 13, 2021", url: "https://datasheet.sic-components.com/YAGEO%2520ZOR_datasheet_2021v0.pdf", copy: "fetched" },
  "murata-part-numbering": { title: "Murata chip multilayer ceramic capacitors, part numbering (sha256 7bb33e2c...90c74c22)", number: "SMD-EN_PDF_CERAMICCAPACITORSMD", revision: "PDF created 2026-09-24", url: "https://pim.murata.com/asset/pim4/ceramicCapacitorSMD/SMD-EN_PDF_CERAMICCAPACITORSMD", copy: "fetched" },
  "keystone-k75-p62": { title: "Keystone Electronics catalogue p. 62, (THM) thru hole mount test points, color keyed (sha256 66b67137...4c87f44f)", number: "Catalog page 62 (K75)", revision: "as served 2026-12-09", url: "https://www.keyelco.com/userAssets/file/K75p62.pdf", copy: "fetched" },
}

const ID = /^[a-z0-9-]+$/

/** A citation token, refusing a document this registry does not hold. */
export function cite(id: string, page: string, what: string): string {
  if (!ID.test(id)) throw new Error(`circuits/h7-seed-bench/layout/sources.ts: document id "${id}" is not lower-case letters, digits and hyphens, so citedDocuments() could not read it back`)
  if (FETCHED_DOCUMENTS[id] === undefined) {
    throw new Error(`circuits/h7-seed-bench/layout/sources.ts: no fetched document "${id}". Fetch it and add it to FETCHED_DOCUMENTS with its number, revision and URL; a figure is never cited to a document nobody read`)
  }
  return `[doc:${id} ${page}] ${what}`
}

/** Every `[doc:<id>` token in a source string. */
export function citedDocuments(source: string): readonly string[] {
  return [...source.matchAll(/\[doc:([a-z0-9-]+)/g)].map((m) => m[1] ?? "")
}
