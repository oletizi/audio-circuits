Rendered PNG: /Users/orion/work/audio-circuits-work/digital-pedal-platform/docs/h7-seed-stack/bus-pinout/pinout.png
(SVG beside it: pinout.svg; sha256 of the PNG 9cd24cb84f63b46363f1bf8ecc10aa0f318e1b061204754ed46d98c0f6caae34, of the SVG 629baced8a5787d8e07c8e279c553e41da2d948b82a81fce6a614b06de999684)

Task 7 steps 1 to 3. Status: done. Commit fdfd1a04, pushed; guard exit 0 before and after.

Files: docs/h7-seed-stack/bus-pinout/render.ts, descriptions.ts (NET_DESCRIPTIONS table, one plain-words line per bus net), pinout.svg, pinout.png; tests/circuits/h7-seed-stack-pinout-render.test.ts.

TDD: RED first (module not found for descriptions.ts and render.ts), then GREEN: 5 pass, 0 fail. Typecheck passes.

Test asserts: each of the 78 pin numbers is in exactly one pin text element; every bus net name and its description appear; every reserved pin has a spare mark; two renders give identical SVG; the committed SVG equals the render and the PNG exists with a PNG signature. A bus net missing from the table makes both the test and the renderer throw.

What is on the page (observations only): title and one-line description; a key with six swatches (Ground, Supply, Audio, Switching, Slow, Spare, each with a plain-words meaning); two header parts side by side (ESQ-120-14-G-D bus pins 1 to 40, ESQ-119-14-G-D bus pins 41 to 78), each as two pin columns running down the page, odd pins left, even pins right, pin 1 a square box; each pin a coloured box with its bus number; beside it the net name in bold and the description below it; pins 75 to 78 are dashed empty boxes marked "spare: reserved, no net". Fill colour comes from NET_CLASSES. Page is 2660 x 1395 px.

Text size: smallest SVG font is 14 units; the PNG is made at density 108 (1.125x), so the smallest text is about 15.75 px.

Determinism: SVG byte-identical across repeated renders (test plus three runs). PNG with `magick -density 108 -background white pinout.svg -strip pinout.png`: sha256 identical across repeated runs on this machine (checked at least three times), so it is committed; the test does not compare PNG bytes, only existence and signature, because other machines' ImageMagick builds were not tested.

Seen on first render and fixed before commit: the part titles overlapped the key text (TOP moved from 200 to 260). Second render viewed: no overlap seen between title, key and part titles.

Concerns for the controller: (1) the descriptions are my plain-words reading of each net's pins in the stack model (dumped per net), not owner-approved wording; the owner's verdict covers them. (2) Front-view orientation of pin 1 (top, square) is my choice; bus.ts states only numbering (odd one row, even the other). (3) Part 2 is drawn with its own column of 19 rows, so part 1 is taller; part 2's pins are labelled by bus number with the part-local range stated in its heading. (4) SPARE1 to SPARE5 are real Seed GPIO nets (class switching) and are different from the reserved empty pins; both appear.

## Fix round 1

PNG: /Users/orion/work/audio-circuits-work/digital-pedal-platform/docs/h7-seed-stack/bus-pinout/pinout.png (sha256 c638fd5a779c7a0d2edc68b09e414d6c236d3eeedfd508b78de929f2a97ce89d; SVG 428ede28c9c5e59868f3d821f40b439c9664616a33154e9f587eae0a7123c0fd)

Changes: (1) render.ts uses an explicit CLASS_ORDER list in place of the `as` cast; the Record type is kept. (2) VREF_A's description now names the revision divider as well. (3) New test: every NET_DESCRIPTIONS key is a bus net. (4) PNG_DENSITY comment states the measured figure, about 15.75 px.
Commands: `bun docs/h7-seed-stack/bus-pinout/render.ts`; `bun test tests/circuits/h7-seed-stack-pinout-render.test.ts` gave 6 pass, 0 fail; `bun run typecheck` clean; guard exit 0.
