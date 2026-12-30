# h7-seed-stack-audio-in - the owner's verdict on the routed layout

h7 Seed stack plan 4, Task 6 step 2 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md). This file is
separate from `APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval`
recomputes every row of the table below and names each one whose sha256 has changed; `make pcb-fab` refuses on any.
No check advances or infers the words above the table (EVALUATING-DRAWINGS.md section 5).

## Layout candidate 8 (3 vias)

**Shown:** on 2026-12-18 (G372), a run of the same seed under the G369-G371 revision, kept as `runs/8/shown-g372/`
(its run.json, its final board and the renders shown), in one message carrying only a verdict question. On 2026-12-19
(G377) the board was re-run under the G369-G376 revision as `runs/8/`; its placement and copper equal the G372 copy's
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
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-audio-in/model-partition.json | `091411932d517789b5e15f3ec915e399bcfd0a6d0f0b0b408c89d736ff8ed01c` |
| kicad-pro | h7-seed-stack-audio-in.kicad_pro | `9edebb1c51ff3a4baa404c1b905e9ad5d8ca6f6c48a9e8d7405c5734d19c6bc7` |
| kicad-dru | h7-seed-stack-audio-in.kicad_dru | `3bc5f2c459db0d69887d2bde90e4443b07b0dc03da598eefab38b2671375e3e7` |
| fab-floor | ../layout-criteria/route-fab-floor.txt | `0bbff961421cf183108a2c0fea530aedb20808d549d5cc12258d3f3961c4a8bc` |
| intent | floorplan-intent.json | `e85729de0b0e1bcd7b8aaa1cd094b457e179927753ec3ea6e091477b1b52eeb6` |
| rules | ../layout-criteria/placement-rules.json | `332be333b59a22264d1e0568256ee29de63caf1db68037544ce5fc531b3f404b` |
| policy | ../layout-criteria/placement-policy.json | `a9991d92b581657d09cd302f4a6ab56ef75a7ac9e76488cd2060803b7e093d7e` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.audio_in.anchors+ownerPlaced | `0a98f670d4595528b1370ef22534893280d808e51192b8e42fe4121303a39cd2` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.audio_in.keepouts | `9b12f0fe411e1443c5e5eb738baa7e88caa6bf109c07e2c980a1d8f5c1dcc1b9` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_in.volumes | `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_in.heights | `98986ccddb6f31a7060f91cce463fef0b9f9dd8972df0ce6dcae2a5d1ebd297a` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_in.bench | `a5ebee436c5d1e3a5bf9176b11bd7f173ad971fb17737c5a9973ed3fb9333aed` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_in.population | `d2e689202211d0aed80340c64258347e4a7c730e41dda47651fa82688fa8de49` |
| kicad-pcb | runs/8/final/h7-seed-stack-audio-in.kicad_pcb | `4d0d7c38ba73f0db57446de21eb26f5d044bd9527f1b5736125acd1a988fe41a` |
| run.json | runs/8/run.json | `182da9c355ad07f2c751c4adcad79dcf5e1dc7a576479af6dca768935572eeb8` |
| render:bench-view.png | runs/8/shown-g372/render/bench-view.png | `feb9ee3bbd75782c8958cf54693e573eb92621521f755fe67781bceb19a2d1c4` |
| render:bench-view.svg | runs/8/shown-g372/render/bench-view.svg | `768ee5dd41192635485c3e1848111d6b047f8f9483d1b8d3e7dc900c77eb1bdd` |
| render:both-coppers.svg | runs/8/shown-g372/render/both-coppers.svg | `171269e70dab13bb28c7acdd26c8d0fcfcedb1bafc3bb36e2834b1f19ca1076d` |
| render:front-copper.svg | runs/8/shown-g372/render/front-copper.svg | `2cc5e2f5e598e6c87af502319ca84c2e7dee8b4e01dfbb52ac23d761ce5bd39c` |
| render:back-copper-pour.svg | runs/8/shown-g372/render/back-copper-pour.svg | `2acf98b4c28297d5b1c5bbe75e4f652d8cee23abe0cc6d705fdb8eea90e6833f` |
| render:3d-top.png | runs/8/shown-g372/render/3d-top.png | `86b72b29027ae176d38addada335d733a027a9fe6ba94d8b65b8cbb52afa46ae` |
| render:3d-bottom.png | runs/8/shown-g372/render/3d-bottom.png | `d5e52c008402390e2d744a0fa2584106e63af6e7325fc40ffd820ec3eb55c435` |
