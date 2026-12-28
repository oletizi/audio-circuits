# Task 10b report: boards/h7-seed-stack-io

Commit 9c6aa941 (pushed). Both freeze guards exited 0. `bun test tests/bom tests/suppliers` 579 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads 164 entries. Scripts: scratchpad/io/lines.ts (before.txt, after.txt, after-priced.txt), resistors.ts, caps.ts, ics.ts, headers.ts, complete.ts.

Every reused entry was refreshed with `bun run parts refresh <id>` (38 entries; all ok; only stock text and prices changed on a few resistors). Every new source was written by `bun run parts source`; statuses below are as the tool wrote them.

## Per-line table (candidates Digi-Key / Mouser, before -> after; cheapest at the 100 break, USD)

| Line (qty) | Before | After | Cheapest at 100 (Mouser / Digi-Key) |
|---|---|---|---|
| cap 100 nF control (4) C-ring, exp_out, hwrev, vbus | 3/3 | 3/3 | TDK FG18X7R1H104KNT00 0.091 / 0.0906 (already three, none cheaper found) |
| cap 1 nF control (1) C81 | 1/1 | 4/4 | TDK FG18X7R1H102KNT00 0.079 / 0.0788 (was 0.222 / 0.2212 for the fitted C0G K102J15C0G) |
| cap 100 nF supply (3) | 3/3 | 3/3 | as above |
| cap 4.7 nF supply, volts >= 2000 (1) C87 | 1/0 | 1/0 | Digi-Key only, S472M47Z5UP63K7R 0.2233; no alternative exists (see below) |
| diode BAT43 envelope (2) | 1/1 | 1/1 | Vishay BAT43-TAP 0.194 / 0.1938; no second source in stock |
| diode 1N4148 envelope (1) | 5/5 | 5/5 | onsemi 1N4148-T26A 0.032; Diotec DK 0.0306 (already done by the bypass board) |
| header 2x2 (1) | 1/1 | 3/2 | Sullins PRPC002DAAN-RC DK 0.0638 (Mouser: Amphenol 77313-118-04LF 0.192); fitted Samtec 0.2724 |
| header 1x7 (1) | 1/1 | 3/2 | Sullins PRPC007SAAN-RC DK 0.1053 (Mouser: Amphenol 77311-118-07LF 0.388); fitted Samtec 0.548 |
| ESQ-114 / ESQ-132 | 0/0 | 0/0 | excluded by the owner in bom.json, not researched |
| LP0701 envelope (1) | 1/1 | 1/1 | Microchip LP0701N3-G 1.50 / 1.50; single maker |
| resistor 3.3K 1% (1) | 1/1 | 2/2 | Yageo MFR-25FRF52-3K3 Mouser 0.025; MFR-25FBF52 DK 0.0268 |
| resistor 22K control (1) | 2/2 | 4/4 | Yageo CFR-25JR-52-22K 0.024 / CFR-25JB-52-22K DK 0.0233 (was 0.027 / 0.0268) |
| resistor 10M control (1) | 1/1 | 2/2 | Yageo CFR-25JB-52-10M 0.025 / 0.0243 (VR25 glaze fitted: 0.161 / 0.1601) |
| resistor 2.2M control (1) | 1/1 | 2/2 | CFR-25JB-52-2M2 0.025 / 0.0243 (was 0.047 / 0.0461) |
| resistor 1K 1% (4) | 2/2 | 3/3 | 0.027 / 0.0268 (MFR-25FBF52, FRF52, FTE52 all equal) |
| resistor 100K 1% (1) | 2/2 | 2/2 | 0.027 (FBF52); FRF52 0.029 Mouser |
| resistor 2.49K precision (1) | 1/1 | 2/2 | 0.027 / 0.0268 |
| resistor 20K precision (2) | 2/2 | 2/2 | 0.027 / 0.0268 |
| resistor 18K 1% (1) | 1/1 | 3/2 | 0.027 / 0.0268 (FRF52 Mouser listing is stock 0, status unknown) |
| resistor 130R 1% (4) | 1/1 | 3/3 | 0.027 / 0.0268 |
| resistor 10R control, 1 W rated (1) R127 | 1/1 | 3/3 | Yageo FMP100JT-52-10R 0.059 / 0.0556 (fitted PR01 0.12 / 0.1193) |
| resistor 220R 1% (1) | 1/1 | 2/2 | 0.027 / 0.0268 |
| resistor 270R 1% (1) | 1/1 | 2/2 | 0.027 / 0.0268 |
| resistor 5.1K control (2) | 1/1 | 2/2 | CFR-25JB-52-5K1 0.024 / 0.0233 |
| resistor 1M control (1) | 2/2 | 4/4 | CFR-25JR-52-1M 0.024 / CFR-25JB-52-1M DK 0.0233 |
| resistor 12K precision (1) | 1/1 | 2/2 | 0.027 / 0.0268 |
| opamp MCP6002 envelope (1) | 1/1 | 2/1 | MCP6002-I/P DK 0.34 (E/P DK 0.36; Mouser 0.38 is its 25 break) |
| ic 74HC125 envelope (1) | 1/1 | 2/2 | TI CD74HC125E 0.713 / 0.737 (fitted SN74HC125N 0.897 / 1.133) |
| ic H11L1 envelope (1) | 1/1 | 2/2 | onsemi H11L1VM 0.595 / 0.5947 (fitted H11L1M 0.708 / 0.9086) |

