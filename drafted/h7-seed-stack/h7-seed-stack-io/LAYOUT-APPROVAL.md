# h7-seed-stack-io - the owner's verdict on the routed layout

h7 Seed stack plan 4, Task 6 step 2 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md). This file is
separate from `APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval`
recomputes every row of the table below and names each one whose sha256 has changed; `make pcb-fab` refuses on any.
No check advances or infers the words above the table (EVALUATING-DRAWINGS.md section 5).

## Layout candidate 1 (17 vias)

**Shown:** `runs/1/`, the passing candidate with the fewest vias (G371; `runs/selection.json`), from a preview run
under G366 on the revised criteria, in one message carrying only a verdict question, with its renders. The owner's
verdict is docs/known-gaps.md G379.

**The owner's words, verbatim** (G379):

> *"approved"*

**Bound after G380 (2026-12-22).** These were verdicts on layouts made under criteria he had not yet approved, so no
record was written until he approved them: G380, *"yes to all"*, at the hashes `APPROVAL.md` now carries. The table's
input rows are those hashes.

**What it binds:** the inputs, the board, the run manifest and each render shown, by sha256, built with
`layoutApprovalRows` (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/layout-approvals/rows.ts).

| role | path | sha256 |
| --- | --- | --- |
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-io/model-partition.json | `b06bcd642c696534e5ac12e259f0a118c92215702bcb320027b4833ab4aba1a1` |
| kicad-pro | h7-seed-stack-io.kicad_pro | `eb90ca96e260eab9f73eaff082bb01463932296055728ed6a89c6e4f26db03fc` |
| kicad-dru | h7-seed-stack-io.kicad_dru | `bc1698392be07a2b06ca823760565fbfaf933887a96d25af9a06a753e4611cbe` |
| fab-floor | ../layout-criteria/route-fab-floor.txt | `0bbff961421cf183108a2c0fea530aedb20808d549d5cc12258d3f3961c4a8bc` |
| intent | floorplan-intent.json | `47ab18c0a86858dc33d48a7192e4f215f6ab8e8ba65289f063bf259c5b0b7000` |
| rules | ../layout-criteria/placement-rules.json | `332be333b59a22264d1e0568256ee29de63caf1db68037544ce5fc531b3f404b` |
| policy | ../layout-criteria/placement-policy.json | `a9991d92b581657d09cd302f4a6ab56ef75a7ac9e76488cd2060803b7e093d7e` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.io.anchors+ownerPlaced | `0a98f670d4595528b1370ef22534893280d808e51192b8e42fe4121303a39cd2` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.io.keepouts | `9b12f0fe411e1443c5e5eb738baa7e88caa6bf109c07e2c980a1d8f5c1dcc1b9` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.io.volumes | `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.io.heights | `e55ddef61a08f500fccb8d00e42c7ba36282148370debdbac955eab754955f08` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.io.bench | `8c58408697cf50d712cf4b371d99f7c1147123c46252947dd0d92aaefbcd82ef` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.io.population | `9ac6e3644a30d3b26ea7bf57eda8b483e1a9ce260fcc7941a8fb1ac6be7e0a82` |
| kicad-pcb | runs/1/final/h7-seed-stack-io.kicad_pcb | `a747088af064d3be653bdf59c0522a840276419f753ff5524f2f10ba02f169fd` |
| run.json | runs/1/run.json | `9bb234a752ee227ddb58f04b131e4ece8ad4de8480cfbcc709cd4e177343b4d3` |
| render:bench-view.png | runs/1/render/bench-view.png | `0f827b1a6c58a52171f99dd3a56f44fbc8557f75c8bd7190c27f9c22810e3d6d` |
| render:bench-view.svg | runs/1/render/bench-view.svg | `7ddfb19979a2fedc960537462fce09521fd1462dad82a5405b97d2b75168e049` |
| render:both-coppers.svg | runs/1/render/both-coppers.svg | `b92e51537dbf7a2e2356da14626f2903276341ad99d05e87b2ddaf7881e55853` |
| render:front-copper.svg | runs/1/render/front-copper.svg | `0bc799ae67223720c2dcdabbb385e7fc2f96da99167aa7febc8c260fffc59515` |
| render:back-copper-pour.svg | runs/1/render/back-copper-pour.svg | `7f86c5cfa7df1d344bc3e24c3465a2f96cae18ce212468fe74ebd6b7a476d99f` |
| render:3d-top.png | runs/1/render/3d-top.png | `4d8375f922a5034b3a61093b1bb8df62ef47d7e3ec5c0e8761ecae0640f1560d` |
| render:3d-bottom.png | runs/1/render/3d-bottom.png | `05d3258a4736f36f19b425455e814533468064d4c19f0ee63ee6aedcf3ea263c` |
