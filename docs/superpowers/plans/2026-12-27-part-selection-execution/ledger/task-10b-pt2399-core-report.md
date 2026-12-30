Task 10b report: boards/pt2399-core

Commit 0a3408dd (pushed): 34 new parts/*.json entries and 4 lessons in docs/parts/sourcing-notes.md. Freeze guards both exit 0. `bun test tests/bom tests/suppliers` 579 pass; `bun run typecheck` clean; `loadCatalog` loads 201 entries. `bun run parts refresh` was run on every new entry (all unchanged). Script: scratchpad/research-pt2399-core/lines.ts.

Before: only the 100 nF X7R supply line had candidates (3 per site) and the three resistor lines 10K/15K/2.7K had 1-2 each; 11 lines had zero.

Per-line table (candidates Mouser / Digi-Key, before to after; cheapest at 100, Mouser / Digi-Key)
- .1uF supply [supply], qty 3: 3/3 to 3/3 (reused; ceramic-100nf-50v-x7r-radial-2.5mm-tdk-fg18 0.091 / 0.0906)
- 100uF CP_Radial_D5.0 P2.00 [supply], qty 1: 0/0 to 3/3 (ESK107M6R3AC3AA 0.071 / 0.0701)
- 47uF CP_Radial_D6.3 P2.50 [supply], qty 1: 0/0 to 3/3 (ESK476M050AE3AA 0.087 / 0.0928)
- 560pF [audio-precision], qty 2: 0/0 to 2/2 (TDK FA18C0G1H561JNU00 0.112 / 0.1113; K561J15C0GF53L2 0.149 / 0.1485)
- 4.7uF CP_Radial_D5.0 P2.50 [audio-coupling], qty 1: 0/0 to 1/1 (ECA-1HM4R7I 0.106 / 0.0962)
- 5600pF [audio-precision], qty 2: 0/0 to 2/2 (TDK FG14C0G2A562JNT06 0.156 / 0.1589)
- .01uF [audio-precision], qty 1: 0/0 to 4/4 (TDK FG18C0G1H103JNT00 0.146 / 0.1376)
- 10uF CP_Radial_D5.0 P2.50 [audio-coupling], qty 1: 0/0 to 3/3 (ECA-1EM100I 0.091 / 0.0908)
- .1uF [audio-precision] (C13/C14), qty 2: 0/0 to 0/0 (see gaps)
- Conn_01x05 header [footprint], qty 1: 0/0 to 2/3 (Sullins PRPC005SAAN-RC 0.0771 Digi-Key only; Amphenol 77311-118-05LF 0.289 at both)
- 10K [audio-precision], qty 2: 1/1 to 3/3 (existing MFR-25FBF52 0.027 / 0.0268, ties)
- 15K [audio-precision], qty 4: 2/2 to 3/3 (0.027 / 0.0268)
- 100K [audio-coupling], qty 1: 2/2 to 4/5 (Stackpole CF14JT100K 0.018 / 0.0174)
- 2.7K [audio-precision], qty 1: 1/1 to 3/3 (0.027 / 0.0268)
- PT2399 [envelope], qty 1: 0/0 to 0/0 (see gaps)

Entries added (id: maker mpn; Mouser / Digi-Key status as the tool wrote it; unit price at 100)
Electrolytics (all lifecycle active, normally-stocked at both sites):
- electrolytic-100uf-6v3-radial-5x11mm-2mm-esk: KEMET ESK107M6R3AC3AA, 0.071 / 0.0701
- electrolytic-100uf-6v3-radial-5x11mm-2mm-esh: KEMET ESH107M6R3AC3AA, 0.076 / 0.0756
- electrolytic-100uf-6v3-radial-5x11mm-2mm-eca: Panasonic ECA-0JM101, 0.077 / about 0.08 (case and pitch from Digi-Key parameters; the datasheet prints no 6.3 V 100 uF row)
- electrolytic-47uf-50v-radial-6.3x11mm-2.5mm-esk: KEMET ESK476M050AE3AA, 0.087 / 0.0928
- electrolytic-47uf-35v-radial-6.3x11mm-2.5mm-esy: KEMET ESY476M035AE3AA, 0.093 / 0.098
- electrolytic-47uf-50v-radial-6.3x11mm-2.5mm-esh: KEMET ESH476M050AE3AA, 0.092 / 0.0966
- electrolytic-4u7-50v-radial-5x11mm-2.5mm-eca-i: Panasonic ECA-1HM4R7I (cut tape, 2.5 mm), 0.106 / 0.0962 (Mouser stock only 45, tool says normally-stocked)
- electrolytic-10uf-25v-radial-5x11mm-2.5mm-eca-i: ECA-1EM100I, 0.091 / 0.0908 (datasheet prints no 25 V 10 uF row; case and pitch from Digi-Key)
- electrolytic-10uf-50v-radial-5x11mm-2.5mm-eca-i: ECA-1HM100I, 0.091 / 0.0962
- electrolytic-10uf-16v-radial-5x11mm-2.5mm-eca-i: ECA-1CM100I, 0.097 / 0.0962
Ceramics, C0G 5 % (the audio-precision lines):
- ceramic-560pf-50v-c0g-radial-2.5mm-tdk-fg18-t06: TDK FG18C0G1H561JNT06, status NRND at both sites, so it qualifies only if no active part fits (active ones do)
- ceramic-560pf-50v-c0g-radial-2.5mm-tdk-fa18-u00: TDK FA18C0G1H561JNU00, active, 0.112 / 0.1113
- ceramic-560pf-50v-c0g-radial-2.5mm-k561-size15: Vishay K561J15C0GF53L2, active, 0.149 / 0.1485 (datasheet 45171 evidence)
- ceramic-5600pf-50v-c0g-radial-2.5mm-tdk-fg18-t00 and -t06: TDK FG18C0G1H562JNT00 / T06, NRND at both sites
- ceramic-5600pf-100v-c0g-radial-2.5mm-tdk-fg14: TDK FG14C0G2A562JNT06, active, 0.156 / 0.1589 (4.5 x 3.0 mm body)
- ceramic-5600pf-50v-c0g-radial-2.5mm-tdk-fa18-u06: TDK FA18C0G1H562JNU06, active, Digi-Key about 0.18 (Mouser stock 0)
- ceramic-5600pf-200v-c0g-radial-2.54mm-c315: KEMET C315C562J2G5TA, Mouser 0.343 (Digi-Key stock 0)
- ceramic-10nf-50v-c0g-radial-2.5mm-tdk-fg18-t00: TDK FG18C0G1H103JNT00, 0.146 / 0.1376
- ceramic-10nf-50v-c0g-radial-2.5mm-tdk-fg18-t06: FG18C0G1H103JNT06, 0.158 / 0.1573
- ceramic-10nf-100v-c0g-radial-2.5mm-tdk-fg18-jrt06: FG18C0G2A103JRT06, 0.165 / 0.1657
- ceramic-10nf-25v-c0g-radial-2.54mm-c315: KEMET C315C103J3G5TA, 0.313 / 0.397 (KEMET C1049 evidence)
- ceramic-100nf-50v-c0g-radial-2.5mm-tdk-fg16: TDK FG16C0G1H104JNT00, active, 0.361 / 0.3605; body 5.5 mm, a MISFIT unless a 5.5 mm body allowance is added (see gaps)
Resistors:
- resistor-10k-metal-film-frf52-0207, resistor-10k-metal-film-fte52-0207, resistor-15k-metal-film-fte52-0207, resistor-2k7-metal-film-frf52-0207, resistor-2k7-metal-film-fte52-0207: Yageo MFR-25FRF52 / FTE52, 0.027 / 0.0268, active at both sites
- resistor-100k-carbon-film-cf14-0207: Stackpole CF14JT100K, 0.018 / 0.0174, active (specs rest on supplier-stated parameters; seielect.com datasheet answers HTML)
- resistor-100k-carbon-film-cfr-25jr-0207: Yageo CFR-25JR-52-100K, 0.024 / 0.0233, active
- resistor-100k-carbon-film-cfr-25jb-0207: Yageo CFR-25JB-52-100K, Mouser unknown/unknown (stock 0), Digi-Key active 0.0247
Headers (1 x 5):
- pin-header-1x05-2.54mm: Samtec TSW-105-07-G-S, 0.34 / 0.3466
- pin-header-1x05-2.54mm-amphenol-77311: 77311-118-05LF, 0.289 both
- pin-header-1x05-2.54mm-sullins-prpc: PRPC005SAAN-RC, Digi-Key only, 0.0771
Each entry records body-height-mm (headers also contact-length-post-mm). This is not a stack board, so no height cut was applied.

Reused unchanged: the 100 nF X7R supply line's three entries, existing 10K/15K/2.7K/100K resistors (resistor-10k-metal-film-0207, resistor-15k-metal-film-0207 and -frf52, resistor-2k7-metal-film-0207, resistor-100k-metal-film-0207 and -frf52).

Lines still without a candidate at either site
1. .1uF audio-precision (C13/C14, op1/op2 integrator caps): needs C0G or film at 5 % or tighter, 100 nF, in a 5.0 mm body at 2.50 mm pitch. None exists. TDK FG16C0G1H104JNT00 (5.5 mm long, both sites, 0.361) is the cheapest C0G; it fits only with a bom.json body allowance of at least 5.5 mm on this line (the board has no allowances today; the controller or owner rules on it). Vishay K Series C0G stops at 10 nF (K Series size 20 5600 pF and 10 nF are not stocked), KEMET C315 100 nF is X7R only, and film caps are 5 mm pitch or wider. The currently fitted X7R 10 % part cannot satisfy the role, so this is the owner question already pending on C13/C14.
2. PT2399 (U1): Mouser and Digi-Key sell no PT2399 and no equivalent. `lookup` and `search` for PT2399, PT2399S, PT2399-DIP16, CD2399, CD2399GP, AD2399, "Princeton Technology", "echo delay processor" and "digital delay audio IC DIP-16" returned no exact match at both sites. The only source is the existing PedalPCB entry (ic-pt2399-dip16), which has no status and cannot qualify. For the controller to rule on (a status-less specialty source, or a rule change).

Parts seen and rejected
- KEMET ESK/ESH ...KA, ...FA, ...LA 2.5 mm forms (e.g. ESH475M050AC3KA, ESK475M050AC3FA): reel or ammo; Digi-Key states 2.00 mm and stock 0; Mouser MouseReel; not written. This leaves 4.7 uF with one candidate (ECA-1HM4R7I).
- Panasonic ECA-1VM470 and ECA-1HM470 (47 uF): Digi-Key stock 0 and 2.00 mm / 2.50 mm; ECA-1VM470 is 5 mm can at 2.0 mm pitch, wrong pitch.
- 47 uF 5 mm cans (ESY476M016AC3AA, ESK476M016AC3AA etc.): 2.0 mm pitch against the footprint's 2.5 mm.
- TDK FG28, FG26 and FA26 (5.0 mm pitch), KEMET C316/C320 (3.81/5.08 mm bodies, 5.08 pitch), AVX SR215 (5.08 mm, X7R): wrong pitch or class.
- Vishay K562J20C0GF53L2 and K561J10C0GF53L2: Mouser and Digi-Key stock 0.
- KEMET C315C561J3G5TA and AVX SR151A561JAA: Digi-Key stock 0 and no Mouser stock.
- Film 100 nF (TDK B3265x, KEMET MMK, Panasonic ECH): 5 mm pitch or wider.
- Panasonic ECA-0JM101's case and pitch, and ECA-1EM100I's, are not in the M-A characteristics list; they were written on Digi-Key's stated parameters, as ECA-1EM220 was.

Unconfirmed specs
- TDK FG18, FG14, FA18 and FG16 entries: lead spacing, body size, dielectric and height rest on Digi-Key and Mouser stated parameters, because TDK's datasheet host answers HTML. Same basis as the existing TDK entries.
- Stackpole CF14JT100K: ohms, tolerance, watts, body from supplier parameters; "package 0207" is the footprint's 0207 envelope (L 6.3, D 2.5) against the stated 2.3 x 6.0 mm body.
- Header entries (Sullins, Amphenol, Samtec): pin count, rows, pitch, heights from Digi-Key parameters; no datasheet read.
- No `esrOhms` was needed (no ESR constraint or coupling on this board). No value left unstated that a line needs, other than the above.

Audio-path different-device candidates needing a check: none. Every tier-1 line has `named` device equality or is a passive; the PT2399 envelope lists no parameters and has no candidate.

Allowances: no existing allowance covers any new part. The only part over a footprint D is the TDK FG16C0G1H104JNT00 (5.5 mm on a 5.0 mm D).

Lessons added to docs/parts/sourcing-notes.md: no PT2399 at either site; Panasonic "I" 2.5 mm cut-tape electrolytics and 47 uF needing a 6.3 mm can; C0G at 2.5 mm stops at 10 nF under 5 mm and NRND status of TDK FG18; Stackpole CF14.
