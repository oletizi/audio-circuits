# h7 Seed bench board - the owner's verdict on the routed layout

This file is CR-BENCH-LAYOUT-APPROVAL's record (h7 Seed bench board plan, Task 10 step 4). It is separate from
`APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval` recomputes every
row of the table below and names each one whose sha256 has changed. No check advances or infers the words above the
table (EVALUATING-DRAWINGS.md §5). The 180 x 108 fallback's verdict (G344) is in `LAYOUT-APPROVAL-180-FALLBACK.md`.

## Layout attempt 17 at 165 x 108 mm - the compact revision (2026-12-11)

**Shown:** `runs/17/`, from `make pcb-run SEEDS="11 12 13 14 15 16 17 18"` on the owner-approved compact criteria (G345,
decisions.md CR-BENCH-COMPACT) at the size search's result, 165 x 108. Seeds 11-18 were used because `runs/1`-`runs/8`
hold the 180 x 108 attempts. Attempt 17 passed every check; attempts 11, 12, 13, 14, 15, 16 and 18 did not (each run.json
names its failing checks). Attempt 17 was the only passing attempt, so it was the only one shown. The bench view went out
first, then both coppers, the front copper, the back copper (mirrored), and the 3D top and bottom views. The message
carrying the question held only *"What is your verdict on this layout of the compact bench board?"*

**The owner's words, verbatim:**

> *"looks good to me"*

**Re-approved after the relay rename (2026-12-16, G351).** The relay's footprint moved into the project library
(`Relay_THT:Relay_DPDT_Omron_G6K-2P-Y` became `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`), which changed two bound inputs
and nothing else: three lines of `model-partition.json` (`b5126746...` became `294f1f9d...`) and one key in the heights
table, its value unchanged (`ac8884cc...` became `dc054bd3...`). Every other row, the board and every render shown, was
unchanged, checked by sha256. No drawing was sent. The question, in plain text: *"Does your 2026-12-11 approval of the
compact bench layout still stand now that the relay's footprint library is named `h7_platform` instead of `Relay_THT` in
those two files?"* **The owner's words, verbatim:** *"approved"*. The table below carries the two new sha256s.

**The board's two footprint names, 2026-12-16.** `make pcb-fab` then refused: the board in `runs/17/` still named K1
and K2's footprint `Relay_THT:`, so the heights and schematic-parity checks failed on them. On the owner's permission
for that exact command, those two `(footprint ...)` lines were renamed to `h7_platform:` and nothing else changed
(`diff` shows the two lines); the kicad-pcb row moved from `3942d13a...` to `b6457d62...`. The package rebuilt with every
check passing. Against the package it replaces, every Gerber and both drill files are identical apart from header
lines (generator 10.0.5 became 10.0.9); the IPC-D-356 netlist's 1,164 pad and via records are identical apart from
10.0.9's header, its net-name aliases and an `M` flag on the four mounting holes.

**What it binds:** docs/known-gaps.md G346. The table binds the inputs, the board, the run manifest and each render
shown, as they were when the owner saw them (checked by sha256 against the record taken before sending).

| role | path | sha256 |
| --- | --- | --- |
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-bench/h7-seed-bench/model-partition.json | `294f1f9d21ca2b2aa4cba40163f72ca8647b7d55f05d3402962d04928ba6ff8b` |
| kicad-pro | h7-seed-bench.kicad_pro | `63d5fe4a6fa00b4d91ae504b6895ff826330f2eb4c7856e9dd611b6dd96d03b5` |
| kicad-dru | h7-seed-bench.kicad_dru | `39ef9a32dcaad6effe1c42a7c51c328730f611a915d0a478fa06c5c588bc2097` |
| fab-floor | route-fab-floor.txt | `fa92d3ebba40f71f934b006dbb9dbfeb8ec8814c4091e8f9de6d922b2f1eb0b0` |
| intent | floorplan-intent.json | `f3433b6a510695cfb8c97adb179250b6fd7b0aa6870b19c6670ed2cdd38b2cec` |
| rules | placement-rules.json | `ed449abe369e7e7bc1a9db2fd7bad101b8e7f20478d0423d42cbcfb8a9be3ebc` |
| policy | placement-policy.json | `16e8d0c800bc2e2d762125a9480ecf3c6c04f7fab30c99dfc3f413565fdd1076` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.bench.anchors+ownerPlaced | `5ffeb0a80b6657fcdeaf0e76cc951595f4090dea43f1395dd5b7398a689b5ffd` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.bench.keepouts | `6654de2d544c64441d8611f4efec772f4f56ecac8a2a82a385b906649e74db19` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.volumes | `bba854e6efe40f98226a0922994a60b7024d8d4cd46798f44f1987c523de5899` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.heights | `dc054bd3c36f7f23ef3999ecfa88308925a43538292ec80424880e2511ae6b63` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.bench | `f58f2eebbdb0f84606ceca6a7c2c82b6b69f61d91d923c70d26633e4aa61c436` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.population | `8118b503b2087131689f500ca135d5d10699cb163f682a0e9e056f5c3c5a21ed` |
| kicad-pcb | runs/17/final/h7-seed-bench.kicad_pcb | `b6457d62292fbd26a4671a5e4d733b81b58328c0021175143f0e434b7dc200f8` |
| run.json | runs/17/run.json | `27231539e4ee626ae518efddf79debb8ea796cd9f924061f96313f77b2974bef` |
| render:bench-view.png | runs/17/render/bench-view.png | `18f4bae2966953aa54bbd641cac8585d14636ca8ddc3db7e16e05225c7ef9950` |
| render:both-coppers.svg | runs/17/render/both-coppers.svg | `3d07527394e0fefcc01c040603ecb68ffa8f0f24bac4929f0869e08fa3acd662` |
| render:front-copper.svg | runs/17/render/front-copper.svg | `5d2fdf144a81ddfbd68fda96658190afc92738f3eddd7f91874fb74f711f13d8` |
| render:back-copper-pour.svg | runs/17/render/back-copper-pour.svg | `adf41ffc4d5a4941173e34d3ede98e44ec0ac11fd8841c67317417c208506c2b` |
| render:3d-top.png | runs/17/render/3d-top.png | `24dd281a1a7628076b0d9aca4dcbb1980c42aafbc4a0b7e8a7a2851c5ad82bf7` |
| render:3d-bottom.png | runs/17/render/3d-bottom.png | `ae97039d2411b6acea1a7a16515c116133258126330ef46a15c0ffd717233f43` |
