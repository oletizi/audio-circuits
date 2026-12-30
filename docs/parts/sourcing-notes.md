# Sourcing notes

The know-how behind the parts catalog (`parts/`). The `part-researcher` agent
(`.claude/agents/part-researcher.md`) reads this before every search and adds
to **Lessons** when it learns something general. The operator edits it too;
where the operator's rules here and anything else disagree, the operator's
rules win.

Design: `docs/superpowers/specs/2026-09-30-bom-design.md`.

## The operator's rules

### Suppliers, by use

Every source in a catalog entry carries one of these uses:

| Use | Suppliers | When |
|---|---|---|
| `standard` | Mouser, Digi-Key | Standard parts, any build. The default for anything with a real part number. |
| `bulk` | Tayda | Large orders. Cheap, but ships from overseas: slow for a prototype. |
| `specialty` | Stomp box parts suppliers; Antique Electronic Supply | Guitar-pedal parts (pots, knobs, jacks, enclosures) and valve-amp parts. |
| `prototype-fast` | Amazon | Fast, free shipping for a prototype - ONLY for parts not subject to counterfeiting (below). |

Give every entry at least one `standard` source where one exists, so the part
is traceable to a real manufacturer's part number.

### Counterfeits

Amazon (and marketplace sellers generally) only for commodity parts where a
fake does not matter: hookup wire, pin headers, stripboard, sockets, knobs,
hardware. Never for transistors, ICs, electrolytic capacitors, or anything
whose rating matters.

### Panel pots

Default: 16 mm body, solid shaft, board (PCB) pins. Taper and value come from
the line.

### Buying quantities

Set per board in `bom.json` (`purchasing`), not here. The researcher's job is
to record every price break a supplier lists, exactly as listed, and set
`stock: true` on cheap commodity parts worth stocking when prototyping:
resistors, small film and ceramic capacitors, headers. A prototype board's
`purchasing` names a `stockQuantity` (the staged board: 100); a `stock` part
is then bought at the smallest listed price break at or above the larger of
that and the quantity needed, or that target itself at the largest break's
price when every break is smaller. Two caps in the same `purchasing` keep
bulk buying cheap: a bulk buy is taken only at or below `maxStockUnitPrice`
(the staged board: 0.15, in the source's currency), and per supplier and
currency the bulk buys may raise the order by at most `maxStockOverage`
(the staged board: 0.5, i.e. 50%) over the same order at covered
quantities; the bulk buys adding the most money are set aside first. A part set aside
is bought at the covered quantity; `make bom` and `BOM.md` say which, and
why. So marking a pricier commodity part (the Samtec pin headers, 0.2-0.3
USD each) `stock` costs nothing: the unit-price cap keeps it at the covered
quantity. Every line and extra gets the board's
shrinkage margin (at least one spare); an extra where a spare is not worth
buying, such as a multi-spool wire kit, says `"spares": false` in `bom.json`.

### Prices

Record the date checked. Prices older than 45 days are reported as stale
(tariffs make them move). Refresh Mouser and Digi-Key prices
with `bun run parts refresh [<catalog id>...]`: it re-reads each source by its
supplier part number (for Digi-Key, the product number of the one packaging
the source records) and rewrites only the price breaks and the date. It
writes nothing if any lookup or validation fails; a part no longer listed
(or listed without a price) is reported and left as it is, and the rest are
still written.

### The supplier tool and its keys

`bun run parts lookup|search|source|refresh` reads Mouser through its official
Search API and Digi-Key through its Product Information API (distributor web
pages block automated fetches). Without `--supplier`, `lookup` and `search`
query both, so they need both key files and refuse, naming the missing one,
if either is absent; with only one supplier's key, pass `--supplier mouser`
or `--supplier digikey`. Keys live outside the repository and are never
printed or committed:

- Mouser: `~/.config/mouser/mouser-credentials.txt` - one line, the Search API
  key (from the API Hub in a Mouser account).
- Digi-Key: `~/.config/digikey/digikey-credentials.txt` - a YAML mapping of
  two keys, `clientID: <client id>` and `clientSecret: <client secret>` (an
  application on developer.digikey.com with the Product Information API,
  production environment; the tool uses OAuth2 client credentials, so the
  app's callback URL is never called).

Digi-Key lists one manufacturer part under several product numbers, one per
packaging (cut tape, tape and reel, Digi-Reel, bulk), each with its own price
breaks; `lookup` prints each as its own offer with a `packaging:` line, and
`source --supplier digikey` refuses until `--sku` names one. For a hobby
quantity choose the cut-tape (CT) or bulk number: tape and reel starts at a
full reel, and Digi-Reel carries a per-order reeling fee (shown in its
packaging line). A Marketplace listing (sold by a third party through
Digi-Key) names its seller in the same line. `source` refuses both a
Digi-Reel listing (naming the same product's cut-tape number to use instead)
and a Marketplace listing: a catalog source cannot record the fee or the
seller. `lookup` still shows them.

A Digi-Key `lookup` reads every page of Digi-Key's keyword search for the
part number. When the search finds more products than the tool pages through,
it refuses rather than return a list that might be missing exact matches;
name the Digi-Key product number with `source ... --sku` instead.

## Matching a line

What each footprint in this repo demands (`tools/bom/footprints.ts`):

- **Axial resistor, `R_Axial_DIN0207_..._P10.16mm`:** a 0207 body (about
  6.3 mm long, 2.5 mm diameter - standard 1/4 W metal film); the leads are
  bent to the footprint's 10.16 mm pitch on the bench, so an axial entry
  records no lead spacing (no datasheet states one - do not invent it).
  Metal film, 1% unless the line says otherwise.
- **Radial electrolytic, `CP_Radial_D<d>mm_P<p>mm`:** body diameter at most
  `d`, lead spacing exactly `p`. Read both from the datasheet's dimension
  table for the exact value and voltage - diameters vary with voltage.
- **TO-92, `TO-92_Inline`:** the footprint here numbers pins emitter, base,
  collector (E-B-C). TO-92 parts of the "same" type differ between
  manufacturers and suffixes; confirm the pinout from the datasheet's package
  drawing and record it in `specs.pinout`.
- **Trimmer, `Potentiometer_Runtron_RM-065_Vertical`:** a Runtron RM-065
  footprint (6 mm square-ish trimmer, three pins in a triangle, vertical
  adjust). A compatible part must match that pin layout; record the evidence.
- **Pin header, `PinHeader_1x<n>_P2.54mm`:** an n-pin, 2.54 mm header. The
  fit check requires `specs.pins` to equal n exactly, so the entry is a part
  sold at exactly n positions (e.g. Samtec's `TSW-10<n>-07-G-S`; see
  Lessons), never a longer breakaway strip recorded as if it were n pins.
  The quantity is in parts, one per header on the board.

### Ratings

- Capacitor voltage: at least the line's `minVolts` (1.2 x the board's
  highest rail, rounded up to a standard rating: 24 V board -> 35 V).
- Resistor power: at least the line's `minWatts` (2 x the operating-point
  dissipation, never less than 1/4 W).

## Lessons

(Appended by the researcher and the operator: supplier quirks, part families
that fit or do not fit a footprint, links that moved. One bullet each, with
the date.)

- 2026-09-30: Mouser, Digi-Key, Tayda, Newark and DigiPart all blocked
  automated fetching of product pages from this environment - Digi-Key,
  Newark, Tayda and DigiPart returned HTTP 403; Mouser returned HTTP 200 but
  an Akamai "Access Denied"/captcha page instead of the product page. This
  held across regional mirrors (mouser.co.uk, eu.mouser.com, digikey.ca) and
  with browser-like User-Agent/Accept-Language headers. Only the
  manufacturer's own datasheet PDF (fetched directly, e.g.
  yageogroup.com's YAGEO-MFR_DATASHEET.pdf) was readable. Resolved: use the
  `parts` tool (`bun run parts lookup|search|source`), which reads Mouser
  through its official Search API. Do not fetch distributor web pages.
- 2026-09-30: For a 1/4 W, 1% axial metal-film resistor (0207 body,
  R_Axial_DIN0207 footprint), Yageo's MFR-25FBF52-<value> is a good
  one-family choice across values: the MFR-25 size is rated 1/4 W at 70 degC
  with L=6.3+-0.5mm / diameter 2.4+-0.2mm (matches 0207), F=1% tolerance, B=
  bulk packaging (not reel), confirmed from Yageo's MFR series datasheet
  (yageogroup.com/content/Resource%20Library/Datasheet/YAGEO-MFR_DATASHEET.pdf),
  "Ordering Information" and "Dimensions" tables. Value coding is standard
  RKM (e.g. 100R = 100 ohm, 10K = 10,000 ohm, 1M = 1,000,000 ohm), so the
  same family covers small ohm values through megohms without switching
  parts. Confirm each value's SKU, stock and price with
  `bun run parts lookup MFR-25FBF52-<value> --supplier mouser` - do not
  commit a catalog entry from the MPN-construction rule alone.
- 2026-09-30: Mouser's value spelling for Yageo MFR-25FBF52 matches the
  datasheet's RKM-style ordering code exactly, with no leading/trailing zero
  padding - `22R` (not `22R0`), `1K`, `1K2`, `1K5`, `5K6`, `15K`, `47K`,
  `100K`, `470K` all matched `lookup` on the first try once spelled this way.
  `search MFR-25FBF52 <digits>` is the fallback when a guessed spelling
  0-matches; it also returns the family's near neighbors (e.g. `22R` vs
  `22R6` vs `22K1`), useful for confirming which one is the value wanted.
