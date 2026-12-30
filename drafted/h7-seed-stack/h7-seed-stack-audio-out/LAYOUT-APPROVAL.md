# h7-seed-stack-audio-out - the owner's verdict on the routed layout

h7 Seed stack plan 4, Task 6 step 2 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md). This file is
separate from `APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval`
recomputes every row of the table below and names each one whose sha256 has changed; `make pcb-fab` refuses on any.
No check advances or infers the words above the table (EVALUATING-DRAWINGS.md section 5).

## Layout candidate 6 (2 vias)

**Shown:** on 2026-12-18 (G372), a run of the same seed under the G369-G371 revision, kept as `runs/6/shown-g372/`
(its run.json, its final board and the renders shown), in one message carrying only a verdict question. On 2026-12-19
(G377) the board was re-run under the G369-G376 revision as `runs/6/`; its placement and copper equal the G372 copy's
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
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-audio-out/model-partition.json | `4c36f6a336d9d26c41b62a1ceae2423645cedea7cd5bfcc7aa7a20ae122754f3` |
| kicad-pro | h7-seed-stack-audio-out.kicad_pro | `787ff91d7d366b7b81be538ccca321cef23d33a886c6de4884994452cb30754b` |
| kicad-dru | h7-seed-stack-audio-out.kicad_dru | `3bc5f2c459db0d69887d2bde90e4443b07b0dc03da598eefab38b2671375e3e7` |
| fab-floor | ../layout-criteria/route-fab-floor.txt | `0bbff961421cf183108a2c0fea530aedb20808d549d5cc12258d3f3961c4a8bc` |
| intent | floorplan-intent.json | `738554ad0e935cef186059fa2344b763c9611cf33e33bd1db78bb43721d75a89` |
| rules | ../layout-criteria/placement-rules.json | `332be333b59a22264d1e0568256ee29de63caf1db68037544ce5fc531b3f404b` |
| policy | ../layout-criteria/placement-policy.json | `a9991d92b581657d09cd302f4a6ab56ef75a7ac9e76488cd2060803b7e093d7e` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.audio_out.anchors+ownerPlaced | `0a98f670d4595528b1370ef22534893280d808e51192b8e42fe4121303a39cd2` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.audio_out.keepouts | `9b12f0fe411e1443c5e5eb738baa7e88caa6bf109c07e2c980a1d8f5c1dcc1b9` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_out.volumes | `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_out.heights | `aaebb86ad803be1324a6605c9d97a19ee8f04b632e352c4f12b00ef47123c1a0` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_out.bench | `723d7ba4ab8c2b730594793c42b1bedc5726a7050156ba42602c361080beb743` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.audio_out.population | `45dc47061a5e39feda935c7a3e71e7594569ecfb9588e389898ad4f0ebb1701f` |
| kicad-pcb | runs/6/final/h7-seed-stack-audio-out.kicad_pcb | `d8c4eb939aaac390c68956a8c7ab52f28051dce4756581fc6e5c550d3716782e` |
| run.json | runs/6/run.json | `14343566bb2a4530088627cb171ef2115b200a0dc457bcf2f843b35c99a402fb` |
| render:bench-view.png | runs/6/shown-g372/render/bench-view.png | `d1d04ce492e30198f6eee6079e326eb082d84979ba69e38be3d7a544a2e926d7` |
| render:bench-view.svg | runs/6/shown-g372/render/bench-view.svg | `040e16ac4a65f53d40107519959d1881442912c2e4923c4d22390bc22235215b` |
| render:both-coppers.svg | runs/6/shown-g372/render/both-coppers.svg | `00f263e43d1de10cb32f213f48ed61520cd2776e1979223390ef9db173a9d6fc` |
| render:front-copper.svg | runs/6/shown-g372/render/front-copper.svg | `5b95fc693187e85482d9ee267788b0e7732cc0bc5b2d55e4253f03835a9500a5` |
| render:back-copper-pour.svg | runs/6/shown-g372/render/back-copper-pour.svg | `9434ca86648bd8e923af85ad440901ae3c2e98c94aff8b3a974e48d259a72524` |
| render:3d-top.png | runs/6/shown-g372/render/3d-top.png | `9cdb8416eac6dfc3f88de8a7d851013dc7f966b45b165c2c071a7d6712e8e122` |
| render:3d-bottom.png | runs/6/shown-g372/render/3d-bottom.png | `0194a1445ec50a6788cda42f6ccd26f67cf3ad52826b61929401beaec13871e3` |
