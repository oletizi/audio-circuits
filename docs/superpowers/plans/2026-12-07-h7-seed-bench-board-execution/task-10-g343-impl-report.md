Task 10, G343 carried into the bench board: implementation report

RENDERS (open before reading on)
- drafted/h7-seed-bench/h7-seed-bench/renders/h7-seed-bench.png (root, sha256 of sheet 96bed0c8...)
- drafted/h7-seed-bench/h7-seed-bench/renders/seed.png (sheet b11ef078...)
- drafted/h7-seed-bench/h7-seed-bench/renders/audio_in.png (sheet 719ad348...)
- drafted/h7-seed-bench/h7-seed-bench/renders/audio_out.png (sheet 389e7a42...)
- drafted/h7-seed-bench/h7-seed-bench/renders/intent.png (sha256 e0085d991a7022ec5a9928ad01789164ec2f20aaafeb085ff5cd624e1ea7414e)
(.svg beside each sheet as well.) No judgement of any drawing is made here.

STATUS: done, with one recorded departure from R37e (VIN_9V) and two findings that changed R37h's figure and a shared tool.

COMMITS (all pushed, feature/digital-pedal-platform; box guard passed before each; no AI attribution):
0b381fc3 spec amendment, FORK.md, change map committed, rulings in decisions.md
293925f6 model
501647c5 pages
14a27cf1 criteria, APPROVAL amendment, intent page, board repopulated, VIN_9V kept, root-flags rule-2 order
7c18b875 R37k fix
3046c2a0 decisions.md CR-BENCH-G343 "what was done"

See the hand-back message for the full content (identical).

Fix round 1
- Commit 0bf839a2 (pushed). pour-read-pads-back: root cause, it read U8/U11/U12/U13/Q2 off the bench board, which G343
  emptied of them; now a fixture tests/fixtures/pcb/back-side-pads/ (made from the board at 79604731 by make.py). size-search:
  root cause, a typed first fit 139.7; now 137.3 and tied to OUTLINE_SIZE. M1 zoneRect refuses (test first), M3 and R37l in
  decisions.md, M4 comments, M5 join and missing-project refusal (test first).
- Affected files pass; typecheck clean. Full run relaunched after the commit: scratchpad/g343/fulltests2.log (fulltests2.done
  on completion); result not in hand at hand-back.
