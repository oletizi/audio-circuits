Owner questions from the part-selection plan

These questions are open, and each has a stand-in requirement until it is answered. None blocks the plan. The answers
are recorded verbatim in docs/known-gaps.md.

1. pt2399-core, C13 and C14 (the two 0.1 uF capacitors at the PT2399's pins 9-12).
   - Question, in plain words: on the delay board you built, what tolerance were those two capacitors, and did the
     delay sound right?
   - Why it is asked: the chip's datasheet (V1.6 p. 3) places them in the path of the delayed audio. So a class-2
     ceramic is excluded either way, and only their tolerance is unsettled.
   - Held meanwhile at: audio-precision (C0G or film, 5 % or tighter).
   - Raised by the Task 9b proposer and confirmed by the reviewer
     (reviews/pt2399-core-requirements-verdict.md).

2. pt2399-core, C13 and C14, again: no audio-grade part fits.
   - Fact: the cheapest C0G 100 nF (TDK FG16, 5.5 mm body) does not fit the stripboard layout. C13 and C14 sit
     2.54 mm apart, and that body is 3.5 mm thick (pt2399-core-allowance.md). No smaller C0G or film part at 2.5 mm
     pitch was found.
   - The choices, in plain words:
     - keep audio-grade capacitors and move one of the two by a hole on the stripboard layout (a layout change);
     - accept ordinary small ceramics there, if the board you built used them and the delay sounded right
       (question 1).
   - Meanwhile: the line has no qualifying part, so pt2399-core writes no upload files.

3. pt2399-core, the PT2399 chip itself.
   - Fact: neither Mouser nor Digi-Key sells it.
   - Question: leave it out of this board's Mouser/Digi-Key order and buy it elsewhere (the catalog lists
     PedalPCB), the way the Seed modules are left out of the stack's order?
   - Meanwhile: the line has no qualifying part, so pt2399-core writes no upload files.

Withdrawn because the repository already answers them:

- The h7 Seed board's 20-pin sockets: does their height matter? The stack design spec (:31-36) and heights.ts:113-150
  answer this. Only mating with the Seed's 0.635 mm square pins, and the pitch, matter.
- The staged preamp's pot shafts: the board's own knob order (bom.json extras,
  parts/knob-19mm-set-screw-6.35mm-shaft.json) and docs/parts/sourcing-notes.md:36 answer this with a 6.35 mm solid
  round shaft.