- 2026-09-30: The Mouser Search API's price breaks for MFR-25FBF52 (and, by
  extension, other Yageo passive reels and bags sold this way) carry no
  field saying which quantity is a bag and which a cut quantity - every
  break just looks like "buy N for $/each". Record every break as listed;
  stocking is decided by the board's `stockQuantity`, not by the listing.
- 2026-09-30: Panasonic's M-A (ECA) series - a current, general-purpose
  radial-leaded aluminum electrolytic family (industrial.panasonic.com,
  datasheet ABA0000C1218.pdf; NOT blocked, unlike mouser.com-hosted copies
  of the same datasheet, which return an Akamai block page) - covers this
  board's 10uF, 100uF, 220uF and 470uF/35V `CP_Radial` lines from one
  printed dimension table, each straight-lead value landing exactly on the
  footprint's diameter and lead spacing (e.g. 10uF/35V = 5x11mm, 2mm
  leads; 220uF/35V = 8x11.5mm, 3.5mm leads). Some values the table lists
  are 0-stock at Mouser for the straight-lead SKU (e.g. ECA-1VM101,
  100uF/35V); where a taped-and-formed variant ("I" or "B" suffix, the
  12th digit) shares the same lead pitch as the straight-lead row - check
  the datasheet's "Taping" columns, not just the "Straight" one - that
  variant is an equally good fit and is often the one actually in stock.
- 2026-09-30: The M-A (ECA) family's printed 35V dimension table has gaps
  at small values - it has no 22uF row at 35V (jumps 10uF to 47uF) even
  though Mouser lists an in-family MPN (ECA-1VM220) for exactly that
  value and voltage; Nichicon's UPJ series datasheet has the identical
  gap at 35V for its own 22uF part. Confirming such a value's case size
  from the datasheet is not possible when the row does not exist. Per
  this file's rule that body size and lead spacing may come from the
  supplier's stated parameters, Nichicon UPJ1V220MDD's Mouser Search API
  description text itself states the case and pitch ("35volts 22uF 5x11
  20% 2LS") and was used as the evidence instead - this is reasonable,
  but a real per-part datasheet would be stronger evidence if one turns
  up later.
- 2026-09-30 (resolved; kept for the record): `tools/suppliers/mouser.ts`
  now reads a null, absent or empty `AvailabilityInStock` as "stock not
  stated" and a listing with no price breaks as "price not listed", so the
  crash below no longer happens and no second keyword is needed to avoid it.
  As first reported: `bun run parts lookup|search|source` crashed (uncaught
  `Error`, exit 1, no output) on any Mouser query whose results include SKU
  511-2N3904 (a Mouser catalog row with `AvailabilityInStock: null` rather
  than a numeric string) - `tools/suppliers/mouser.ts`'s `parsePart` only
  accepts a numeric-string stock value. This hit `lookup 2N3904`,
  `search 2N3904` and `source 2N3904 --use standard` alike, since all three
  go through the same exact-partnumber/keyword query. Narrowing the search
  with a second keyword that this stale row does not match (e.g.
  `search 2N3904 TO-92`) sidesteps it and returns the other manufacturers'
  listings normally; this is a real tool bug (reported, not fixed by a
  researcher) rather than anything about the part itself.
- 2026-09-30 (revised by the operator's decision): an active device (bjt,
  diode, opamp, ic) fits a line by its device TYPE, not its order code.
  `tools/bom/fit.ts` compares the circuit's part number with the entry's
  `specs.type` (e.g. `"2N3904"`, with datasheet evidence like every spec);
  the entry's `mpn` is never compared, and is always the real order code.
  So onsemi's cheap, well-stocked bulk-bag `2N3904BU` (10000/bulk bag per
  its own datasheet's ordering table) is eligible for a 2N3904 line under
  its real mpn, with `specs.type: "2N3904"` - as are Diotec's and Rectron's
  parts sold under the bare order code `2N3904` (SKUs 637-2N3904,
  583-2N3904). An entry with no `specs.type` is reported as "type: not
  stated". Mouser's SKU 511-2N3904 (onsemi's literal bare part) was the
  crashing row above (since fixed: it now reads with its stock "not
  stated"; check it with `bun run parts lookup 2N3904` rather than assuming
  it is unavailable).
- 2026-09-30: 2N3904 pinout genuinely varies by source, exactly as this
  file already warns - onsemi's current 2N3904/D datasheet (Rev. 9, and the
  standalone 2N3904/D, Oct 2024 Rev. 3) both draw pin 1 = emitter, pin 2 =
  base, pin 3 = collector (E-B-C) for the whole 2N3903/2N3904 family
  (TO-92 case 29-11, Style 1). Diotec Semiconductor's current datasheet
  (diotec.com/request/datasheet/2n3904.pdf, "Version 2026-03-10") also
  draws E-B-C. A secondary aggregator site (not the manufacturer) states
  Diotec's pinning as C-B-E - it was not used as evidence and appears to be
  either stale or a misreading; always read the manufacturer's own PDF
  package drawing, never an aggregator's transcription of it, and note
  which exact drawing/revision was read.
- 2026-09-30: Samtec's precision-machined (screw-machine) socket strips -
  series SS (standard height), ESS (elevated), SD/ESD (double row), HSS
  (high temp) - are documented on one shared catalog page (fetched from
  `suddendocs.samtec.com/catalog_english/ess.pdf`; Mouser's own copy of the
  same PDF, `mouser.com/datasheet/3/85/1/ess.pdf`, returns Mouser's Akamai
  block page like every other mouser.com-hosted PDF). The part number
  encodes position count directly: `<series>-1<NN>-<plating>-<lead style>`,
  where the `1` is the single-row type-strip digit and `NN` (01 thru 32) is
  the pin count - e.g. `SS-103-T-2-N` is a native single-row 3-position
  strip, not a longer strip that needs breaking down. A 2.54 mm / 0.1"
  TO-92 lead (about 0.41-0.53 mm per onsemi's TO-92 dimension table) fits
  this whole family's stated lead size range (0.38-0.56 mm / .015"-.022").
  The plain `SS` (standard height) series is cheaper than the outwardly
  similar `ESS` (elevated) series at the same position count and plating,
  and is the better default for socketing a bench-build discrete part.
- 2026-09-30: Mouser does not carry Runtron at all - `bun run parts search
  RM-065 --supplier mouser` and `search Runtron --supplier mouser` both
  return only unrelated parts (a Molex/AirBorn "VRM-06-..." connector
  family, and Rectron-manufacturer parts that fuzzy-matched "Runtron"). A
  `Potentiometer_Runtron_RM-065_Vertical` line always needs a substitute
  from a supplier Mouser does carry.
- 2026-09-30: The RM-065 footprint's true pin pattern (confirmed from
  Runtron's own datasheet, and cross-checked against the repository's own
  KiCad footprint file,
  `Potentiometer_THT.pretty/Potentiometer_Runtron_RM-065_Vertical.kicad_mod`,
  whose 1.0mm-drill pads sit at (0,0), (5,0) and (2.5,5) mm) is an
  isosceles triangle with the THIRD pin centered and offset the FULL base
  distance (5mm) perpendicular from the other two - not the shallower,
  much more common trimmer layout (base 5mm, third pin offset only 2.5mm)
  used by Bourns's 3306 (all of styles K/P/W - confirmed from Bourns's own
  3306 datasheet's "SUGGESTED PWB LAYOUT - STYLES K, P, W" drawing,
  bourns.com/docs/Product-Datasheets/3306.pdf) and by the locally-cached
  KiCad footprints for the Bourns 3299Y, Vishay T7-YA and Piher PT-10/PT-15
  trimmers. Do not assume any in-stock "6mm single-turn trimmer" matches
  RM-065 on pin layout alone - measure the actual triangle (base and
  perpendicular offset) from both datasheets before recording
  `specs.package: "RM-065"`. Amphenol Piher's PT6-V style (rotor code "V"
  in the part number, e.g. `PT6KV-102A2020`) does match, confirmed from
  Piher's own PT6 datasheet's "V = horizontal mounting - vertical
  adjustment" PCB pad drawing (page 3): both outer pins 0.9mm dia, 5mm
  apart, third pin 0.9mm dia, centered and offset the full 5mm
  perpendicular - the same triangle as RM-065's 1.0mm-dia holes.
