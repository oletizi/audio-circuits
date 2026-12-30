Task 10b report: board h7-seed-stack-seed

Commit 4c9cbc1f (pushed): adds parts/socket-strip-1x20-mill-max-801-47-020.json; completes parts/socket-strip-1x20-mill-max-801-43-020.json; one lesson in docs/parts/sourcing-notes.md. Freeze guards both exit 0. `bun test tests/bom tests/suppliers` 579 pass, typecheck clean, loadCatalog loads.

Derivation script: scratchpad/seed-lines.ts (the board's declaredRequirements + deriveRequiredNeeds + candidatesFor).

Per-line table (candidates at Mouser / Digi-Key; before -> after)
- connector 801-43-020-10-012000 PinSocket_1x20 [envelope:801-43-020-10-012000+alt], qty 2 (seed_j_seed_a and _b share one line): Mouser 1 -> 2, Digi-Key 0 -> 1. Cheapest at 100: Mouser 2.88 (801-47), Digi-Key 2.7615 (801-47). Fitted 801-43 is 5.54 at Mouser only.
- connector ESQ-114-14-G-D PinSocket_2x14 and ESQ-132-14-G-D PinSocket_2x32 (the bus sockets): 0 -> 0 at both. bom.json lists both under `excluded` (the owner orders the Seed modules and bus headers himself), so I did not research them.

Entries
- socket-strip-1x20-mill-max-801-47-020 (new): Mill-Max 801-47-020-10-012000, tier 2 (device differs from the envelope's 801-43-...). Parameters pitch-mm 2.54, pins 20, rows 1, accepts-square-lead-mm 0.64, body-height-mm 4.191, each with param: evidence. Same body as the fitted part: above-board height 4.191, only the plating code differs (47 gold-flash clip vs 43).
  - Mouser 575-8014702010012000: 2.88 at 100 (3.76 at 1). Status active / normally-stocked (455 in stock).
  - Digi-Key ED11223-ND (tube): 2.7615 at 100 (3.82 at 1). Status active / normally-stocked.
  - accepts-square-lead-mm evidence: Mill-Max catalogue, FIG. 4 page "801-XX-0__-10-012000" (PDF page 98 of the Digi-Key copy): "Receptacles accept 0,76 diameter and 0,64 square pins". The part's own data sheet says "Accepting Lead Range .025"-.037" (0,635-0,940mm)". The catalogue statement is series-wide (XX = plating code), so it covers the 47 part; the part sheet gives only the diameter range.
- socket-strip-1x20-mill-max-801-43-020 (the fitted part, completed): added accepts-square-lead-mm 0.64 and body-height-mm 4.191 with evidence (Mill-Max data sheet read 2026-12-27, catalogue p.98). Source status unchanged: Mouser only, active / normally-stocked (35 in stock, 5.54 at 100). Digi-Key lists it at 0 stock with no price, so no Digi-Key source.
- No audio-path positions on this board, so no different-device check is needed.

Rejected seen
- Same Sky SSK02-FPH-254-A20 (0.459 at 100 at both sites, in stock, 8.50 mm tall): datasheet states only the 0.64 mm tail width (drawing), no accepted lead.
- Sullins PPPC201LFBN-RC (Digi-Key 0.858) and PPPC201LFBN (0 stock): datasheet states only the 0.75 x 0.40 tail, no accepted lead. Also 8.5 mm tall.
- Wurth 61302011821 WR-PHD (0.782 / 0.743 at 100): datasheet states no accepted lead (0.74 is the tail). 8.5 mm tall.
- Preci-Dip 801-87-020-10-012101 (2.26 Mouser / 2.11 Digi-Key at 100): datasheet states "Mating pin 0.70 to 0.90 mm, 0.635 mm square". 0.635 is under the envelope's 0.64 floor, so it misfits (see concern 1). Not written.
- Samtec SSW-120-01-T-S (1.81 at 100): datasheet states ".025" SQ POST SOCKET" (0.635 mm), the same issue, and its insulator is 8.51 mm tall. Not written.
- Preci-Dip 310-87-120-41-001101: mating pin 0.40-0.56 mm, cannot take the Seed's pins.
- Mill-Max 803-47-020-10-002000: 2 rows. 801-47-020-10-002000 (short insulator): 0 stock at both sites.
- Harwin M20-9992045, Amphenol 10129378-920003BLF, Preci-Dip 892-70-...: male headers, not sockets. Oupiin 2041/2044-1X20G00SA: 0 stock at Digi-Key, no Mouser listing, no datasheet read. Marutsuelec 21601X20GSE: Marketplace seller (the tool refuses it), no lead stated.

Specs I could not confirm
- accepts-square-lead-mm for Same Sky, Sullins PPPC, Wurth 61302011821, Oupiin and Marutsuelec: no accepted-lead figure in any document I could read. Left unwritten.

Concerns for the controller
1. The envelope's floor (accepts-square-lead-mm min 0.64) is a rounding of the Seed's actual pin, which is 0.025 in = 0.635 mm. Preci-Dip's "0.635 mm square" and Samtec's ".025 in" socket do cover that pin but fail the floor. If the floor were 0.635 (the requirements are not mine to edit), Preci-Dip 801-87-020-10-012101 (2.26 / 2.11) and Samtec SSW-120-01-T-S (1.81) would become candidates, though neither is cheaper than the 0.46 to 0.86 parts that state no lead. A candidate is not worth much here beyond the Mill-Max pair, because only Mill-Max states a figure that clears 0.64.
2. Saving: 801-47 at 2.88 vs 5.54 (Mouser, 100), and the owner's last order paid 21.57 for the 801-43.
3. Height: the 801-47 equals the fitted 4.191 mm, so the HEIGHT rule is met.
