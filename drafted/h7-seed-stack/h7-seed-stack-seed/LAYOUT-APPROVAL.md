# h7-seed-stack-seed - the owner's verdict on the routed layout

h7 Seed stack plan 4, Task 6 step 2 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md). This file is
separate from `APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval`
recomputes every row of the table below and names each one whose sha256 has changed; `make pcb-fab` refuses on any.
No check advances or infers the words above the table (EVALUATING-DRAWINGS.md section 5).

## Layout candidate 6 (10 vias)

**Shown:** `runs/6/`, the passing candidate with the fewest vias (G371; `runs/selection.json`), from a preview run
under G366 on the revised criteria, in one message carrying only a verdict question, with its renders. The owner's
verdict is docs/known-gaps.md G377.

**The owner's words, verbatim** (G377):

> *"all the boards except the io board look fine. I want to try the stricter via settings on the io board to see if we can reduce the via count"*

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
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-seed/model-partition.json | `9545860dfa886024412788e521ceb03c67e3549819b7508ec0536e3cb8c8d3f0` |
| kicad-pro | h7-seed-stack-seed.kicad_pro | `704d90b68d51d274e9c0eafcc961519fa964c1396f4e2393d0896c0d8da5a2fe` |
| kicad-dru | h7-seed-stack-seed.kicad_dru | `3bc5f2c459db0d69887d2bde90e4443b07b0dc03da598eefab38b2671375e3e7` |
| fab-floor | ../layout-criteria/route-fab-floor.txt | `0bbff961421cf183108a2c0fea530aedb20808d549d5cc12258d3f3961c4a8bc` |
| intent | floorplan-intent.json | `204781140eb18791a593af2ddc4ef9a3e20f12a20a9d3dc91008caf55169de55` |
| rules | ../layout-criteria/placement-rules.json | `332be333b59a22264d1e0568256ee29de63caf1db68037544ce5fc531b3f404b` |
| policy | ../layout-criteria/placement-policy.json | `a9991d92b581657d09cd302f4a6ab56ef75a7ac9e76488cd2060803b7e093d7e` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.seed.anchors+ownerPlaced | `ea9f44b71774d9af93097b26f8d42e5f634f41603058e8d8c1d1ae7aa37ec434` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.seed.keepouts | `9b12f0fe411e1443c5e5eb738baa7e88caa6bf109c07e2c980a1d8f5c1dcc1b9` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.seed.volumes | `e4d66283c33029b229513e8c1a45350e293afc330bc681bf7467d3b176162165` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.seed.heights | `55a3a25663a6770c3918770975905464551d0ba2fea0fa5caac631a9c822514b` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.seed.bench | `a2ec62ec6379d30e9928d793b222daf566acd947e13b80ef5c407d32cfbf0921` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.seed.population | `9ac6e3644a30d3b26ea7bf57eda8b483e1a9ce260fcc7941a8fb1ac6be7e0a82` |
| kicad-pcb | runs/6/final/h7-seed-stack-seed.kicad_pcb | `76a0909a4579607160b476601fd6441449c26ac3c0e999099e4d082c0619ea98` |
| run.json | runs/6/run.json | `8b7a0f2e2c4def2c4c9af0220bd9e77aa488abe1f21400d9b706efeff4aa4213` |
| render:bench-view.png | runs/6/render/bench-view.png | `3da28373f560dfe687ebc9765348953ee12ca93d44d389f50e1e6b17f76845fe` |
| render:bench-view.svg | runs/6/render/bench-view.svg | `c623c5bf92e36fa40bc110a13beba7d96814e73170d4bc83c41d27b89236c7e8` |
| render:both-coppers.svg | runs/6/render/both-coppers.svg | `a2752b04751f9a23e1f76e1eacba1e6a18b26d88315ca2d4329543cb371afecd` |
| render:front-copper.svg | runs/6/render/front-copper.svg | `ea5f8a82c24118d4cd43b1a8ae2f09a9e6eaec687dbd180241a1a5b785472844` |
| render:back-copper-pour.svg | runs/6/render/back-copper-pour.svg | `44e2c76d02f33a970f4a1bdc2164163e0e7bbf097fd53a6565e7d15b43a39d00` |
| render:3d-top.png | runs/6/render/3d-top.png | `e973c8470e755ef39dc69e321840d950709a7d89ec9adb259b8d076fd393f907` |
| render:3d-bottom.png | runs/6/render/3d-bottom.png | `9474eede479820507cdb82f0f35303b1847df50d57864fce5a644fe16a5c53d1` |
