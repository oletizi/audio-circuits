# h7-seed-stack-power - the owner's verdict on the routed layout

h7 Seed stack plan 4, Task 6 step 2 (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts.md). This file is
separate from `APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval`
recomputes every row of the table below and names each one whose sha256 has changed; `make pcb-fab` refuses on any.
No check advances or infers the words above the table (EVALUATING-DRAWINGS.md section 5).

## Layout candidate 1 (0 vias)

**Shown:** `runs/1/`, the passing candidate with the fewest vias (G371; `runs/selection.json`), from a preview run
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
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-stack/h7-seed-stack-power/model-partition.json | `b317ebd9ec51bf02ee67d023056d7f329967b45bdcc3cfda807d17c7abf141be` |
| kicad-pro | h7-seed-stack-power.kicad_pro | `f6dfe4ee12fdd8f191fd52ff693d0917d33a725f91cb85da64b01171d07b3c4e` |
| kicad-dru | h7-seed-stack-power.kicad_dru | `7437e2e880e2abe938e44cf2618bd85bf1f89a36559eeb862d9bfd614bb392fe` |
| fab-floor | ../layout-criteria/route-fab-floor.txt | `0bbff961421cf183108a2c0fea530aedb20808d549d5cc12258d3f3961c4a8bc` |
| intent | floorplan-intent.json | `d6080686bc2efda6757524daacddcc460d3ff3234b2b85904c96a9d8ee7e55fd` |
| rules | ../layout-criteria/placement-rules.json | `332be333b59a22264d1e0568256ee29de63caf1db68037544ce5fc531b3f404b` |
| policy | ../layout-criteria/placement-policy.json | `a9991d92b581657d09cd302f4a6ab56ef75a7ac9e76488cd2060803b7e093d7e` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.power.anchors+ownerPlaced | `0a98f670d4595528b1370ef22534893280d808e51192b8e42fe4121303a39cd2` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.power.keepouts | `9b12f0fe411e1443c5e5eb738baa7e88caa6bf109c07e2c980a1d8f5c1dcc1b9` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.power.volumes | `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.power.heights | `4c9b124cae13a5707d71b6f17e959a82db5ffaa0e27211bc2b4ad2fe6159b1e9` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.power.bench | `bb1390baa6245ea11dabf63c63e65198dc71a2a84c415ec133729823385ec0dd` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-stack/layout/layout-data.ts LAYOUT_DATA_SOURCE.power.population | `9ac6e3644a30d3b26ea7bf57eda8b483e1a9ce260fcc7941a8fb1ac6be7e0a82` |
| kicad-pcb | runs/1/final/h7-seed-stack-power.kicad_pcb | `0ae73b62081cc6813f6d1242278511fb0255b8f10a6c31d8531c8f219b71abef` |
| run.json | runs/1/run.json | `38e81f816bdd7efc01e183d6ea22fade9e353b342c6255f47cb1d165882cacc5` |
| render:bench-view.png | runs/1/render/bench-view.png | `c1e6eb78591487d882a5eba254ee4ba7a8f2fd0345318f15c5d70ab45cd92e23` |
| render:bench-view.svg | runs/1/render/bench-view.svg | `708b42a51b956b67fea083b5177961b00bf684838c29f22f82c6dff11c402e86` |
| render:both-coppers.svg | runs/1/render/both-coppers.svg | `7d634856d6254b931af81b945c218cc245ed0c0f661158388b66bfe16b9b39df` |
| render:front-copper.svg | runs/1/render/front-copper.svg | `5386f010f6286257eeb31b29727b63637fd2386e1fef074e3451f8986b4b57e9` |
| render:back-copper-pour.svg | runs/1/render/back-copper-pour.svg | `bef2aeb4832086d69bb76b91fc67af59f588969fc2579c0ea749989ebfa8e1eb` |
| render:3d-top.png | runs/1/render/3d-top.png | `3416bc529208b209b1940365798a1f6cf89ce366e5180ea2738314ae69078fcf` |
| render:3d-bottom.png | runs/1/render/3d-bottom.png | `351be694471586f5c28f020f2615f839b15e0f506a0cde21ba405b37d30fffc4` |
