# Substitute search: 47 nF C0G for C10 / C15 on h7-seed-stack-audio-in

Line requirement (BOM.md): 47 nF, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V. Footprint
C_Disc_D5.0mm_W2.5mm_P2.50mm, the two parts 3.5 mm apart side by side. No catalog entry or bom.json was edited.

## TDK FG16 real dimensions: NOT READABLE

TDK product pages, the product.tdk.com catalog PDFs (leadmlcc_halogenfree_fa_en.pdf, mlcc_commercial_radial_en.pdf) and
tdk-electronics.tdk.com all return HTTP 403/404 from this environment. The only figure is the supplier's. Digi-Key
lists both FG16C0G1H473JNT00 and the sibling FA16C0G1H473JNU00 as 5.50 mm L x 3.50 mm W, 2.50 mm pitch, height 6.00 mm
(seated, max) on FA16, "Thickness (Max)" field empty. Whether 3.50 is a maximum or nominal is not settled. Nothing
shows the two bodies would clear, so treat touching as real.

## Candidates (all C0G, 5%, 2.5 / 2.54 mm pitch)

| Rank | MPN | Volts | Pitch | Length (lead axis) | Thickness | Mouser | Digi-Key |
|---|---|---|---|---|---|---|---|
| 1 | KEMET C315C473J3G5TA | 25 | 2.54 straight (S +-0.78) | 3.81 max | 2.54 max | 80-C315C473J3G5TA, stock 216, 1+ $0.74, 10+ $0.501, 100+ $0.342, bulk (500) | C315C473J3G5TA-ND, bulk, stock 0, only break listed 13000+ $0.2519 |
| 2 | KEMET C320C473J5G5TA | 50 | 2.54 straight | 5.08 max | 3.18 max | 80-C320C473J5G5TA, stock 0, no price | C320C473J5G5TA-ND, stock 0, no price |
| - | KEMET C317C473J3G5TA | 25 | 5.08 | 3.81 | 2.54 | not stated | stock 0; WRONG pitch (5.08) |
| - | TDK FA16C0G1H473JNU00 / FG16 | 50 | 2.5 | 5.5 | 3.5 | 810-FA16C0G1H47300 stock 726 | 445-181091-ND stock 0; same body as the problem part |

Others seen and rejected: C322/C324/C326 (5.08 pitch or 5.08 x 3.18 and 5.08 spacing), SR405 (5.08 pitch, $5), Vishay
K473 and A473 (X7R / 10%, not C0G), FG26 (5 mm pitch).

Sources of the dimensions: KEMET C1049 Goldmax C0G datasheet (https://yageogroup.com/content/datasheet/asset/file/KEM_C1049_GOLDMAX_C0G,
8/5/2025), page 3 dimension table: style 315: S 0.100" (2.54) +-0.030, L 0.150" (3.81) max, H 0.120" (3.14)... T 0.100"
(2.54) max, lead 0.5 mm; style 320: L 0.200" (5.08), T 0.125" (3.18) max. Page 2 waterfall (Table 1A, C315-C318): 0.047 uF
(473) is offered ONLY in the 25 V column, tolerance code J = 5%. Digi-Key and Mouser listings (Search/Product APIs, 2026-12-25) agree: C315C473J3G5TA
"0.150 x 0.100 (3.81 x 2.54 mm)", 25 V, +-5%, C0G/NP0, 2.54 mm spacing; Mouser "25V 0.047uF C0G 5% LS=2.54mm". Height
seated max 4.66 mm per Digi-Key.

## Fit

- 1st: C315C473J3G5TA. 25 V covers the line's 16 V minimum (highest audio-in rail is 12.6 V). 3.81 mm length is under
  5.0 mm. 2.54 mm thickness leaves 3.5 - 2.54 = 0.96 mm between the two bodies at the 3.5 mm pad pitch (if the
  3.5 mm direction is across the thickness, as the report's TOUCH figures imply; verify with the clearance script). Same
  C315 family as the already-chosen C9/C14 (C315C101G1G5TA), whose lead spacing 2.54 vs 2.5 is covered by the
  tolerance rule (20cb22df). Only one 25 V part exists in C315 at 47 nF, so no voltage margin beyond 25 V.
- 2nd: C320C473J5G5TA: 50 V, but body 5.08 mm is 0.08 mm over 5.0, thickness 3.18 leaves 0.32 mm gap, and both
  suppliers show stock 0 and no price. Not recommended.
- No X7R or film was needed; a C0G part fits.

## Ranking

1. KEMET C315C473J3G5TA (Mouser 80-C315C473J3G5TA is the order path: stock 216; Digi-Key lists it with stock 0).
2. KEMET C320C473J5G5TA (only if 50 V is wanted; fits worse; no stock).

Not confirmed: TDK FG16 real T dimension (blocked); C315 body width perpendicular to the lead plane beyond the
datasheet maximum (the datasheet gives maxima only). Digi-Key stock of C315C473J3G5TA is 0, so an order from Digi-Key
would not ship now; Mouser has it. Entry creation (`bun run parts source ... --use` for both suppliers) not done, per instructions.
