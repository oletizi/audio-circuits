# h7 Seed bench board - the owner's verdict on the routed layout (the 180 x 108 fallback)

**Moved from `LAYOUT-APPROVAL.md` on 2026-12-11** when the owner gave their verdict on the compact layout (165 x 108,
docs/known-gaps.md G346). `readLayoutApproval` holds one table per file, and the plan names `LAYOUT-APPROVAL.md` as the
record of the layout for fabrication, so that file now carries the compact verdict and this one carries the fallback's
verdict, unchanged below this paragraph. docs/known-gaps.md G344 names this record by its old path.

This file was CR-BENCH-LAYOUT-APPROVAL's record (h7 Seed bench board plan, Task 10 step 4). It is separate from
`APPROVAL.md`, which approves the criteria. `tools/pcb/layout-approval.ts` `verifyLayoutApproval` recomputes every
row of the table below and names each one whose sha256 has changed. No check advances or infers the words above the
table (EVALUATING-DRAWINGS.md §5).

## Layout attempt 1 at 180 x 108 mm - kept as the fallback (2026-12-11)

**Shown:** `runs/1/`, the size search's result (180 x 108, CR-BENCH-OUTLINE-SEARCH), from `make pcb-run SEEDS="1 2 3 4 5 6 7 8"`.
Attempts 1, 3, 4, 5 and 8 passed every check; 2, 6 and 7 did not. The bench view went out first, then both coppers,
the front copper, the back copper (mirrored), and the 3D top and bottom views. The message carrying them held only
the question *"What is your verdict on this layout of the bench board?"* Attempt 1 was the only one shown; attempts 3,
4, 5 and 8 were not shown before the owner answered.

**The owner's words, verbatim:**

> *"It looks fine. There's definitely room to reduce the size. the headers on the left of the board can be rotated 90
> degrees to take up less room. there's also a fairly large vertical gap in the middle of the board that can probably
> be collapsed. We should keep this layout in our back pocket while we try to make a more compact revision"*

**What it binds:** this layout is the fallback (docs/known-gaps.md G344). It is not yet the layout that goes to
fabrication: the owner asked for a more compact revision to be tried first. The table binds the inputs, the board,
the run manifest and each render shown, as they were when the owner saw them.

| role | path | sha256 |
| --- | --- | --- |
| model-partition | /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-seed-bench/h7-seed-bench/model-partition.json | `b5126746e3703f7874333a931b5b6537ab97ea011e61b04f603935e1ca03e1ba` |
| kicad-pro | h7-seed-bench.kicad_pro | `63d5fe4a6fa00b4d91ae504b6895ff826330f2eb4c7856e9dd611b6dd96d03b5` |
| kicad-dru | h7-seed-bench.kicad_dru | `39ef9a32dcaad6effe1c42a7c51c328730f611a915d0a478fa06c5c588bc2097` |
| fab-floor | route-fab-floor.txt | `fa92d3ebba40f71f934b006dbb9dbfeb8ec8814c4091e8f9de6d922b2f1eb0b0` |
| intent | floorplan-intent.json | `4c0335bb85be649c1e3f0fe551d2c48ff6e27f085e3924e77798a226e921194f` |
| rules | placement-rules.json | `83b2e017ba3c449be9f3e81f6e791ca9e5e5c96fb1a2cf10e3e55efabfb2b4e1` |
| policy | placement-policy.json | `16e8d0c800bc2e2d762125a9480ecf3c6c04f7fab30c99dfc3f413565fdd1076` |
| anchors | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.bench.anchors+ownerPlaced | `1a841a428cac6a21c037da2726032eb83aa6051457ebdd872a35a5138b538c3c` |
| keepouts | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/board-geometry.ts BOARD_GEOMETRY_SOURCE.bench.keepouts | `e71a65887c98842b44275492f868a5942f3c5112c1a1349406e872655b52af74` |
| volumes | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.volumes | `a42e24406acd69caafe545851f90f64e6ad6b16dc173dbf347a7382e91e53880` |
| heights | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.heights | `ac8884ccf8a33b49b51dabcae1c924f44680f0ab481808e2a9f94e6979d5677b` |
| bench-frame | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.bench | `f58f2eebbdb0f84606ceca6a7c2c82b6b69f61d91d923c70d26633e4aa61c436` |
| population | /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/layout-data.ts LAYOUT_DATA_SOURCE.bench.population | `8118b503b2087131689f500ca135d5d10699cb163f682a0e9e056f5c3c5a21ed` |
| kicad-pcb | runs/1/final/h7-seed-bench.kicad_pcb | `2c73e2f9a54442e0f788981546e3fe0ff5ca046f213f83a5e97baac750ef7776` |
| run.json | runs/1/run.json | `3a14f4c9a8a2843e931e07ff5f04a090b128f2e6afabb2c52a05f87e00e115c1` |
| render:bench-view.png | runs/1/render/bench-view.png | `9de0748d3aacaf42f7bc15a5802a04a0c5d8cdd25e7543284cdb8b5db6ad5169` |
| render:both-coppers.svg | runs/1/render/both-coppers.svg | `623fc0f627987a97e2e7dc48ee36dfefe57ccdf8f8ed256e3d7a7c4b2ea4688c` |
| render:front-copper.svg | runs/1/render/front-copper.svg | `523c79cee785e7cbaa603db713fe859ee822740f723d14ceafb941bfa7fe40e4` |
| render:back-copper-pour.svg | runs/1/render/back-copper-pour.svg | `97412c28dcb02ecab68b0ff08a956fb63c080c5cb22228686ca30a13e47df744` |
| render:3d-top.png | runs/1/render/3d-top.png | `79fa8443a39bd702e5a8dedb1116bfd0dd25b51b9cc126e5d5fae8d8fde17645` |
| render:3d-bottom.png | runs/1/render/3d-bottom.png | `19931e4d2ae430de5d0d3d1786db5b57b0eb22e8d093373708d4329557ea9d94` |

**The inputs this layout was run on are no longer the files on disk (2026-12-11).** The owner's compact criteria (G345)
were promoted into `floorplan-intent.json` and `placement-rules.json` (commit dc4fb4b3; APPROVAL.md, the "Promoted"
paragraph), and `OUTLINE_SIZE` became the provisional 165 x 108 with the committed board rewritten at that size (commit
634bfa61; decisions.md R37h). The intent and rules this layout was run on are at git commit 1b50009c, and so is the
outline every size-dependent row above was computed at (180 x 108). `verifyLayoutApproval` on the current tree therefore
names five rows as differing: `intent` and `rules` (the promotion), and `anchors`, `keepouts` and `volumes` (each is
computed at `OUTLINE_SIZE`; the anchors and keep-outs move with the outline, and the volumes with the Seed's pose).
`kicad-dru` did not change, nor did any other row; run on e121d403, before both changes, it named none. The table and the
owner's words above are unchanged: they record what was shown at 180 x 108, which stays the fallback (G344).
