# G403 second pass: boards/h7-seed-stack-bypass

No catalog entry was added or changed; no source written. The first pass (task-10b-bypass-report.md) had already catalogued every cheap qualifying part found. This pass re-ran the derivation (script: scratchpad/g403-bypass/lines.ts; output before.txt) and re-searched both sites. Counts and cheapest prices are unchanged before and after. Because nothing was written, tests, typecheck and loadCatalog were not re-run (the first pass's results stand; the catalog is unchanged by this pass).

## Per-line table (candidates Digi-Key / Mouser; cheapest at the 100 break)

| Line | Qty | Candidates before = after | Cheapest at 100 before = after | Result |
|---|---|---|---|---|
| diode 1N4148 [envelope 1N4148] | 2 | 5 / 5 | DK 0.0306 (Diotec 1N4148 CT); Mouser 0.032 (onsemi 1N4148-T26A) | searched, none cheaper |
| diode 1N5242B [envelope 1N5242B] | 2 | 4 / 3 | DK 0.0656 (1N5242B); Mouser 0.063 (onsemi 1N5242BTR) | searched, none cheaper |
| ic G6K-2P-Y-DC3 relay [envelope, audio path] | 2 | 1 / 1 | DK 3.7738; Mouser 3.58 | no second source (first pass: only -T1 variants, stock 0) |
| ic TN0702N3-G [envelope TN0702] | 1 | 1 / 1 | 1.14 / 1.14 | no second source (Microchip only) |
| resistor 3.9K [tol <= 1%] | 1 | 2 / 2 | DK 0.0268; Mouser 0.027 | searched, none cheaper |
| resistor 15K [tol <= 1%] | 1 | 3 / 3 | DK 0.0268; Mouser 0.027 | searched, none cheaper |
| connector ESQ-114 / ESQ-132 | 1 each | 0 / 0 | n/a | excluded in bom.json by the owner; skipped |

## What this pass looked at

- 1N4148 DO-35, both sites, 15 results each. Everything cheaper than the current best is Rectron: 1N4148-T (Mouser 0.027, Digi-Key not listed). The Mouser listing has no datasheet; the only copies of Rectron's sheet found are third-party mirrors (Scribd, chipdip, hkjdwchip), and rectron.com gave 404. Not written, as in the first pass: its specs cannot be confirmed from a manufacturer page. Saving would be 0.005 each. Rectron 1N4148-B (0.034) is not cheaper. Every other maker is dearer than what is already catalogued.
- 1N5242B DO-35, both sites. All listed, stocked parts are already catalogued or dearer (Central 0.283-0.305, Vishay 0.19, TSC 0.079, Microchip 2.07). Rectron, MCC, SMC and onsemi T50 variants are stock 0.
- 3.9K and 15K 1% axial 0.25 W, both sites. Cheapest at 100 elsewhere: Stackpole RNMF14FTC3K90 / RNF14FTD15K0 cut tape 0.0285 at Digi-Key, Yageo MFR25S 0.039 at Mouser. Both are dearer than the catalogued Yageo MFR-25 at 0.027 / 0.0268. (Stackpole tape-and-reel is 0.0151 only at 5000+, past the quantity here.)
- Relay and MOSFET: not re-searched; the first pass's finding stands (no second source).

## Entries added or completed

None.

## Different-device candidates for the owner

- Audio path needing a check: none (relay envelope has no tier 2).
- Non-audio tier-1 lines: the first pass noted Diodes Inc DXTN07025BFG-7 (0.38 at 100) against TN0702N3-G (1.14); it is a different device and is not written. Owner's call only if the TN0702 line's cost matters.

## Values not found stated

None required by this pass.
