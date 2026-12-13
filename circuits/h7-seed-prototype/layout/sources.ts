/**
 * The documents plan 2 Task 4 fetched, and the citation form every height, keep-out and volume uses.
 *
 * A figure cites `[doc:<id> p.<page>]` through `cite()`, which refuses an id this registry does not hold, so a source
 * string cannot name a document nobody fetched. Each entry is the document as it was read on 2026-12-02: its title,
 * the maker's document number and revision as printed, and the URL it was fetched from. `copy` says how it was read:
 * - "fetched": downloaded from `url` on 2026-12-02 and read there;
 * - "pedals-copy": the vendor's own drawing as the pedals envelope study saved it (`docs/h7-platform/
 *   mechanical-and-controls.md` cites these by name); read from that copy, because the vendor's site did not serve
 *   the file to this task. `url` is the pinned pedals path;
 * - "owner-copy": the copy the owner supplied (the PTV09 datasheet, docs/known-gaps.md G329), read from that copy;
 *   `url` is where the maker publishes the same document, and the title carries the copy's sha256.
 *
 * Documents that could NOT be fetched are not here; the items that needed them are open (`OPEN_HEIGHTS` in
 * `./heights.ts`, and the report for plan 2 Task 4).
 */

export interface FetchedDocument {
  readonly title: string
  readonly number: string
  readonly revision: string
  readonly url: string
  readonly copy: "fetched" | "pedals-copy" | "owner-copy"
}

const PEDALS = "https://github.com/oletizi/pedals/blob/5b926d0aaf002d3ea111786f6ab9cdb72b8a913e/h7-platform/interface-analysis/sources"

