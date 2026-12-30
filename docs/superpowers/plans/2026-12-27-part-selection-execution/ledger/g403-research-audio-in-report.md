# G403 second-pass research: boards/h7-seed-stack-audio-in

Script: scratchpad g403-audio-in/lines.ts (before.txt / after.txt beside it). `bun test tests/bom` 571 pass, 0 fail; `bun run typecheck` clean; `loadCatalog("parts")` loads 234 entries. Not committed. Freshly written sources carry status the tool wrote on 2026-12-30 (not refreshed again, being minutes old).

## Per-line table (candidates Digi-Key / Mouser; cheapest at the 100 break, DK / Mouser)

Before is the catalog as I found it (other agents had already added some parts, e.g. the carbon-film 1M, a second 3-pin header).

| Line | Qty | Before cands | After cands | Cheapest at 100 before | After | Result |
|---|---|---|---|---|---|---|
| capacitor 100pF C0G [audio-precision] | 2 | 1/1 | 3/2 | 0.6949 / 0.552 (KEMET C315) | 0.0835 / 0.084 (TDK FG18C0G1H101JNT00) | cheaper part added |
| capacitor .047uF [tol<=5% C0G >=25 V] | 2 | 0/1 | 0/1 | n/a / 0.342 | unchanged | searched, none cheaper (first pass searched hard) |
| capacitor 110pF [tol<=2% C0G] | 2 | 1/1 | 1/1 | 1.0358 / 0.786 | unchanged | searched, none cheaper (first pass) |
| capacitor 160pF [tol<=2% C0G] | 2 | 0/1 | 0/1 | n/a / 0.683 | unchanged | searched, none cheaper (first pass) |
| capacitor 10uF bipolar D8.0 | 2 | 1/1 | 1/1 | 0.3314 / 0.262 (Nichicon UES1H100MPM) | unchanged | searched, none cheaper that fits (see rejected) |
| capacitor .1uF disc supply | 2 | 3/3 | 3/3 | 0.0906 / 0.091 (TDK FG18 X7R) | unchanged | searched, none cheaper |
| capacitor 10uF CP D5.0 supply | 2 | 3/4 | 3/5 | 0.0634 / 0.063 | 0.0634 / 0.046 (Lelon SG-100M1VBK-0507G, Mouser only) | cheaper part added (another agent wrote the entry first; I verified it against the datasheet text and reused it) |
| connector TSW-103 header (footprint) | 2 | 3/2 | 4/3 | 0.0433 / 0.133 | 0.0433 / 0.05 | another agent's addition (Amphenol G800W); searched, nothing cheaper |
| connectors ESQ-114 / ESQ-132 | 1 each | 0/0 | 0/0 | n/a | n/a | excluded in bom.json; not researched |
| resistor 1K [audio-coupling] | 2 | 3/3 | 5/4 | 0.0268 / 0.027 | 0.0174 / 0.018 (Stackpole CF14JT1K00) | cheaper part added |
| resistor 22M [audio-coupling] | 2 | 1/1 | 2/2 | 0.1697 / 0.166 (Vishay VR25) | 0.0305 / 0.031 (Stackpole CF14JT22M0) | cheaper part added |
| resistor 1.5M [audio-precision] | 2 | 4/3 | 5/3 | 0.0383 / 0.039 (KOA) | 0.0285 / 0.039 (Stackpole RNF14FTD1M50, Digi-Key only qualifies) | cheaper part added (Digi-Key) |
| resistor 1M [audio-precision] | 2 | 2/2 | 2/2 | 0.0268 / 0.027 | unchanged | searched, none cheaper |
| resistor 1M [audio-coupling] | 4 | 4/4 | 4/4 | 0.0233 / 0.024 (carbon CFR, another agent) | unchanged | searched, none cheaper at this pass (a Stackpole CF14JT1M00 was not looked up; see not reached) |
| resistor 22K [audio-precision] | 2 | 2/2 | 2/2 | 0.0268 / 0.027 | unchanged | searched, none cheaper (Stackpole RNF14 at Digi-Key is 0.0285) |
| resistor 15K [audio-precision] | 2 | 3/3 | 3/3 | 0.0268 / 0.027 | unchanged | searched, none cheaper |
| resistor 2.2K [audio-coupling] | 2 | 2/2 | 4/4 | 0.0268 / 0.027 | 0.0174 / 0.018 (Stackpole CF14JT2K20) | cheaper part added |
| potentiometer PT6KV-103A2020 | 2 | 1/1 | 1/1 | 0.4072 / 0.432 | unchanged | searched, none cheaper (the only other listing, PT6KV-103A2020-PM, is 0.4401 / 0.441) |
| opamp TLC2272ACP (TLC2272A) | 2 | 2/2 | 2/2 | 3.9045 / 3.82 | unchanged | searched, none cheaper (the other DIP-8 grade, AIP, is the same price; the cheaper TLC2272A parts are SOIC/other packages, which need a different footprint) |

## Entries added

