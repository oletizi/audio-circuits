G403 second-pass research: board h7-seed-stack-seed

Result: no entry added, no catalog change. The one bought line is "searched, none cheaper".

Per-line table
- connector 801-43-020-10-012000 PinSocket_1x20 [envelope:801-43-020-10-012000+alt], qty 2 (seed_j_seed_a and _b). Candidates now (catalog, from the existing entries): Samtec SSW-120-01-T-S (Mouser and Digi-Key), Preci-Dip 801-87-020-10-012101, Mill-Max 801-47 (both sites), Mill-Max 801-43 (Mouser only). Before and after are the same. Cheapest at 100: Mouser 1.81 and Digi-Key 1.8103 (Samtec SSW-120-01-T-S; bom.json already picks it, Mouser, by rule). Result: searched, none cheaper.
- The two bus sockets ESQ-114-14-G-D and ESQ-132-14-G-D are under bom.json `excluded` (owner orders them), so not researched.

Searched, and why nothing is cheaper and qualifying
The envelope floor on accepts-square-lead-mm is 0.635 now (commit 519b3063). A part qualifies only with a stated accepted-lead figure. The parts cheaper than 1.81 at 100 all state none:
- Same Sky SSK02-FPH-254-A20 (0.459 at both sites): only the 0.64 tail is stated (first pass).
- Sullins PPPC201LFBN-RC (Digi-Key 0.858 at 100) and PPTC201LFBN-RC (Digi-Key S7018-ND, 0.8245 at 100, not Mouser-listed): this pass re-read the family data sheet (Female_Headers.100_DS.pdf); it gives no mating-pin size, only insulation height 8.51 mm and tail 3.20 mm from the supplier data.
- Wurth 61302011821 (0.78/0.74): no accepted lead stated (first pass). Wurth 61301611821 is a 16-position part, not this line.
- Amphenol 10129378-920003BLF (0.766) and Harwin M20 parts: male headers or housings, or not 20-way sockets; Harwin M20-7822046 (2.51 at 1) and M20-7832046 (4.13) are dearer than 1.81 anyway.
- Samtec variants, each dearer at 100 than the picked part: SSQ-120-01-T-S 1.84 Mouser / 1.8474 Digi-Key; SSQ-120-03-T-S 2.00 / 2.022; SSW-120-03-T-S 2.48; SSW-120-02-T-S 2.13 (0 stock at both); SSQ-120-02-T-S 3.05 (0 stock at Mouser). Not written, since none beats the Samtec already in the catalog.
- Samtec CES-120 series (2.32 and up), Molex 90147-1120 (5.31), TE 2-826646-0 / 2-826629-0 (3.56 / 2.74 at 300): dearer.
- Mouser's keyword search for female 1x20 strips returns mostly unrelated headers, and the Digi-Key keyword search returned few matches; the cheap Digi-Key hits were the Same Sky, Marutsuelec (Marketplace seller, 0.91, no lead stated) and Wurth lines above.

Entries added or completed: none.

Different-device candidates: none. This board has no audio-path positions. The cheaper non-audio sockets (Same Sky 0.459, Sullins 0.82-0.86, Wurth 0.74-0.78) are different devices from the envelope's 801-43; they would qualify only if their data sheets stated an accepted lead of at least 0.635 mm. None does. If the owner wants one, he would have to accept a part whose lead fit rests on the tail width, which the check does not allow; that is for the owner to decide, and I have not written them.

Values not found stated: accepts-square-lead-mm for Same Sky SSK02-FPH-254-A20, Sullins PPPC201LFBN-RC and PPTC201LFBN-RC, Wurth 61302011821, Marutsuelec 21601X20GSE.

Height: the Samtec pick is 8.51 mm against the fitted Mill-Max 4.191 mm; recorded in its entry. The Seed board is rearmost and has no height bound.

Checks: `bun test tests/bom` run after (no catalog changes were made). Not reached: nothing. Supplier calls used: roughly 20 searches and lookups at Mouser and Digi-Key; no cap was hit (one Mouser lookup, SSW-120-01-G-S, failed with a network error and is not needed).