- 2026-09-30 (corrected by the operator's session): a catalog entry's `mpn`
  is always the real orderable part number - never a circuit's identifier
  copied in to satisfy a check. For active devices (bjt, diode, opamp, ic),
  where the type is the part's identity, `tools/bom/fit.ts` compares the
  circuit's part number with `specs.type`, never with `mpn` (see the 2N3904
  lesson above). On a passive, the circuit's part number (e.g. the
  trimmers' "RM-065") names the footprint family, which the physical checks
  cover, so a compatible substitute such as Piher's PT6KV-102A2020 carries
  its own mpn. If a check ever demands recording something untrue, stop and
  report it instead.
- 2026-09-30: A `PinHeader_1x<n>_P2.54mm_Vertical` line's fit check
  (`tools/bom/fit.ts`) requires `specs.pins` to equal `n` exactly, so one
  catalog entry cannot honestly cover two different position counts (e.g. a
  board's 2-pin and 3-pin header lines) even though "buy a breakaway strip
  and cut it to length" is the normal way to buy headers - the entry's
  `specs.pins` would have to misstate the strip's own as-sold length.
  Samtec's TSW series (Mouser's "2.54MM CLASSIC PCB HDR STRIP" /
  "Through-Hole .025\" Sq Post Header" family) sells the same 0.1"/2.54mm
  single-row header natively cut to every position count - `TSW-10<n>-07-G-S`
  for `n` positions, e.g. `TSW-102-07-G-S` (2 pin) and `TSW-103-07-G-S`
  (3 pin), both in stock and cheap (about $0.29-0.36 each in ones) - so a
  genuine exact-count part exists rather than needing one invented; this is
  the same family already used for this board's 3-position TO-92 socket
  (`socket-to92-3position-machined-2.54mm`, Samtec's machined-pin SS
  series). Mouser's own Search API data gives no pin-count/pitch parameter
  for these SKUs, but Samtec's own product pages
  (`samtec.com/products/tsw-10<n>-07-g-s`) state both directly and plainly
  ("2 Pin", "1 Row", "Pitch: .100\" (2.54 mm)") and are readable (unlike
  `mouser.com`-hosted PDFs or `suddendocs.samtec.com` PDFs, both blocked per
  the lesson above) - use the product page, not the datasheet PDF, for this
  family.
- 2026-09-30: Amazon product pages are not fetchable in this environment
  either, on top of the distributor sites this file already warns about -
  `curl`/`WebFetch` on an `amazon.com` product URL returns HTTP 200/500 with
  no product content, only Amazon's "Continue shopping" bot-check page
  (`/errors_page/validateCaptcha`). Per this repository's own rule ("Amazon
  ... only if you can actually read the listing; otherwise Mouser"), this
  means Amazon is effectively unavailable for every commodity accessory
  sourced so far (stripboard, hookup wire) and Mouser was used instead, even
  though the sourcing notes prefer Amazon for this class of part. Re-check
  periodically in case this changes; do not silently skip the "actually
  read it" requirement in the meantime.
- 2026-09-30: Mouser's hookup-wire catalog (Alpha Wire, Belden) is almost
  entirely industrial/mil-spec PTFE or heavy PVC spools - even a plain
  22 AWG solid PVC 100ft spool (Belden 8530-005100) lists around $125, and
  most 22 AWG solid options are $150-1500+ per spool (PTFE-insulated,
  600-1000V rated) - not a reasonable price for bench hookup wire. SparkFun's
  small assortment SKUs are carried by Mouser under their own SparkFun MPNs
  (e.g. `PRT-11367`, "Hook-Up Wire - Assortment (Solid Core, 22 AWG)", ~$25)
  and are a much better price match for a prototype build, confirmed genuine
  22 AWG solid-core wire from SparkFun's own product page
  (sparkfun.com/products/11367) - but note it is honestly six 25ft spools
  in one box (150ft total, six colors), not one continuous spool of a single
  color; record it as what it actually is rather than as "one spool."
