Option D measured (codec block on the top face; seed 1, scratch only)
========================================================================================================================

RENDER: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/routing-fix/opt-d-render/opt-d-seed1-codec-islands.png
(sha256 ee9b47ad20f68a0682e4801c8462a76a19ecababf5feb2df7303af388e3d5cb8; crop x 205-260, y 25-80; layers B.Cu, F.Cu,
Edge.Cuts, F.Fab; marks: red = single cut-off ground pads, orange = 2-pad islands, magenta "22:" = the 22-pad island.
Script: routing-fix/scripts/render-islands-optd.sh, a copy of render-islands.sh with F.Fab in place of B.Fab and the crop
taken as arguments.) No judgement made of it.

STATUS: seed 1 does NOT clear (43 unconnected), so seeds 2-4 were not run. No run is in flight.

COMMIT: cdd5e90e (pushed), docs/h7-seed-bench/decisions.md only, section "Option D measured". Box diff against 62f46517
clean before the commit. The pre-existing modification to h7-seed-prototype.kicad_pro was not touched.

SCRATCH EDITS (routing-fix/opt-d-seed1, staged by routing-fix/stage-only.ts at 405 x 108):
- floorplan-intent.json: codec_path side B -> F.
- Zones, because intent_zone_overlap (error) forbids same-face overlap and the top zones tile the board:
  codec_path x1 1.0 -> 0.743 (x0 0.406 and y 26/26 kept); controls_north y1 44.5 -> 26.0 from north; controls_south y0
  44.5 -> 26.0 from south; codec_pads x0 0.406 -> 0.743. This carving is my choice, not derived; another carving is
  another option D.
- APPROVAL.md: intent row re-hashed (71f850b8... -> df54795b...), with a note saying it is a scratch copy, not an
  approval.
- Not edited, checked: faces check exempts unfitted-in-default SMD parts (face-check.ts) and passed; GND pour stays on
  B.Cu (run-layout.ts POUR_LAYER constant); placement-rules.json codec_underside is prose read by no tool, left as is.

FIGURES, seed 1 (g341-seed1 in brackets):
- Placement: graded clean, 8 rules, 0 violations, oob 3 / 5.192, 0 unseated; 83/83 codec parts on F. ~90 s.
- Codec centres extent: 36.9 x 39.0 mm, x 214.7-251.6, y 33.7-72.7 [39.7 x 38.3].
- Unconnected: 43 [36]. DRC errors 0. Warnings 358.
- By net: /GND 8; 3 each Net-(U16B-+IN_B), Net-(U16B--IN_B), Net-(U14B-OUT_B), Net-(U14B--IN_B), Net-(U14A-OUT_A);
  2 each Net-(U16A-+IN_A), /CODEC_OUT_R, /CODEC_DIN; 1 each /3V3_CODEC, Net-(U14A-+IN_A), /CODEC_OUT_L,
  Net-(U16A--IN_A), /VMID_PROTO, Net-(U15-FB), /5V_A_CODEC, Net-(J11-Pin_1), /XO_OUT, Net-(U12A-1Y),
  /SEED_AUDIO_OUT_R, Net-(U14A--IN_A), Net-(C48-Pad2), Net-(U15-NR/SS).
- /GND islands: one 22-pad codec island (x 217-240, y 41-68); two 2-pad islands (U8.22+U8.23; C57.2+U16.4); four single
  pads (U8.8, U8.16, C38.2, C59.2); DRC also shows U7 pad 4 at (83.3, 94.3), outside the codec block.
  [underside: one 4-pad island U8.8+C38+U10+C46, singles R53.2, R55.2, R73.2]
- kept-parts: 140 findings over 96 parts (/GND 48, /3V3_CODEC 18, /5V_A_CODEC 9) [127].
- Checks: fail drc-routed, engine-connected, kept-parts, model-parity-drc; refused schematic-parity; pass grade, policy,
  anchors-unmoved, faces, orientations, heights, volumes, engine-drc, isolated-copper, routed-survey, pour (B.Cu 19
  regions), model, fab-floor-not-relaxed, engine-project-fab-standard, drc-unrouted. Verdict fail.
- Closing pass REFUSED by the runner (R34f, capped JSON_SUMMARY_MIN open-net list), as on g341-seed1.
- Time: place ~90 s, ties ~6 s, fine-pitch 184 s, whole board 901 s; total 1232 s (~21 min).

CONCERNS
- The result depends on how the top face was carved for the codec zone; only one carving was measured.
- The codec block now sits further west (x <= 0.743 of depth) than on the underside run; distance to the Seed's SAI pins
  grew. Not separately measured.
- Closing pass refused again on the capped summary; the 43 are the whole-board pass's output, not a closed board.
- Reading (not measured further): with the codec on top, each codec ground pad reaches the B.Cu pour only by a via at
  0.8/0.4 among the 0.65 mm pin rows, and more ground was cut off, not less.
