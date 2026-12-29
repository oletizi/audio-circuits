Final fix wave report.

I1: comment corrected in tests/circuits/cmos-chaos-lfo-oscillation.test.ts (the 8K-stop cause was wrong; nominal 51.00 vs worst-case 64.26 are two quantities; commit 2e20fee0's message carries the wrong cause and is corrected here). New test "the spec's 64:1 and 127:1 are the worst-case ratios" computes (1.2 pot + 1.05 stop)/(0.95 stop) from TOLERANCE and the network: 64.26 for a, b, c and 127.42 with a 1M pot.
Falsification: pot tolerance 0.2 -> 0.25 printed Expected 64.26 Received 66.8947; rate_a_stop 10K -> 8K printed Expected 64.26 Received 80.0526. Both reverted.

I2: reach now asserted as toBeCloseTo(8.0956, 3); measured 8.095644. Perturbed R10 47K -> 4M7 in a scratch test: Expected 8.0956 Received 17.4448, fails. Reverted.

I3: RECORD.md for both pages already said the page was in no test and no make check arm, but not that the failure is silent. Added a paragraph stating a model edit leaves bun test and make check green. No registration path implemented.

Minors: grep across the repo (excluding node_modules, .git) found vpTypAt5V and vnTypAt5V read only by datasheet.ts and the plan doc; hysteresisTyp and SUPPLY.max read by nothing. Chose: the period-coefficient test now reads vpTypAt5V/vnTypAt5V/vpMaxAt5V/vnMinAt5V instead of literals (the datasheet header says they exist for that test); deleted hysteresisTyp and SUPPLY.max; reworded the oscillation.ts comment that named SUPPLY.max.