- 2026-09-30: BusBoard Prototype Systems' own site (`busboard.com/<sku>`,
  e.g. `busboard.com/ST2`) states each stripboard's exact hole grid, pitch
  and track direction in plain text ("31 x 39 holes (31 strips)", "drilled
  on 0.1\" (2.54mm) centers", "Tracks run the length of the board") and is
  readable directly, unlike Mouser's hosted copy of the same datasheet PDF.
  Mouser also lists an unrelated part (a Molex Woodhead hose-stop kit)
  under the identical literal mpn "ST2" as BusBoard's board, which makes
  `bun run parts source ST2 --supplier mouser --use ...` refuse with
  "matched more than one listing" even though only one of the two is a
  stripboard - `search "ST2 BusBoard"` (a second keyword) resolves it to
  the one real candidate, the same fallback already noted above for
  2N3904, but the `source` verb itself has no way to take that extra
  keyword, so the `Source` object had to be built by hand from the `search`
  JSON output rather than printed by `source`. (Since resolved: `source ST2
  --supplier mouser --use <use> --sku <Mouser part number>` now picks the
  one listing, and refuses if that listing's mpn is not ST2.)
- 2026-09-30: Both `runtron.com` (fetches 404 in this environment - the
  domain answers but not with the original site) and `piher.net` (blocks
  direct fetches, HTTP 403, the same as the distributor sites this file
  already warns about) were unreachable directly for their own PDF
  datasheets. Third-party mirrors that host the identical manufacturer
  PDF (letterhead, logo and footer URL unchanged) were readable instead:
  `soldered.com/productdata/...` for Runtron's RM065/RM063 datasheet, and
  `pk-components.de/fileadmin/Datenblaetter/PIHER/...` for Piher's PT6
  datasheet. A PDF that a `WebFetch` summarizes as "encoded/unreadable" is
  often still fully readable with the `Read` tool directly (it extracts
  the embedded text layer) or, for a dimension drawing where digits and
  labels get interleaved out of order in that text layer, by rendering
  the page to a PNG (`pdftoppm -png -r 600 ...`) and reading the image.
- 2026-09-30: For a 16mm panel pot, "solid shaft" and "knurled shaft" are
  genuinely different physical parts, not two names for the same thing -
  confirmed from three independent manufacturer catalogs (Taiwan Alpha's
  RV16AF "Metal Shaft Type" page draws separate K (knurled, 18-tooth),
  F (flatted) and R/R1 (plain cylindrical) shafts; Piher's PC-16 datasheet
  likewise lists separate metal/plastic "plain" (no code letter) and
  knurled shaft-code families; TT Electronics' P160 ordering guide has an
  explicit Shaft Type field with E=Slotted, F=Flatted, P=Plain, Q=Knurled
  as four distinct options). A genuinely solid/plain round shaft takes a
  set-screw knob with a round bore; a knurled or D/split shaft takes a
  push-on or clamp knob keyed to that texture - the two knob families are
  not interchangeable. Read the manufacturer's own shaft-type table rather
  than assuming a "16mm potentiometer" is one standard shaft.
- 2026-09-30: None of Alpha's RV16AF, Bourns's PDB18, or Piher's PC-16
  families had one single in-stock-at-Mouser SKU combination that was
  simultaneously: PCB-pin terminals, genuinely plain/solid (non-knurled)
  round shaft, and available at BOTH a 1k and a 25k linear value (this
  board's two panel-pot values) - Bourns PDB18's standard resistance table
  has no 25k value at all (jumps 20k to 50k); Piher's PC16SV vertical
  PCB-pin plain-shaft linear family stocks 25k but its only 1k SKU in that
  configuration was a 600-unit factory-order break (0 on-hand); Alpha's
  only in-stock PCB-pin plain-round-shaft (R1) SKU is a 100k right-angle
  part, not 1k or 25k. Alpha's RV16AF-10-15R1-B family (solder-lug
  terminals, R1 = plain round 6.35mm metal shaft, confirmed from Taiwan
  Alpha's own catalog PDF, downloaded directly via
  `taiwanalpha.com/downloads?target=products&id=94` - `taiwanalpha.com`'s
  product-listing pages are JS-rendered and not readable via a plain
  `curl`/static fetch, but the `WebFetch` tool's renderer found the
  catalog-PDF download link, `/downloads?target=products&id=<id>`, which
  itself is a direct, non-JS PDF fetch) was the one family that covered
  both values in stock with a genuinely solid shaft, at the cost of
  solder-lug rather than PCB-pin terminals - a reasonable trade for an
  off-board panel pot, which is wired to its on-board header by hand
  regardless of its own terminal style.
- 2026-09-30: TT Electronics/BI Technologies' P160 series (16mm panel
  potentiometer, "Model P160 Series" datasheet at
  `ttelectronics.com/TTElectronics/media/ProductFiles/Datasheet/P160.pdf` -
  readable directly, unlike Mouser's hosted copy of the same PDF) is
  heavily stocked at Mouser across nearly every standard value in its
  knurled-shaft ("Q") PC-pin style (P160KN-0QC15B<value>), but its plain-
  shaft ("P") variants do not turn up in Mouser's stock at all under any
  shaft-length/CCW-position code tried - useful as a knurled-shaft PC-pin
  panel pot family if a knurled shaft (push-on knob) is acceptable, but
  not a source for a genuinely solid/plain-shaft part.
- 2026-10-09: Digi-Key's product-details service refuses a part number that
  more than one manufacturer makes (2N3904: HTTP 404 "Duplicate Products
  found ... provide manufacturerId"), so `bun run parts lookup` reads
  Digi-Key's keyword search instead and keeps exact part-number matches -
  for 2N3904 that is several makers (Diotec, DComponents, Marketplace
  sellers; the first page of 5 products held 5 exact matches out of 53
  products found), each listing printed with its manufacturer. Choose by
  manufacturer as well as part number. Digi-Key's parameter lists use "-"
  for a parameter that does not apply; it is printed as Digi-Key states it.
- 2026-10-09 (fixed the same day; kept for the record): `bun run parts
  search|lookup --supplier digikey` used to crash ("ProductsCount is a
  undefined, not a finite number") whenever Digi-Key's keyword search found
  nothing - hit searching for Eagle Plastic Devices' knob (450-AA193 and
  "Eagle Plastic Devices" both 0-result) and Taiwan Alpha's panel pot
  (RV16AF-10-15R1-B1K-3CLA, "RV16AF", "Taiwan Alpha" all 0-result): Digi-Key
  does not carry either manufacturer at all. The cause: Digi-Key answers a
  search that finds nothing with empty `Products` and `ExactMatches` and no
  `ProductsCount` at all (recorded in
  `tests/fixtures/suppliers/digikey-keyword-no-results.json`). The tool now
  reads that as no results and prints `Digi-Key: no exact match for "..."`
  (exit 0), as it does for Mouser. A no-match on every keyword tried for a
  manufacturer means Digi-Key does not carry that manufacturer.
- 2026-10-09: Digi-Key sometimes drops a SparkFun catalog number's category
  prefix in its own "manufacturer part number" field - SparkFun's own
  product page states the part as "PRT-11367" (sparkfun.com/products/11367,
  "SKU: PRT-11367"), and Mouser lists it that way too, but Digi-Key's
  keyword search returns it as bare "11367" (same manufacturer, SparkFun
  Electronics; same description, "6 Spools, 25 ft each"; Digi-Key's own
  datasheet filename is literally "PRT-11367_Web.pdf"). Search the bare
  number (strip a "PRT-"/similar prefix) if the prefixed form finds nothing
  exact, and confirm it is the same product from the manufacturer,
  description and datasheet filename before using it.
- 2026-10-09: Digi-Key lists several of this board's parts (Nichicon
  UPJ1V220MDD 22uF cap, Samtec SS-103-T-2-N TO-92 socket) at 0 stock; one of
  the two (UPJ1V220MDD) also carries no price at that 0-stock listing, and
  `bun run parts source --supplier digikey` correctly refuses a SKU with no
  price ("Digi-Key lists no price for <sku>: choose another SKU or
  supplier") - that entry was left Mouser-only. A 0-stock listing that does
  still carry a price (SS-103-T-2-N, 1 break at $0.87) is not refused and
  was recorded as a source; 0 stock on a single listed break is not, by
  itself, a reason to skip a `standard` source - only a missing price is.
- 2026-10-10: **Search Mouser by case size, Digi-Key by part number.** Mouser
  puts the mechanical summary in its own description text - "LS=2.5mm",
  "5x11", "2.5LS 20LL Bulk", "D: 6mm 1kV 1000pF B 10% LS:5mm" - so a keyword
  search on a case string finds real candidates there. Digi-Key's keyword
  search matched nothing at all for `aluminum electrolytic 10uF 25V radial
  5x11mm` (0 results, exit 0), because its mechanical data lives in the
  per-offer parameter list rather than the searched text. Digi-Key's
  parameters are the better source once you have a part number, though:
  its offer for MKT1813147635 printed "Size / Dimension: 0.197" Dia x 0.433"
  L (5.00mm x 11.00mm)", "Package / Case: Axial" and the dielectric, where
  Mouser's listing for the same part printed no parameters at all.
- 2026-10-10: Mouser's own description text carries occasional unit errors
  that look like real parts - Bel Signal Transformer `DRC-V-150K` reads
  "12000 H" (it is a µH part) and TDK `B82552J2444J021` reads "2x440H" (µH
  likewise). Searching for a high-inductance part turns these up first.
  Confirm an inductance from the parameter list or the datasheet, never from
  the description string.
- 2026-10-10: **Walsin states a ceramic disc's lead length in its part
  number**, where Vishay does not. Walsin's ten-field code ends
  `... <length> <length tolerance> <pitch> <coating>`, e.g.
  `YP500471K040B20C2P` = 20.0 mm length, tolerance code C ("Min."), pitch
  code 2 (2.5 ± 0.8 mm) - and Mouser spells the same facts in the
  description ("2.5LS 20LL Bulk"). Vishay BCcomponents' D Series (28549,
  Rev 08-Jan-2026) digit 13 is "Packaging / Lead Length" but its values are
  only `3 = bulk`, `T = tape and reel`, `U = ammo`. If a disc's lead length
  is wanted, go to Walsin first. Caveat: Walsin's own site
  (`passivecomponent.com`) 404s and the catalogue carries no printed
  revision or date; the readable copies are third-party mirrors.
- 2026-10-10: **A radial electrolytic's taped variant can have a different
  lead pitch from its straight-lead row, and that is how a φ5 can reaches
  2.5 mm.** Panasonic's M-A (ECA) datasheet (ABA0000C1218, 01-Sep-25) gives
  three lead-space columns per row - Straight / Taping ✽B / Taping ✽i - and
  every φ5.0 × 11.0 row is 2.0 / 5.0 / 2.5, with the footnote "Lead wire
  pitch ✽B=5 mm, 7.5 mm, i=2.5 mm". So `ECA1HM100i` is a genuine φ5 part at
  2.5 mm. Read all three columns, not just "Straight". The 2026-09-30 lesson
  about taped variants sharing the straight row's pitch is the common case,
  not the rule.
- 2026-10-10: Neither distributor carries **Carnhill** (`lookup VTB9050`:
  no exact match at both), and `carnhill.co.uk` did not resolve. Audio-EQ
  inductors at 100 mH - 2 H are a specialist-winder category: E. A. Sowter
  (`sowter.co.uk/eqinductors.php`) publishes per-equipment tap sets and
  builds to order. The one catalogue family found at 1 H through a
  distributor is **Gowanda Electronics** (`927T1007`, `930T1007`,
  `203T1007`, `047T1007`, DCR 70-290 Ω), and every Gowanda listing Digi-Key
  returned - fifteen of them - reads `stock: 0`. Treat Gowanda as
  build-to-order rather than absent.
- 2026-10-10: A manufacturer datasheet that `pdftotext -layout` garbles into
  interleaved numbers is often a multi-level table header rather than a
  drawing. Rendering the page (`pdftoppm -f <n> -l <n> -png -r 220 ...`) and
  reading the image resolved both Panasonic tables here, where the text
  layer had put "Lead length (mm)" over columns that are actually lead
  SPACE. The 2026-09-30 lesson said this for dimension drawings; it applies
  to tables too, and a misread header is the quieter error of the two.
- 2026-10-16: **There is no genuine 0.1 uF ceramic DISC at 2.5 mm lead
  spacing.** Searching Mouser for ceramic discs at 0.1 uF with a 2.5LS /
  2.54 mm keyword returns only radial-dipped MLCCs; Walsin's disc (YP) family
  reaches 0.1 uF only at 5 mm lead spacing, and its 2.5LS disc rows stop at
  0.01 uF. So a `C_Disc_D5.0mm_W2.5mm_P2.50mm` line at 0.1 uF is filled by a
  radial-dipped multilayer part, which is what that pitch is actually sold at
  - record it as the MLCC it is, not as a disc.
- 2026-10-16: **Vishay BCcomponents' K Series is the radial MLCC family whose
  datasheet states every dimension a lead-span derivation needs**, and its
  ordering code carries them: document 45171 (Rev. 05-Sep-2025, readable
  directly at `vishay.com/docs/45171/kseries.pdf`) gives a body table per size
  code (15 = Wb 4.0 / H 4.0 / T 2.6 mm max), a maximum seating height per lead
  style (L2 = 1.6 mm), lead spacing with tolerance from the outline drawings
  (2.5 +- 0.8 mm), lead diameter in the DESIGN section and ordering-code digit
  12 (0.50 +- 0.05 mm), and lead length in a note under the dimension table
  ("Bulk packed types have a standard lead length L = 30 mm +- 5 mm"). The
  code `K<cap><tol><size><TC><volts><leadDia><packaging><leadStyle><spacing>`
  decodes completely, e.g. `K104K15X7RF53L2` = 100 nF, 10 %, size 15, X7R,
  50 V, 0.50 mm leads, bulk, straight, 2.5 mm. KEMET's C315/C320, KYOCERA
  AVX's SR155/AR155 and Vishay/Sprague's 1C10 cover the same value and pitch
  but each is 2x-3x the price, and none of their datasheets gave lead length.
- 2026-10-16: **The catalog has no spec field for body thickness, lead
  diameter or lead length.** `Specs` in `tools/bom/catalog.ts` carries one body
  dimension (`diameterMm`) and `leadSpacingMm`, and an `evidence` entry is
  rejected unless its `spec` is a known field or `mpn` - so a part's thickness,
  lead diameter and lead length cannot be recorded as specs at all. Put them in
  `why`, each with the document and table named, and say in the report that is
  where they are. A rectangular dipped body also has no diameter: record `Wb`
  (the width across the lead axis, the dimension a `C_Disc` footprint's `D`
  constrains) as `diameterMm` and say so in the evidence note.
- 2026-10-16: **`make bom`'s refusals are ordered, and a board can be blocked
  before any line is graded.** On `boards/pt2399-core` it refuses first for a
  missing `bom.json` (printing the skeleton), then for the circuit module's
  missing `bomConditions()` export - and `tools/bom/footprints.ts` knows
  neither `C_Disc_D5.0mm_W2.5mm_P2.50mm` nor `Package_DIP:DIP-16_W7.62mm`,
  while `UNSUPPORTED_KINDS` in `tools/bom/needs.ts` still refuses kind `ic`.
  A line key therefore cannot always be confirmed by running the tool. Derive
  it from `lineKey` in `tools/bom/needs.ts` (`<kind> <value> [<taper>]
  [<partType>] <footprint-without-library>`, with the value as
  `lib/kicad/value-notation.ts`'s `valueFor` spells it - ".1uF", not "100nF")
  and report that it is unverified rather than implying the line is met.
- 2026-11-02: **Digi-Key's product number for a Yageo MFR-25FBF52 value is not
  always `<mpn>-ND`.** 2K7 and 270K are `MFR-25FBF52-2K7-ND` /
  `MFR-25FBF52-270K-ND`, but 820K is `13-MFR-25FBF52-820K-ND` (same bulk
  packaging, same prices). Take the `--sku` for `parts source --supplier
  digikey` from `lookup`'s output, never by building it from the mpn. Digi-Key's
  parameters for this family also state the body directly ("Size / Dimension:
  2.40mm x 6.30mm"), a second source for the 0207 body beside Yageo's datasheet
  DIMENSIONS table (readable at yageogroup.com; the mouser.com copy is blocked).
- 2026-11-13: **Neither Mouser nor Digi-Key lists the PT2399** (`lookup`/`search` for PT2399, "PT2399 echo", PT2399-DIP16: no exact match at both), so an echo-chip line has no `standard` source. PedalPCB (`pedalpcb.com/product/a6006/`, SKU A6006, Princeton Technology Corp, DIP-16, $1.50) is readable by `WebFetch` and was recorded by hand as `specialty`; Tayda's page returns HTTP 403 and was not used. Princeton's own PDF (`princeton.com.tw`) fails TLS verification here; the V1.6 (Feb 2010) copy at `static.chipdip.ru/lib/370/DOC004370558.pdf` reads directly and is the one with a package drawing (DIP 300 mil: E 7.62 BSC, e 2.54 BSC) - the v1.2 copy at experimentalistsanonymous.com has no drawing. Digi-Key's parameter list for a DIP socket states row spacing, pitch and position count ("Type: DIP, 0.3\" (7.62mm) Row Spacing"), which Mouser's listing for the same part does not.
- 2026-12-25: **Mouser's API rate-limits bursts** (HTTP 403 "TooManyRequests, Maximum calls per minute exceeded"); when several researchers run at once, space `lookup`/`source` calls by a few seconds and retry after about 25 s. **A TI datasheet's text layer may carry only the surface-mount drawings**: TLC2272's datasheet has no PDIP drawing at all, and SN74HC125's N0014A drawing is an image. TI's generic dual-in-line drawings are readable directly - `ti.com/lit/ml/mpdi001/mpdi001.pdf` is P (R-PDIP-T8) and `ti.com/lit/ml/mpdi002/mpdi002.pdf` is N (R-PDIP-T**) - and both show 0.100 (2.54) pitch and 0.300-0.325 in. lead span; render the page (`pdftoppm -png`) to read them. **Omron's G6K relay is now sold by Aratas ("formerly Omron Components")**: Mouser spells the order code `G6K-2P-Y-DC3`, Digi-Key `G6K-2P-Y DC3` (Z2658-ND), and Digi-Key finds neither by the other's spelling until searched as `G6K-2P-Y DC3`. **Two makers can sell one order code**: H11L1M is onsemi's 0.3 in. DIP-6 and Everlight's 0.4 in. (10.16 mm) DIP-6 per Digi-Key's parameters, so check "Package / Case" on each offer before choosing.
- 2026-12-27: **Digi-Key's "ESR" parameter is not proof the datasheet states ESR.** For KEMET's ESC, ESH, ESY and ESW radial electrolytics Digi-Key prints "ESR ... mOhm @ 100kHz", but the datasheet column is headed Z (impedance, 100 kHz) - ESC107M035AG3EA's 0.140 is Z - so those are not ESR evidence. KEMET's ESL (A4074_ESL) has a real "ESR (ohm) 100 kHz 20 C" column, and its 8 mm bodies are at 3.5 mm pitch (ESL107M050AGMAA 0.120 ohm, ESL107M063AG8AA 0.170 ohm). Nichicon RL8 (25 mOhm) is under the LM2940's 0.1 ohm floor; Cornell Dubilier's 107 series states ESR only at 120 Hz, above 1 ohm. Read the column header in the datasheet.
- 2026-12-27: **LM2940 12 V TO-220 order codes**: TI's package addendum (SNVS769J) lists only the /NOPB codes LM2940CT-12/NOPB (0 to 125 C) and LM2940T-12.0/NOPB (-40 to 125 C) as Active. Digi-Key marks the older LM2940CT-12 and LM2940T-12.0 (no /NOPB) Obsolete / non-stocked even while listing stock. Mouser's API returns no lifecycle for these parts, so their sources record lifecycle unknown and do not qualify. The Microchip MIC29150-12WT has the same IN-GND-OUT pinout but its datasheet (DS20005685B) states no output-capacitor ESR range, so it cannot meet the cout-esr parameters.
- 2026-12-27: **A 0 ohm axial link has no honest tolerance**: Yageo's ZOR-25 jumper shows Digi-Key "Tolerance: Jumper" (no percentage); the MFR-25FRF52-0R is listed at Mouser as "0 OHM 1/4W 1%", from its F order code, which the MFR datasheet does not address for 0 ohm. Digi-Key does not list MFR-25FRF52-0R.
- 2026-12-27: **The 1.5 MOhm 1% axial line has Mouser alternatives**: Mouser lists the bulk MFR-25FBF52-1M5 at 0 stock, but Yageo's MFR-25FRF52-1M5 (reel pack, F = +-100 ppm) and MFR-25FTE52-1M5 (box pack, E = +-50 ppm) and KOA's MF1/4DCT52R1504F are all in stock at both sites for 0.039 to 0.047 USD at 100 (Digi-Key's cut-tape numbers are `13-<mpn>CT-ND` and `2019-<mpn>CT-ND`). At the 100 break nothing 1% 0207 metal-film beats the MFR-25FBF52 bulk part for common values (0.027 Mouser, 0.0268 Digi-Key); Stackpole's RNF14FTD is 0.0285 at Digi-Key and Mouser lists it at 0 stock for 1.5M. Stackpole's datasheet host (seielect.com) answers an HTML page, not the PDF, to curl.
- 2026-12-27: **C0G 110 pF and 160 pF at 2 % or tighter in a radial 2.54 mm part are scarce.** KEMET's C315 (3.81 mm body) 2 % and 1 % codes (C315C111G3G5TA, C315C161F3G5TA and the C320 equivalents) are listed at both sites but as Mouser factory-order and Digi-Key `non-stocked`; the stocked ones are C320C111F3G5TA (5.08 mm long body, 1 %) and C326C161FAG5TA (5.08 mm, 250 V, 1 %). KEMET's C410 C0G parts are AXIAL, not radial. KYOCERA AVX SR15 has no 110 or 160 pF row at 2 %. Digi-Key's keyword search returns nothing for a partial order code (`C315C111G`); lookup needs the full code.
- 2026-12-27: **TDK FG16 (2.5 mm pitch) is 5.5 mm long**, over a `C_Disc_D5.0mm` footprint's 5.0 mm, per Digi-Key's stated size; only KEMET C315 (3.81 mm) is under 5 mm among stocked 47 nF C0G radials, and Digi-Key marks C315C473J3G5TA `non-stocked`.
- 2026-12-27: **The tool's line keys now carry the requirement label** (`[audio-precision dielectric=C0G ...]`), so a `bom.json` `allowances` key written with the old key (`capacitor 110pF C320C111F3G5TA C_Disc_...`) no longer matches its line; a 5.08 mm body is a diameterMm misfit until the allowance is re-keyed (Task 11's, not the researcher's).
- 2026-12-27: **A 0.6 W 100 ohm 0207 line (the TLC2272 output series resistor) has parts at a third of the Vishay MBB price.** Yageo's MF0207FRE52-100R (reel pack) and MF0207FTE52-100R (box pack) and TE's LR1F100R are 0.6 W at 70 C in the same 0207 body (Yageo MF0 datasheet V.4 13-Jan-2026, readable at `yageogroup.com/content/Resource%20Library/Datasheet/YAGEO-MF0_DATASHEET.pdf`: MF0207 L 6.3, D 2.4; TE LR1 D 2.3, L 6.2, 0.6 W, doc 1773241, only the chipdip.ru mirror is readable) and cost 0.029 to 0.037 USD at 100 against 0.108 for MBB02070C1000FRP. Yageo's `MF0` series is the 0.4/0.6 W cousin of the `MFR` series.
- 2026-12-27: **A multiply-then-store float breaks the `farads` match.** Writing `10 * 1e-6` into `specs.farads` stores 0.000009999999999999999, a misfit against the line's 0.00001. Write the literal (`1e-5`) and check with `candidatesFor`, not by eye.
- 2026-12-27: **KEMET ESH (A4005_ESH, `yageogroup.com/content/datasheet/asset/file/KEM_A4005_ESH`) prints 22 uF rows at 25, 35 and 50 V in the 5 x 11 mm C3 size (D 5.0 +-0.5, L 11.0 +-1.5, P 2.0 +-0.5)** and 10 uF rows at 35 and 50 V; Panasonic's M-A prints the 22 uF 5 x 11 row at 16 V and 50 V only, not at 25 or 35 V, so ECA-1EM220 and ECA-1VM220 rest on Digi-Key's stated size and pitch. KEMET's ESE `...FA` (ammo) suffix is "formed to 2.5 mm" in the ESH ordering table; Digi-Key states 2.00 mm for ESE226M016AC3FA, so it was not written. KEMET's ESW datasheet (`KEM_A4009_ESW`) has no 16 V 22 uF row.
- 2026-12-27: **TLC2272 has a second A-grade DIP: TLC2272AIP** (TI orderable table, Active, PDIP, -40 to 125 C part), the same price as the TLC2272ACP at both sites. The Digi-Key `2156-TLC2272AIP-ND` listing is a Rochester Electronics marketplace offer at 3.06 USD for 98+, which `source` refuses; the tube number is `296-7112-5-ND`.
- 2026-12-27: **Vishay K Series size 10 (Wb 3.6, H 3.6, seated 5.2 mm with L2) is smaller than size 15 (4.0, 4.0, 5.6)** and has 100 nF X7R 50 V (K104K10X7RF53L2) at about the same price; `K221#10C0GF5###` exists for 220 pF at 50 V but Mouser lists K221J10C0GF53L2 at 0 stock and Digi-Key `non-stocked`. TDK's FG18 (2.5 mm pitch, 4.0 x 2.5 mm, 5.5 mm seated per Digi-Key) is the cheapest 220 pF C0G and 100 nF X7R radial at 2.5 mm; TDK's datasheet host answers an HTML page here.
- 2026-12-27: **The G6K-2P-Y-DC3 relay has no second source.** Omron's G6K is sold only under the Aratas ("formerly Omron Components") name at both sites; the 3 V DPDT through-hole variants are G6K-2P-Y-DC3 (Mouser 848 / Digi-Key 1735 in stock) and the high-temperature G6K-2P-Y-T1 DC3 and G6KU-2P-Y-T1 DC3, which are 0 stock at both sites. Other makers' DPDT signal relays are different devices, and the line's envelope lists no parameters, so no tier 2 part is admitted. The TN0702N3-G MOSFET likewise has one maker; Mouser's TN0702N3 and TN0702N3-G-P002 state no stock, and the DXTN07025BFG-7 that a TN0702 search returns is a Diodes Inc. device, not a TN0702.
- 2026-12-27: **A 1N4148 line with a rail-voltage floor needs `volts` on every candidate.** The stack's 1N4148 flyback diode needs 12.6 V, so an entry that states no `volts` is a misfit. onsemi's 1N914/D (1N4148, 1N4148TA, 1N4148-T26A, 1N4148TR, all DO-35) states only VRRM 100 V and a 75 V breakdown minimum, so 100 is recorded from VRRM; Diotec's 1N4148 datasheet (2023-08-17) states VR 75 V and VRRM 100 V. The 1N5242B zener line has no floor. Vishay's 1N5242B-TR/-TAP, onsemi's 1N5242BTR and Taiwan Semiconductor's 1N5242B A0G (the A0G, R0, R0G codes are physically identical per its datasheet) are all DO-35; the TSC part is Mouser 0 stock with lifecycle unknown, so only its Digi-Key source qualifies. Rectron's 1N4148-T (Mouser only) has no manufacturer datasheet readable here and was not written.
- 2026-12-27: **An unconstrained control resistor (5 % floor) is cheaper as carbon film, and 1 W in the 0207 body exists.** Yageo CFR-25JB-52 (bulk) and CFR-25JR-52 (reel) are 5 % 1/4 W with the same 6.3 x 2.4 mm body as the MFR-25, at 0.024 to 0.025 (Mouser) and 0.0233 to 0.0243 (Digi-Key) at 100 against 0.027 for the 1 % MFR-25, and the CFR-25JB-52-10M is 0.025 where the VR25 10 MOhm glaze part is 0.16 (CFR datasheet V.3 is E24, so 1 % E96 values such as 2.49k are not offered). Yageo's FMP100JT-52-10R (and -JR-) is a 1 W flameproof 10 ohm 5 % in the 6.3 x 2.4 mm body at 0.056 to 0.059 against 0.12 for the Vishay PR01; the CFR1WS and MMP100 and MLFA 1 W parts are a 9 x 3.3 mm body and a MELF respectively, not 0207.
- 2026-12-27: **Pin headers: Sullins PRPC and Amphenol 77311/77313 are in the Samtec's height class, Wurth WR-PHD is not.** At 100, Sullins PRPC002DAAN-RC (2 x 2) is 0.064 and PRPC007SAAN-RC (1 x 7) is 0.105 at Digi-Key (Mouser has no listing for either order code), against 0.272 and 0.549 for the Samtec TSW-1xx-07; Amphenol 77313-118-04LF and 77311-118-07LF are 0.19 and 0.39 at both sites. Above the board these are 2.50 or 2.54 mm insulator plus 5.84 mm mating pin (8.34 to 8.38 mm, the Samtec's 8.38), Wurth's 61300xx11121 are 2.54 + 6.00 = 8.54 mm and were not written; every candidate's tail is 3.05 mm against the Samtec's 2.54. Digi-Key states these as `Insulation Height`, `Contact Length - Mating` and `Contact Length - Post`; the makers' drawing pages answer HTML here.
- 2026-12-27: **A 2 kV 4.7 nF 20 % disc that fits a 12 mm / 7.5 mm footprint is only Vishay's S472M47Z5UP63K7R.** The other 2 kV 4.7 nF discs are bigger (TDK CK45-B3DD472K 14 mm, Vishay size-code-69 Y5P at 17.5 mm), on 5.0 or 10.0 mm spacing (S472M47Z5UP65K0R, CK45-E3DD472Z, KEMET CGP) or +80/-20 % (Y5V, E: tolerance above the supply role's 20 %). Murata's DE2E3SA472M Y2 parts are 7.5 mm spaced and 10 mm round but rated 250 to 1000 VAC, and Murata's datasheet says the AC rating becomes the DC rating in DC use, so no 2 kV. Mouser lists the S472M47Z5UP63K7R at stock 0 with unknown status (Digi-Key stocks it), and no other tape variant (UK7R, BK7R) exists at either site.
- 2026-12-27: **74HC125 and H11L1 have cheaper tier-1 DIP parts than the model's codes.** TI's CD74HC125E (SCHS143D, PDIP N 14) is 0.713 (Mouser) / 0.737 (Digi-Key) at 100 against 0.897 / 1.133 for the SN74HC125N; onsemi's H11L1VM (the H11L1M with the VDE option, same case 646BX) is 0.595 against 0.708 / 0.909 for the H11L1M. The H11L1TVM is 0.4 in lead spacing and the H11L1SVM is surface mount, neither fits. MCP6002-E/P is the extended-temperature DIP-8 of the fitted -I/P (Digi-Key stock, Mouser 0). No second source exists for BAT43 DO-35 (Vishay BAT43-TR and ST/TSC BAT43 are 0 stock) or for LP0701N3-G.
- 2026-12-27: **1 nF X7R radial at 2.5 mm** (a line with no dielectric constraint): TDK FG18X7R1H102KNT00 0.079 / 0.0788 and Vishay K102K10X7RF53L2 0.081 / 0.0806 at 100 (seated 5.5 and 5.2 mm), K102K15X7RF53L2 0.090 / 0.0893 (5.6 mm); Vishay's K102K15C0GF53L2 C0G is 0.22. Digi-Key's K102K15X7RF5TH5V and K102K15X7RF53H5G are 5.0 mm spaced (0.197 in) and 6.4 to 6.5 mm tall, not 2.5 mm.
- 2026-12-27: **1x20 socket strips and the Seed's 0.635 mm (0.025 in) pins: very few datasheets state what lead the contacts accept.** Mill-Max's 801 low-profile sockets do (catalogue FIG. 4 page, Digi-Key copy of `Mill Max catalog.pdf`, PDF page 98: "Receptacles accept 0,76 diameter and 0,64 square pins"; the part sheet at `mill-max.com/products/datasheet/<mpn>`, readable once WebFetch saves the PDF, says "Accepting Lead Range .025"-.037" (0,635-0,940mm)"). The 801-47-020-10-012000 (gold-flash clip) is the same body and 4.191 mm height as the fitted 801-43 for 2.88 / 2.76 against 5.54 USD at 100. Preci-Dip's 801 series states "0.635 mm square" and Samtec's SSW states ".025\" SQ POST SOCKET" (both 0.635, under the envelope's 0.64 floor); Preci-Dip's 310 series takes 0.40 to 0.56 mm only. Same Sky's SSK02-FPH-254 (0.46 at 100), Sullins PPPC201 and Wurth WR-PHD 61302011821 (0.74) state only their tail sizes (0.64 mm in the Same Sky drawing is the tail), so no accepted lead is stated for them.
- 2026-12-27: **With the Seed socket floor at 0.635 mm, Samtec SSW-120-01-T-S (1.81 at 100, 8.51 mm insulator) and Preci-Dip 801-87-020-10-012101 (2.26 / 2.11, 4.20 mm) qualify** on their stated ".025\" SQ POST SOCKET" and "0.635 mm square"; the Mill-Max 801-47 (2.88 / 2.76) stays in. Samtec's tail styles -02 to -04 are 0 stock or dearer.
- 2026-12-27: **Neither Mouser nor Digi-Key sells a PT2399 or a drop-in for it** (re-checked with `lookup` and `search` on PT2399, PT2399S, PT2399-DIP16, CD2399, CD2399GP, AD2399, "Princeton Technology", "echo delay processor" and "digital delay audio IC DIP-16": no exact match at either site). The echo-chip line therefore has no qualifying source at the two standard suppliers; the PedalPCB entry has no status, so it cannot qualify.
- 2026-12-27: **Radial electrolytics at 2.5 mm pitch in a 5 mm can are the cut-tape "I" variants**: Panasonic M-A part numbers take a trailing `I` for the 2.5 mm taped form (datasheet ABA0000C1218: 'put the letter B or i between the ( )', i = 2.5 mm), e.g. ECA-1HM4R7I, ECA-1EM100I, ECA-1HM100I, ECA-1CM100I; Digi-Key CT and Mouser state 2.50 mm. KEMET's ESK/ESH `...KA`/`...FA`/`...LA` 2.5 mm forms are reel or ammo only, and Digi-Key states 2.00 mm for them, so they were not written. A 47 uF at 2.5 mm pitch needs a 6.3 mm can (the 5 mm cans are 2.0 mm): KEMET ESK476M050AE3AA, ESY476M035AE3AA and ESH476M050AE3AA are the cheapest (0.087 to 0.093 at 100).
- 2026-12-27: **C0G at 2.5 mm pitch with a body of 5.0 mm or less stops at 10 nF.** TDK FG18 (4.0 x 2.5 mm, 5.5 mm seated) covers 560 pF, 5600 pF and 10 nF; its FG18C0G1H561JNT06, FG18C0G1H562JNT00/T06 are `nrnd` at both sites (the tool's status), so an active part (TDK FA18, Vishay K561J15C0GF53L2, TDK FG14 at 100 V, KEMET C315) is the candidate when one fits. Vishay's K Series C0G above 1.2 nF is size 20 (K562J20C0GF53L2, 5.0 mm Wb), which Mouser and Digi-Key list at 0 stock. **100 nF C0G has no 2.5 mm part under 5.0 mm**: TDK FG16 is 5.5 mm long (FG16C0G1H104JNT00, 0.361 at 100 at both sites), KEMET C315 100 nF is X7R, film is 5 mm pitch or wider.
- 2026-12-27: **Stackpole's CF14JT100K (5 % carbon film, 2.3 x 6.0 mm) is 0.018 / 0.0174 USD at 100**, cheaper than Yageo's CFR-25 (0.024); seielect.com answers HTML for its datasheet, so its specs rest on the suppliers' stated parameters. Yageo's CFR-25JB-52-100K is Mouser stock 0 (status unknown) and Digi-Key bulk.
- 2026-12-27: **Mouser's API has a per-DAY cap as well as the per-minute one** ("TooManyRequests ... Maximum calls per day exceeded", HTTP 403, `MaxCallPerDay`); after it trips, every `lookup`, `search`, `source` and `refresh` that touches Mouser fails until the next day, and `refresh <id>` of an entry with a Mouser source writes nothing. `--supplier digikey` still works, so a researcher can write Digi-Key-only entries and add the Mouser source later with `bun run parts source <mpn> --supplier mouser --use standard`.
- 2026-12-27: **6.35 mm panel pots at Digi-Key.** The Taiwan Alpha parts Digi-Key lists (`5942-RV24AF-10-15R1-B1K-3-100-ND`, 6.35 mm "Round", 1.49 at 100) are Jameco Marketplace offers, which `source` refuses. Digi-Key's own 6.35 mm plain-round linear parts: Bourns PDB241-GTR02-253B0 (25k, datasheet Rev. 07/25: configuration 2 = plain shaft, drawn 6.35 DIA; the knurled shaft is 6.0; resistance table starts at 10k, so there is no 1k) at 3.19 at 100, and TE TW1102KA (1k wirewound, 1 W, 11.46 at 100; Rapid Online's copy of TE's data states "Shaft Style Plain, 6.35 x 25 mm", TE's own PDF answers HTML). Slotted (CTS 450T328S, Bourns 53AAD), flatted (CTS 450T328F, TT P230-3FA) and the 6.0 mm Bourns PDB18 / Piher PC16 / TT P160 families are not "solid round 6.35 mm".
- 2026-12-27: **onsemi 2N3904BU is a lead-formed TO-92 (CASE 135AR) with lead-to-lead spacing 2.40 to 2.80 mm** (2N3904/D Rev. 3, page 8 drawing), E-B-C, bulk bag; Digi-Key 0.118 at 100 against Diotec's 0.054. Digi-Key's other 2N3904 listings at 100 are the Diotec cut tape, EVVO (no datasheet read) and Marketplace sellers.
- 2026-12-27: **Cheapest 35 V radial electrolytics at the three larger Panasonic-footprint sizes are KEMET's.** 100 uF 6.3 x 11 mm at 2.5 mm: ESL107M035AE3AA 0.1025 and ESC107M035AE3AA 0.1211 at 100 (Digi-Key) against 0.1291; 220 uF 8 x 11 at 3.5: ESK227M035AG3AA 0.1532 against 0.2032; 470 uF 10 x 15 at 5.0: ESK477M035AH2AA 0.2786 at 50 and 0.22245 at 200 against 0.3226 at 100. ESK106M035AC3AA is 10 uF at 0.0634. ESH227M035AG3AA, ESK107M035AE3AA and ESC477M035AH2AA are 0 stock at Digi-Key.
- 2026-12-27: **`specs.type` is retired.** The 2026-09-30 notes above describe the old match of a circuit's part number against `specs.type`. A position is now matched by its declared requirement: an active device by its envelope, whose tier 1 compares `specs.device` (part-selection plan, Task 11a). `specs.type` was removed from every entry and the catalog parser refuses it; the lesson that `mpn` stays the real order code still holds.
- 2026-12-30: Amphenol G800W305018EU (1x3, 2.54 mm, 6.1 mm mating, 2.5 mm insulator) is a third the price of the G800L at Mouser (0.05 against 0.133 at 100); datasheet host blocks automated fetches, so its evidence is supplier parameters. KEMET ESK226M025AC3AA (22 uF 25 V, 5x11, 2 mm) undercuts the ESH by 0.003 to 0.005.
- 2026-12-30: **A 100 pF C0G line with no tolerance bound takes the TDK FG18C0G1H101JNT00 (4.0 x 2.5 mm body, 2.5 mm lead spacing, 5 %), 0.084 at Mouser and 0.0835 at Digi-Key at 100, against 0.55 for the KEMET C315.** The Vishay 1C10C0G101J050B (0.21) is 5.08 mm long, over a D5.0 footprint, and the Vishay K101J15 series and Murata RDE5 are 5.0 mm lead spacing, so none of those fit the 2.5 mm pitch. TDK's datasheet is not readable here; specs rest on Digi-Key's stated parameters.
- 2026-12-30: **Unconstrained audio-coupling resistors (5 % floor, no film type) are carbon film at Stackpole CF14JT: 22M 0.0305 and 1k/2.2k 0.0174 at 100 (Digi-Key CT), against 0.166 for the Vishay VR25 22M.** The Yageo CFR-25JR-52-22M has Mouser stock 0. For a 1 % 1.5M the Stackpole RNF14FTD1M50 is 0.0285 at Digi-Key CT, but Mouser offers only a 5000 reel with stock 0.
- 2026-12-30: Panasonic ECE-A1VN100UB / ECE-A1EN100U (bipolar 10 uF, 0.161 to 0.174 at 100) are 5.0 and 2.0 mm lead spacing, not the 3.5 mm of the D8.0 bipolar footprint; Nichicon UES1H100MPM (0.262) stays the cheapest that fits.
- 2026-12-30: **A 10 uF supply capacitor on a CP_Radial_D5.0mm_P2.00mm footprint can be a 5 x 7 mm can.** Lelon SG-100M1VBK-0507G (35 V, 5 x 7, 2.0 mm pitch, 8.0 mm high at most) is 0.046 at 100 at Mouser against 0.063 for the KEMET ESH/ESK 5 x 11, and Digi-Key does not list Lelon. Its Mouser page carries no datasheet and no voltage; the Lelon SG sheet (static.chipdip.ru/lib/901/DOC028901704.pdf) states both through its part-numbering and dimension table. The 16 V and 25 V Lelon SG 10 uF cans are 4 x 7 at 1.5 mm pitch and do not fit.
- 2026-12-30: **A 0 ohm link is cheapest as a carbon-film jumper, but a watts rating decides whether it fits.** Stackpole CD14ZT0R00 (0.025 Mouser, 0.0246 Digi-Key CT) and CDM14ZA0R00 (0.0176 Digi-Key CT only) and Yageo MFR-25-T-52-0R (0.025 at both) state 0.25 W in Digi-Key's parameters. KOA Z25YCT52R (0.024) states only 15 A, no watts, so the line's minWatts check refuses it. None of the new links has a datasheet current rating this environment could read except the KOA one; the Stackpole datasheet host answers an HTML page.
- 2026-12-30: **Walsin RD21B104K500A5HAND (0.074 at Mouser) is a 5 mm lead-spacing 100 nF X7R radial ("5LS" in Mouser's description), not the 2.5 mm the C_Disc_D5.0mm_W2.5mm_P2.50mm footprint takes.** Digi-Key lists no price for it. Diotec 1N5819 is a DO-15 (DO-204AC) body, not DO-41. A 100 nF X7R radial at 2.5 mm pitch stays at 0.09 (Vishay K104K15X7RF53K2, 0.001 under the TDK FG18) at both sites.
- 2026-12-30: **A through-hole 1N5819 line is open to Panjit, MCC, Taiwan Semiconductor and Comchip DO-41 parts at 0.106 to 0.132 at 100, against 0.219 for the onsemi 1N5819RLG.** Digi-Key sells them cut tape (a part number ending CT). Mouser lists the Panjit and MCC codes with unknown status or no price, so they qualify at Digi-Key only. Comchip's own and Mouser's datasheet hosts refuse automated fetches; an RS Online copy (assets.rs-online.com/v1699406873/Datasheets/ebf95e91c8ee2cb9135f1c43dd66b6ad.pdf) reads.
- 2026-12-30: **Royalohm MF0W4FF (1 % 1/4 W metal film, 0.017 at 1000) starts its price breaks at 1000**, so it is not cheaper for a hobby order than the Yageo MFR-25 at 0.027 at 100; Yageo MFR-25FTE52-100K is 0.027 at Mouser against 0.029 for the FRF52 reel-pack code.
