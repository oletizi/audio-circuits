Task 12 re-review 1 (fix range 080b73d8..80d629c2)
==================================================

Verdict: all nine findings addressed. New findings: 1 (Minor).

Per finding
-----------
- I1 addressed. bring-up.md:44-47 now leads "Use a 9-12 V adapter, and never more than 17 V with a Seed fitted",
  citing S-1 (module-interface.json:351-355, seedExceptions), D1 to pin 39, and spec line 101. 26 V is last,
  labelled as what the board alone survives with no Seed (bring-up.md ~:62-65).
- M1 addressed. bring-up.md:361 "-0.66 V or lower", first failing corner, not necessarily the worst.
- M2 addressed. bring-up.md:~150 (4.3 Why): "a small first signal", and minimum gain alone does not make full scale
  safe on a Rev7, pointing to 9.3.
- M3 addressed. grep for "execution/" and "3.6 MHz" in bring-up.md: 0 hits. The R_S item now cites
  CR-SEED-AUDIO-IN / CR-SEED-SEED-OVERDRIVE and says decisions.md records no stability analysis; the progress.md
  70 C figure is gone.
- M4 addressed. bring-up.md:295-298 cites power.md:448 ("70 degC ambient plus self-heating", verified), says where
  the shortfall begins is in no source; no ambient invented.
- M5 addressed. bring-up.md:~54-60: "1-1.2 dB", 1.04 dB level stage (CR-SEED-VA-PROTO), about 1.2 dB follower
  (CR-SEED-AUDIO-OUT), 9.87 V labelled as the level stage's figure. Index row 12 updated.
- M6 addressed. bring-up.md:48-52 (9 V first, 12 V after section 7.1), 7.1 (:273-275) measures on 9 V including
  surge, and decisions.md:1457-1464 CR-SEED-BENCH-9V rules it. Sources verified: R-50 at
  docs/h7-platform/decisions.md:1211 ("Seed benches run from a 9 V supply until bring-up measures a Seed's VIN
  current and capacitance"), EC-SEED-BENCH at power.md:72, module-interface.json:141. The ruling's section
  references (1 and 7.1) and its 9 V first / 12 V after order agree with bring-up.md; its "about 1 dB short"
  matches the level stage figure.
- M7 addressed. README.md:76: "Tasks 2, 3, 6, 10 and 10b were clean at first review and had no fix round."
- M8 addressed. bring-up.md:~137-139 touch all three leads together before the diode test.

New figures: every new figure checked against its source (17 V, 9-12 V, 26 V, 12.6 V, 1.04 dB, 1.2 dB, 9.87 V,
2.80 V against 2.978 V, 85 C coil = 70 C ambient plus self-heating, 1.0 A, -0.66 V, -0.3 V). No mismatch.

New findings
------------
N1 (Minor). bring-up.md:51 still says "No ruling says whether it applies to this board, so these notes follow it
until one does." CR-SEED-BENCH-9V (decisions.md:1457) is now exactly that ruling (it follows R-50 and carries
the measurement order rather than the Q_MSW cause), and bring-up.md does not cite it anywhere (grep
CR-SEED-BENCH-9V in bring-up.md: 0 hits). The two agree on substance but the doc is stale against the ruling.
Fix: replace that sentence with a citation of CR-SEED-BENCH-9V, and add it to the index row 12 sources.

Checks
------
- Forbidden words (better, best, good, clean, readable, legible, production-ready) in the added lines of the fix
  range: none.
- bun run typecheck: clean.
- bun test: 3902 pass, 1 fail across 344 files; the one failure is "every mkdtemp site under tests/ either removes
  its own directory or registers it" (the allowed tests/stripboard/temp-scratch.test.ts).
