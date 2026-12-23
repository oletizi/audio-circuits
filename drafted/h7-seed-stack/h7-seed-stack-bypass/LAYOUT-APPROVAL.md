# h7-seed-stack-bypass - the owner's verdict on the routed layout

h7 Seed stack plan 4, Task 6 step 2 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md). This file is
separate from `APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval`
recomputes every row of the table below and names each one whose sha256 has changed; `make pcb-fab` refuses on any.
No check advances or infers the words above the table (EVALUATING-DRAWINGS.md section 5).

## Layout candidate 1 (0 vias)

**Shown:** on 2026-12-18 (G372), a run of the same seed under the G369-G371 revision, kept as `runs/1/shown-g372/`
(its run.json, its final board and the renders shown), in one message carrying only a verdict question. On 2026-12-19
(G377) the board was re-run under the G369-G376 revision as `runs/1/`; its placement and copper equal the G372 copy's
(the two final boards' sorted line sets are identical with UUIDs ignored, re-checked 2026-12-22 on the committed files),
so it was not re-shown and the G372 verdict carries. The table binds the G377 run's board and run.json, and the G372
renders he looked at.

**The owner's words, verbatim** (G372, carried by G377):

> *"All the boards except the seed board look good. I think 33 vias on the seed board is excessive."*

**Bound after G380 (2026-12-22).** These were verdicts on layouts made under criteria he had not yet approved, so no
record was written until he approved them: G380, *"yes to all"*, at the hashes `APPROVAL.md` now carries. The table's
input rows are those hashes.

**One input differs from what the run recorded.** This run was made on the shared policy at `833718d1...`; the policy he
approved in G380 is `a9991d92...`, which adds only io's G378 entries and the texts that name them. This board's route
flags are the same under both (its run.json `routeFlags`: `--via-cost 1500`, no whole-board flags), and he was told so
before G380. The table binds the approved policy.

**What it binds:** the inputs, the board, the run manifest and each render shown, by sha256, built with
`layoutApprovalRows` (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/layout-approvals/rows.ts).

| role | path | sha256 |
| --- | --- | --- |
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-bypass/model-partition.json | `3f91487fd873141006ab291de7a61d4be69223d65763d2efa2b4b58483a17c25` |
| kicad-pro | h7-seed-stack-bypass.kicad_pro | `407ae2dc68c74df61e9b567ffa77c48dc22c01247f025a9986e5272ac7c34802` |
| kicad-dru | h7-seed-stack-bypass.kicad_dru | `d303b9bea2593e38d690d745555c888333e6877620263bd6f5d8b4b20a9cf2c3` |
| fab-floor | ../layout-criteria/route-fab-floor.txt | `0bbff961421cf183108a2c0fea530aedb20808d549d5cc12258d3f3961c4a8bc` |
| intent | floorplan-intent.json | `7e5de1f24610aa54fde0cf30ac044b014ca30a9a6bba68358239a5a02aac6e19` |
| rules | ../layout-criteria/placement-rules.json | `332be333b59a22264d1e0568256ee29de63caf1db68037544ce5fc531b3f404b` |
| policy | ../layout-criteria/placement-policy.json | `a9991d92b581657d09cd302f4a6ab56ef75a7ac9e76488cd2060803b7e093d7e` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.bypass.anchors+ownerPlaced | `0a98f670d4595528b1370ef22534893280d808e51192b8e42fe4121303a39cd2` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.bypass.keepouts | `9b12f0fe411e1443c5e5eb738baa7e88caa6bf109c07e2c980a1d8f5c1dcc1b9` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.bypass.volumes | `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.bypass.heights | `957455e3025d4b21a6de923cffcb70e7433ae5b6d75319df8b80df8a1378a0a9` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.bypass.bench | `81310e9e9c18759123fbc5a8de642d55d7831dca1d31b7fece0f2671bac56325` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.bypass.population | `9ac6e3644a30d3b26ea7bf57eda8b483e1a9ce260fcc7941a8fb1ac6be7e0a82` |
| kicad-pcb | runs/1/final/h7-seed-stack-bypass.kicad_pcb | `d74af4ab313024ae8605d5e31a559ea8266191c01f51cf1b05ffe9c75bfaf9c0` |
| run.json | runs/1/run.json | `3ac7212583a34e909f57ea38c36d443ca64aa4245475942cedb6b0556ba905fb` |
| render:bench-view.png | runs/1/shown-g372/render/bench-view.png | `59a77825f55b4c992011af9c792975baa0ea96d40a587bd0d060ebcda1cf43ac` |
| render:bench-view.svg | runs/1/shown-g372/render/bench-view.svg | `dbc088d945166e9dbc5ddb1e9057b07d2e79395e991eb7babe66b4315a583c34` |
| render:both-coppers.svg | runs/1/shown-g372/render/both-coppers.svg | `007e3e13ade987dd92c8bfd02251848506054e85d69ac83f18a4189830f86729` |
| render:front-copper.svg | runs/1/shown-g372/render/front-copper.svg | `473665c441b6dd0811bdb0b37eea0beba6463c130c627cfb8ca3810bf2d8b594` |
| render:back-copper-pour.svg | runs/1/shown-g372/render/back-copper-pour.svg | `b4a9604a4ab7fbfd2ece8d7328935d1c2e7adde307300f424ff076b10c838d72` |
| render:3d-top.png | runs/1/shown-g372/render/3d-top.png | `d10cf9eaa26f78b36a0328245e21e6b6515ec1f9a7b9c11929c329c3eeeeab89` |
| render:3d-bottom.png | runs/1/shown-g372/render/3d-bottom.png | `4eb2c0b25bd18afb3da034b5345ac718c3fd4846b96d84b12bdecd8377efc8b1` |