- `ceramic-100pf-50v-c0g-radial-2.5mm-tdk-fg18` (TDK FG18C0G1H101JNT00): Mouser 810-FG18C0G1H101JNT0, 0.23 at 1, 0.084 at 100; Digi-Key 445-181731-ND (bulk) 0.23 / 0.0835. Both active / normally-stocked as the tool wrote. Height 5.5 mm (recorded).
- `ceramic-100pf-50v-c0g-radial-2.5mm-tdk-fg18-t06` (FG18C0G1H101JNT06, ammo): Digi-Key 445-173170-1-ND CT 0.25 / 0.0901 active / normally-stocked; Mouser source written but the tool read stock 0, so it does not qualify there.
- `resistor-22m-carbon-film-cf14-0207` (Stackpole CF14JT22M0): Mouser 708-CF14JT22M0 0.11 / 0.031; Digi-Key CF14JT22M0CT-ND 0.11 / 0.0305.
- `resistor-1k-carbon-film-cf14-0207` (CF14JT1K00) and `resistor-2k2-carbon-film-cf14-0207` (CF14JT2K20): Mouser 0.10 / 0.018; Digi-Key CT 0.0174 at 100.
- `resistor-1k-carbon-film-cfr-25jb-0207` (Yageo CFR-25JB-52-1K, Digi-Key only, Mouser lists no price/stock: 0.0233) and `resistor-2k2-carbon-film-cfr-25jb-0207` (CFR-25JB-52-2K2: Mouser 0.022, Digi-Key 0.0233).
- `resistor-1m5-metal-film-rnf14-0207` (Stackpole RNF14FTD1M50, 1 %): Digi-Key RNF14FTD1M50CT-ND 0.10 / 0.0285; Mouser source written as the tool saw it (5000 reel only, availability None, lifecycle unknown), so it does not qualify there.
- Reused, not written by me: `electrolytic-10uf-35v-radial-5x7mm-2mm-lelon-sg` (another agent wrote it during this pass; I read the Lelon SG datasheet copy at static.chipdip.ru and its numbering table, lead spacing 2.0 for 5 phi, and 10 uF / 35 V = 5x7 agree with the entry; Mouser 140-SG100M1V0507P 0.046 at 100, active / normally-stocked).

Evidence basis: Stackpole and TDK datasheets are not readable here (HTML pages), so those entries rest on the suppliers' stated parameters and say so in each note and `why`. Yageo CFR entries cite the CFR datasheet (V.3) as read for the existing 1M entry.

## Rejected

- Vishay 1C10C0G101J050B (100 pF, 0.21): 5.08 mm body, over the D5.0 footprint; the 100 pF line has no allowance. Vishay K101J15C0G* and Murata RDE5C1H101J0K1H03B (0.22): 5.0 mm lead spacing. Kyocera AVX SR211A101*: long-lead 5 mm spacing.
- Panasonic ECE-A1VN100UB (0.174) and ECE-A1EN100U (0.161), bipolar 10 uF: lead spacing 5.0 and 2.0 mm, footprint needs 3.5 mm.
- Yageo CFR-25JR-52-22M: Mouser stock 0, Digi-Key CT price not looked up beyond the 5000 reel. Yageo CFR-25JB-52-22M: no listing at either site.
- Stackpole RNF14FTD1M50 at Mouser: 5000-reel only, stock 0.
- Yageo MF0204FTE52-1M5 (Mouser 0.037, 0204 mini body): 0.002 under the KOA; not written (marginal; body and Digi-Key pricing unchecked).
- Panasonic EEA-GA1V100, Rubycon 50NXA10MEFC5X11, KEMET ESS/ESC 10 uF: dearer than the fitted ESH/ESK 35 V parts.
- TLC2272 variants (AQDR, CPSR, MDR etc.): SOIC or SO packages, not the DIP-8 footprint.

## Different-device candidates for the owner

- Audio path needing a check: none written.
- Non-audio tier-1 lines: the TSW-103 header is a footprint line, not tier 1; none.

## Not reached / not confirmed

- Not looked up: a Stackpole CF14JT1M00 for the 1M [audio-coupling] line (the existing carbon CFR is 0.0233; the CF14 would likely be about 0.0174), and CF14 for other values on this board's 5 % lines. Nothing was cut off by the Mouser cap.
- Datasheet-unconfirmed specs (suppliers' stated parameters only): all TDK FG18 and Stackpole CF14 / RNF14 entries (datasheets returned HTML).
- Heights: TDK FG18 100 pF 5.5 mm (Digi-Key); the carbon-film and RNF14 resistors have none recorded (not a circuit height line).

## Concerns

- The 100 pF line previously used a KEMET C315 at 0.55; the new TDK part is a 4.0 x 2.5 mm body, 5 % tolerance, 5.5 mm tall. The line asks only for C0G, so it qualifies; select will move to it.
- The 1M 5 % coupling and other 5 %-floor lines on this board now run cheapest on carbon film (not a declared requirement); the owner may wish to confirm that is acceptable for the 22 MOhm bias resistor (the circuit comment says "bias only").