export const FETCHED_DOCUMENTS: Readonly<Record<string, FetchedDocument>> = {
  "usb-c-r2": { title: "Universal Serial Bus Type-C Cable and Connector Specification", number: "USB Type-C Spec R2.0", revision: "Release 2.0, August 2019", url: "https://www.usb.org/sites/default/files/USB%20Type-C%20Spec%20R2.0%20-%20August%202019.pdf", copy: "fetched" },
  "samtec-ffsd": { title: "FFSD .050 x .050 double row female IDC assembly (marketing print)", number: "FFSD-XX-X-XX.XX-01-X-X-XXX-MKT", revision: "AW", url: "https://suddendocs.samtec.com/prints/ffsd-xx-x-xx.xx-01-x-x-xxx-mkt.pdf", copy: "fetched" },
  "omron-b3f": { title: "Omron B3F tactile switch (THT)", number: "Cat. No. A070-E1-08", revision: "A070-E1-08", url: "https://omronfs.omron.com/en_US/ecb/products/pdf/en-b3f.pdf", copy: "fetched" },
  "omron-g6k": { title: "Omron G6K surface-mounting / THT relay", number: "Cat. No. K106-E1-11", revision: "K106-E1-11", url: "https://omronfs.omron.com/en_US/ecb/products/pdf/en-g6k.pdf", copy: "fetched" },
  "samesky-sj1": { title: "Same Sky SJ1-352XN audio jack", number: "SJ1-352XN", revision: "date 09/12/2024 (rev 1.04 brand update listed)", url: "https://www.cuidevices.com/product/resource/sj1-352xn.pdf", copy: "fetched" },
  "gct-usb4085": { title: "GCT USB4085 USB 2.0 Type C receptacle, dip type, PCB top mount (drawing)", number: "USB4085 B PCN", revision: "B, 28/02/23", url: "https://gct.co/files/drawings/usb4085.pdf", copy: "fetched" },
  "neutrik-nmj6hcd2": { title: "Neutrik NMJ6HCD2 drawing", number: "ST-NMJ6HCD2", revision: "- (modified 23.02.2021, approved 26.02.2021, released)", url: "https://www.neutrik.com/media/8582/download/st-nmj6hcd2.PDF?v=3", copy: "fetched" },
  "neutrik-nmj6hcd2-3d": { title: "Neutrik 3-D NMJ6HCD2 STEP model (FILE_NAME D-NMJ6HCD2, 2012-08-02; sha256 db63ec1a...6e54e)", number: "3-D NMJ6HCD2", revision: "v=1 as linked from the product page", url: "https://www.neutrik.com/media/15276/download/3-D%20NMJ6HCD2.stp?v=1", copy: "fetched" },
  "samtec-tsw": { title: "Samtec TSW/HTSW series catalog page", number: "F-226", revision: "as served 2026-12-02", url: "https://suddendocs.samtec.com/catalog_english/tsw_th.pdf", copy: "fetched" },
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
  "alpha-rv16": { title: "Taiwan Alpha 16mm rotary type, metal shaft series (Rapid Electronics copy for 571098)", number: "571098_v1", revision: "v1", url: "https://static.rapidonline.com/pdf/571098_v1.pdf", copy: "fetched" },
  "bourns-ptv09": { title: "Bourns PTV09 Series 9 mm rotary potentiometer (the owner's copy, sha256 411cdb6a...28558)", number: "PTV09", revision: "REV. 01/25", url: "https://www.mouser.com/datasheet/3/40/1/ptv09.pdf", copy: "owner-copy" },
  "samesky-pj057ah": { title: "Same Sky PJ-057AH DC power jack", number: "PJ-057AH", revision: "date 09/12/2024 (rev 1.04 updated drawing listed)", url: "https://www.cuidevices.com/product/resource/pj-057ah.pdf", copy: "fetched" },
  "nichicon-upj": { title: "Nichicon UPJ series", number: "CAT.8100M", revision: "CAT.8100M", url: "https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-upj.pdf", copy: "fetched" },
  "nichicon-upj-8100j": { title: "Nichicon UPJ series, CAT.8100J (Nichicon's document as hosted by a distributor, read 2026-12-04, sha256 7c6e48cc...2ab80b; the current CAT.8100M no longer lists the 5 mm sizes)", number: "CAT.8100J", revision: "CAT.8100J", url: "https://static.chipdip.ru/lib/567/DOC011567095.pdf", copy: "fetched" },
  "panasonic-m-a": { title: "Panasonic aluminum electrolytic capacitors, radial lead type, M-A series (read 2026-12-04, sha256 d8728a94...158cb)", number: "ABA0000C1218", revision: "01-Sep-25", url: "https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf", copy: "fetched" },
  "nichicon-ues": { title: "Nichicon UES series", number: "CAT.8100N", revision: "CAT.8100N", url: "https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-ues.pdf", copy: "fetched" },
  "vishay-s-series": { title: "Vishay BCcomponents S series ceramic disc", number: "Document 28515", revision: "08-Sep-2025", url: "https://www.vishay.com/docs/28515/sseries.pdf", copy: "fetched" },
  "vishay-k-series": { title: "Vishay K series radial MLCC", number: "Document 45171", revision: "05-Sep-2025", url: "https://www.vishay.com/docs/45171/kseries.pdf", copy: "fetched" },
  "yageo-mfr": { title: "YAGEO MFR metal film resistors, product specification (chipdip copy)", number: "MFR", revision: "V.3, September 27, 2023", url: "https://static.chipdip.ru/lib/500/DOC040500052.pdf", copy: "fetched" },
  "vishay-vr25": { title: "Vishay VR25, VR37, VR68 high-ohmic/high-voltage resistors", number: "Document 28907", revision: "03-Jun-2025", url: "https://www.vishay.com/docs/28907/vr25vr37vr68.pdf", copy: "fetched" },
  "tdk-fg": { title: "TDK FG series leaded MLCC (halogen free)", number: "leadmlcc_halogenfree_fg_en", revision: "20181102", url: "https://extranet.mandieselturbo.com/electronics/datasheets/TDK/FG_Series/Old/leadmlcc_halogenfree_fg_en.pdf", copy: "fetched" },
  "keystone-k75-p87": { title: "Keystone Electronics catalog: metric standoffs, metric screws", number: "Catalog page 87", revision: "as served 2026-12-02", url: "https://www.keyelco.com/userAssets/file/K75p87.pdf", copy: "fetched" },
  "iso-7045": { title: "ISO 7045 pan head screws with type H or type Z cross recess, product grade A (iTeh preview)", number: "ISO 7045:2011", revision: "Third edition 2011-09-01", url: "https://cdn.standards.iteh.ai/samples/57372/fafe91d8504049fc8953281401736c79/ISO-7045-2011.pdf", copy: "fetched" },
  "iso-7092": { title: "ISO 7092 plain washers, small series (iTeh preview)", number: "ISO 7092:2000", revision: "2000", url: "https://cdn.standards.iteh.ai/samples/13674/95f610684c2649df8c45073e2ed6d085/ISO-7092-2000.pdf", copy: "fetched" },
  "staubli-cab-main": { title: "Stäubli cables and multistrand wires main catalog (sha256 5892cfa7...04abf)", number: "11014119-en", revision: "I 12.2024", url: "https://www.staubli.com/content/dam/ecs/catalogs-brochures/TM/CAB-Main-11014119-en.pdf", copy: "fetched" },
  "newnex-u4s2c92c92": { title: "Newnex U4S2C92C92-010, USB 3.1 USB-C male angle to USB-C male angle, 1 m (drawing, scale 1:1; read 2026-12-03, sha256 2c5cbb6b...accb99)", number: "U4S2C92C92-010", revision: "05/14/2018, sheet 1 of 1", url: "https://newnex.com/images/U4S2C92C92-010.pdf", copy: "fetched" },
  "lcom-u3a00077": { title: "L-com U3A00077, USB 3.0 Type C up/down exit to straight A (drawing; read 2026-12-03, sha256 49c3d449...f757c)", number: "U3A00077", revision: "A, 03/06/18", url: "https://www.l-com.com/Images/Downloadables/2D/U3A00077-1M_2D.pdf", copy: "fetched" },
  "lcom-u3a00078": { title: "L-com U3A00078, USB 3.0 Type C left/right exit to right-angle A (drawing; read 2026-12-03, sha256 a093a1f5...1ccce1)", number: "U3A00078", revision: "A, 03/06/18", url: "https://www.l-com.com/Images/Downloadables/2D/U3A00078-1M_2D.pdf", copy: "fetched" },
  "smc-su32cc-mlmra": { title: "ShowMeCables SU32CC-MLMRA, USB 3.2 USB-C male top screw to one-side right angle (drawing; read 2026-12-03, sha256 ee167646...6cf8e49)", number: "SU32CC-MLMRA", revision: "A, 02/08/2024", url: "https://www.showmecables.com/media/specs/SU32CC-MLMRA-1M_2D.pdf", copy: "fetched" },
  "millmax-p53": { title: "Mill-Max catalogue page 53 (800/801/803 series, FIG. 4 801-XX-0__-10-012000)", number: "p. 53", revision: "as saved by the pedals study", url: `${PEDALS}/MillMax-800-803-p53.pdf`, copy: "pedals-copy" },
  "hctl-tc6610": { title: "HCTL TC-6610-17-100G drawing", number: "TC-6610-17-100G", revision: "A (as cited by MC:404)", url: `${PEDALS}/HCTL-TC-6610-17-100G.pdf`, copy: "pedals-copy" },
}

const ID = /^[a-z0-9-]+$/

/** A citation token, refusing a document this registry does not hold. */
export function cite(id: string, page: string, what: string): string {
  if (!ID.test(id)) throw new Error(`layout/sources.ts: document id "${id}" is not lower-case letters, digits and hyphens, so citedDocuments() could not read it back`)
  if (FETCHED_DOCUMENTS[id] === undefined) {
    throw new Error(`layout/sources.ts: no fetched document "${id}". Fetch it and add it to FETCHED_DOCUMENTS with its number, revision and URL; a figure is never cited to a document nobody read`)
  }
  return `[doc:${id} ${page}] ${what}`
}

/** Every `[doc:<id>` token in a source string. */
export function citedDocuments(source: string): readonly string[] {
  return [...source.matchAll(/\[doc:([a-z0-9-]+)/g)].map((m) => m[1] ?? "")
}