(Counts are lines' Digi-Key / Mouser candidate sources by catalog entry.)

## Entries written (id; manufacturer mpn; source: unit price at the 100 break; status as the tool wrote it)

All Mouser and Digi-Key sources below are `active / normally-stocked` unless stated.

Capacitors, 1 nF X7R 50 V, 10 %, 2.5 mm radial (C81 has no dielectric constraint; body-height-mm recorded):
- `ceramic-1000pf-50v-x7r-radial-2.5mm-tdk-fg18`: TDK FG18X7R1H102KNT00; Mouser 810-FG18X7R1H102KNT0 0.079; Digi-Key 445-175541-ND 0.0788. Height 5.5. TDK datasheet not readable; specs rest on supplier-stated parameters.
- `ceramic-1000pf-50v-x7r-radial-2.5mm-k102-size10`: Vishay K102K10X7RF53L2; Mouser 0.081; DK 56-K102K10X7RF53L2-ND 0.0806. Height 5.2 (Vishay doc 45171: H 3.6 + SH 1.6).
- `ceramic-1000pf-50v-x7r-radial-2.5mm-k102-size15`: Vishay K102K15X7RF53L2; Mouser 0.09; DK BC5132-ND 0.0893. Height 5.6.

ICs (tier 1, device spelled as the envelope):
- `ic-cd74hc125e-dip14`: TI CD74HC125E (device 74HC125); Mouser 595-CD74HC125E 0.713; DK 296-12781-5-ND 0.737. Datasheet SCHS143D read (orderable table, title). DIP row spacing from TI's generic N drawing, as the existing SN74HC125N entry does.
- `ic-h11l1vm-optocoupler-dip6`: onsemi H11L1VM (device H11L1); Mouser 512-H11L1VM 0.595; DK H11L1VM-ND 0.5947. onsemi H11L3M-D ordering table read.
- `opamp-mcp6002-e-p-dip8`: Microchip MCP6002-E/P (device MCP6002); DK MCP6002-E/P-ND 0.36 active / normally-stocked; Mouser 579-MCP6002-E/P stock 0, status unknown / unknown (does not qualify). DS20001733L read.

Resistors (all Yageo; body 6.3 x 2.4 mm from the MFR / CFR / FMP datasheets, read):
- 1 % second and third sources: `resistor-3k3-metal-film-frf52-0207`, `resistor-2k49-metal-film-frf52-0207`, `resistor-18k-metal-film-frf52-0207` (Mouser listing stock 0, unknown / unknown; DK qualifies), `resistor-130r-metal-film-frf52-0207`, `resistor-220r-metal-film-frf52-0207`, `resistor-270r-metal-film-frf52-0207`, `resistor-12k-metal-film-frf52-0207`, `resistor-1k-metal-film-fte52-0207`, `resistor-130r-metal-film-fte52-0207`, `resistor-18k-metal-film-ftf52-0207`. All 0.027 Mouser / 0.0268 DK at 100 except 18K FRF52 (DK 0.0284) and 3K3 FRF52 (Mouser 0.025).
- 5 % carbon film for lines whose role floor is 5 % and which carry no tighter constraint (composition ruling: film type is not a requirement): `resistor-22k-carbon-film-cfr-25jb-0207` and `-25jr-`, `resistor-2m2-carbon-film-cfr-25jb-0207`, `resistor-5k1-carbon-film-cfr-25jb-0207`, `resistor-1m-carbon-film-cfr-25jb-0207` and `-25jr-`, `resistor-10m-carbon-film-cfr-25jb-0207`. 0.024 to 0.025 Mouser, 0.0233 to 0.0243 DK at 100.
- `resistor-10r-metal-film-1w-0207-fmp100-jt52` (FMP100JT-52-10R; Mouser 0.059, DK 13-FMP100JT-52-10RCT-ND 0.0556) and `...-fmp100-jr52` (FMP100JR-52-10R; Mouser 0.072, DK 10WCT-ND 0.0579, DK stock 0 but status active / normally-stocked as written). 1 W, 5 %, 6.3 x 2.4 mm flameproof metal film, for R127 (G381/G382).

Headers (body-height-mm and contact-length-post-mm recorded, evidence is Digi-Key's stated parameters; makers' drawings answered HTML):
- `pin-header-2x02-2.54mm-sullins-prpc`: Sullins PRPC002DAAN-RC; DK 35-PRPC002DAAN-RC-ND 0.0638 only (Mouser has no listing).
- `pin-header-1x07-2.54mm-sullins-prpc`: PRPC007SAAN-RC; DK 35-PRPC007SAAN-RC-ND 0.1053 only.
- `pin-header-2x02-2.54mm-amphenol-77313`: 77313-118-04LF; Mouser 649-77313-118-04LF 0.192; DK 609-5699-ND 0.1911.
- `pin-header-1x07-2.54mm-amphenol-77311`: 77311-118-07LF; Mouser 649-77311-118-07LF 0.388; DK 609-6400-ND 0.397.

Existing entries completed (no source change): `ceramic-1000pf-50v-c0g-radial-2.5mm-k102` and `ceramic-100nf-50v-x7r-radial-2.5mm` gained `body-height-mm` 5.6 (Vishay doc 45171 size 15: 4.0 + 1.6); `pin-header-2x02-2.54mm` and `pin-header-1x07-2.54mm` (Samtec) gained `body-height-mm` 8.38 (2.54 insulation + 5.84 mating pin) and `contact-length-post-mm` 2.54.

Reused and refreshed, unchanged except as noted: the 100 nF K104 and FG18 entries, the 1N4148 and BAT43 entries, `ic-sn74hc125n-dip14`, `ic-h11l1m-optocoupler-dip6`, `opamp-mcp6002-i-p-dip8`, `mosfet-lp0701n3-g-p-channel-to92`, the 1 % MFR-25 entries, `resistor-10m-metal-glaze-0207-vr25`, `resistor-10r-metal-film-1w-0207-pr01`, `ceramic-4700pf-2kv-z5u-disc-12mm-7.5mm-s472`. The S472 entry's sources: Mouser unknown / unknown (stock 0), Digi-Key active / normally-stocked.

## C87 (4.7 nF 2 kV): why no alternative

The line needs 4.7 nF, supply role (tolerance at most 20 %), volts at least 2000 (the constraint, not the fitted part's rating), diameter at most 12 mm, lead spacing 7.5 mm, non-polarised. The only part that meets all of it is Vishay S472M47Z5UP63K7R, Digi-Key only (Mouser stock 0; no UK7R, BK7R or TK7R variant exists at either site). Seen and rejected:
- TDK CK45-B3DD472K (KYVNA/KYNNA/KYGNA): 14 mm, over the footprint's 12 mm (no allowance on this board).
- Vishay S472K69Y5PP63K7R, S472K69X7RP65K7R, 564R20, KEMET CGP5C472: 17 mm or larger, or 5 / 9.5 / 10 mm spacing.
- Vishay S472M47Z5UP65K0R and S472Z43Y5V: 10 mm and 5 mm spacing, Y5V is +80/-20 % (tolerance above 20 %).
- TDK CK45-E3DD472Z: +80/-20 %, 10.5 mm, 5 mm spacing.
- Murata DE2E3SA472MA3BT02F / MJ3BX02F (7.5 mm, 10 mm, 20 %): Y2 safety caps rated 250 to 1000 VAC; the Murata datasheet says the AC rating becomes the DC rating in DC use, so no 2 kV.
- Walsin YP202102K080B20C7B (7.5 mm spacing, 2 kV): 1000 pF, not 4.7 nF; no 4700 pF in the 7.5 mm series was found.
- CDE DPPM20D47K-F: 2 kV but 26.5 mm spacing, 31 mm body, film at 2.98.

## Parts seen and rejected (other lines)

- Wurth 61300711121 / 61300421121 headers: 2.54 insulation + 6.00 mating = 8.54 mm, over the fitted Samtec's 8.38 (HEIGHT rule). Amphenol 68000-107HLF, 68002-104HLF, 3M 929400 and Amphenol 68001/68020 are dearer or 0 stock.
- 1 W 10 ohm: Yageo CFR1WS (9 x 3.3 mm), MMP100 / Stackpole MLFA / TE SMA-Q (MELF), Vishay VR68 (dear): not 0207 bodies. Vishay PR01000101009JN400 (0.149), PR01000101009FR500 (0.137), PR01000109100JA100 (0.125) are dearer than the fitted PR01 and not written.
- 1 % lines: nothing 1 % in a 0207 body beats 0.027 / 0.0268 at 100 (Yageo MFR-25 FBF/FRF/FTE/FTF all equal; Stackpole RNF14 0.0285 to 0.0351, KOA MF1/4DCT 0.039 to 0.041, TE LR0204 0.046). Yageo MFR-12 (0.025) is a 0204 body. Stackpole CFM14JT carbon film (0.0189 DK) was not written: its datasheet host is not readable, so body size is unconfirmed.
- Yageo CFR-25JR-52-2M2, -5K1: Mouser listing is stock 0 / unknown (DK only), not written; CFR-25JR-52-10M Mouser listing has no price. MFR-25FTF52-130R: 0 stock, non-stocked.
- 74HC125: Nexperia / onsemi MC74HC125ANG (Mouser stock not stated; DK listing is a Rochester marketplace offer, or 0), ST M74HC125B1R (0 stock), TI 74HC125N (Mouser N/A). SN74HC125N on DK Rochester marketplace refused by `source`.
- H11L1: Isocom H11L1 (DK only, 0.9217 at 65+, no 100 break, dearer than the onsemi parts; no datasheet read) not written; Everlight H11L1 (stock 0), onsemi H11L1TVM (0.4 in spacing) and SM variants (wrong package).
- BAT43: Vishay BAT43-TR (stock 0), ST BAT43 (stock 0), TSC BAT43 variants (stock 0). No second source.
- LP0701N3-G: single maker; no P-suffix packaging variants listed at either site.
- 100 nF X7R: more parts exist (TDK FG18X7R1H104KNT06, K104K15X7RF53K2 at about 0.09) but three are already in the catalog and prices are within 10 %; not added.

## Lines with no candidate

- C87 at Mouser (see above): Digi-Key only.
- ESQ-114-14-G-D and ESQ-132-14-G-D: excluded by the owner in bom.json; not researched.

## Audio-path different-device candidates needing a check

None. No line on this board is an audio-path envelope (all envelopes have `audioPath` false), and no tier-2 part was written.

## Values not confirmed / evidence caveats

- TDK FG18X7R1H102KNT00: TDK's datasheet returned HTML; farads, volts, tolerance, spacing, size, height and dielectric rest on the supplier-stated parameters (as the existing FG18 100 nF entry does).
- Header entries (Sullins, Amphenol and the Samtec completions): the makers' drawings were not readable; pins, rows, pitch, insulation height and contact lengths rest on Digi-Key's stated parameters.
- CD74HC125E DIP row spacing and pitch come from TI's generic N (R-PDIP-T**) drawing, not the device's own N0014A page (not in the text layer).
- No `volts` spec is stated on the 1 nF X7R parts beyond the 50 V code; the line floors are met (16 V).

## Concerns

- Header tail length: every cheaper header has a 3.05 mm tail against the fitted Samtec's 2.54 mm, and the Sullins insulator is 2.50 mm. The HEIGHT rule covers the body above the board only (8.34 to 8.38 mm against 8.38, so they pass), but `contact-length-post-mm` is recorded so Task 11 can decide whether tail length matters on a stacked board.
- Headers are a footprint-only line; Sullins is Digi-Key only, so a Mouser-only order would use the Amphenol parts at 0.19 / 0.39.
- Carbon-film 5 % parts qualify only because the role floor and declared constraints on those lines are 5 %. CC1/CC2 (R-cc1/2) carry a comment that the checklist writes 1 % with no figure computed from it; the requirement as declared is role control, so the 5 % parts are candidates. If the owner wants those two 1 %, the requirement (not the catalog) must say so.
- R127: the FMP100 is 5 % 1 W in the 0207 body; the 1 W rating comes from its datasheet at 70 C.
- The three new 1 nF X7R parts differ from the model's C0G in voltage coefficient and tolerance (10 % against 5 %); the line's requirement places no dielectric or tolerance constraint beyond the role floor (20 %).
