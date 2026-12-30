NO FIT is marked PROVEN where results/side-area.txt's area bound shows no shapes can place the board's parts (the audio
boards under reading c), and UNSEARCHED-SHAPES where only the drafter's searched shapes fail (zones.py); that is no proof.

| columns | reading | power | bypass | audio in | audio out | io | Seed | total mm2 | deepest | least audio ZONE EDGE to a J39 pad CENTRE, columns 13-32 |
|---|---|---|---|---|---|---|---|---|---|---|
| 19 | a | 74x86 | 58x86 | 58x89 | 58x91 | 77x88 | 58x89 | 33730 | audio-out 91 | 1.77 (audio-in B) |
| 19 | b | 74x86 | 58x86 | 58x101 | 58x106 | 77x88 | 58x89 | 35296 | audio-out 106 | 11.75 (audio-in A) |
| 19 | c | no fit (UNSEARCHED-SHAPES) | 58x86 | no fit (PROVEN) | no fit (PROVEN) | 83x100 | 58x89 | no fit: power, audio-in, audio-out | io 100 | 28.2 (bypass relay_in) |
| 20 | a | 60x105 | 60x86 | 60x88 | 60x90 | 65x100 | 60x89 | 33980 | power 105 | 1.77 (audio-in A) |
| 20 | b | 60x105 | 60x86 | 60x95 | 60x101 | 65x100 | 60x89 | 35060 | power 105 | 11.75 (audio-in A) |
| 20 | c | no fit (UNSEARCHED-SHAPES) | 60x86 | no fit (PROVEN) | no fit (PROVEN) | 85x100 | 60x89 | no fit: power, audio-in, audio-out | io 100 | 29.24 (bypass relay_in) |
| 21 | a | 63x93 | 63x86 | 63x86 | 63x86 | 68x100 | 63x89 | 34520 | io 100 | 1.77 (audio-in A) |
| 21 | b | 63x93 | 63x86 | 63x91 | 63x94 | 68x100 | 63x89 | 35339 | io 100 | 11.75 (audio-in B) |
| 21 | c | no fit (UNSEARCHED-SHAPES) | 63x86 | no fit (PROVEN) | no fit (PROVEN) | 88x100 | 63x89 | no fit: power, audio-in, audio-out | io 100 | 30.29 (bypass relay_in) |
| 22 | a | 65x93 | 65x86 | 65x86 | 65x86 | 70x100 | 65x89 | 35600 | io 100 | 1.77 (audio-in A) |
| 22 | b | 65x93 | 65x86 | 65x86 | 65x90 | 70x100 | 65x89 | 35860 | io 100 | 11.75 (audio-in A) |
| 22 | c | 77x86 | 65x86 | no fit (PROVEN) | no fit (PROVEN) | 90x100 | 65x89 | no fit: audio-in, audio-out | io 100 | 29.28 (power vmid) |
| 23 | a | 68x94 | 68x86 | 68x86 | 68x86 | 73x100 | 68x89 | 37288 | io 100 | 1.77 (audio-in B) |
| 23 | b | 68x94 | 68x86 | 68x86 | 68x86 | 73x100 | 68x89 | 37288 | io 100 | 11.75 (audio-in A) |
| 23 | c | 68x90 | 68x86 | no fit (PROVEN) | no fit (PROVEN) | 93x100 | 68x89 | no fit: audio-in, audio-out | io 100 | 32.45 (bypass relay_in) |
| 24 | a | 75x86 | 71x86 | 71x86 | 71x86 | 71x101 | 71x89 | 38258 | io 101 | 1.77 (audio-in B) |
| 24 | b | 75x86 | 71x86 | 71x86 | 71x86 | 71x101 | 71x89 | 38258 | io 101 | 11.75 (audio-in B) |
| 24 | c | 75x86 | 71x86 | no fit (PROVEN) | no fit (PROVEN) | 95x100 | 71x89 | no fit: audio-in, audio-out | io 100 | 33.55 (bypass relay_in) |
| 25 | a | 73x90 | 73x86 | 73x86 | 73x86 | 73x100 | 73x89 | 39201 | io 100 | 1.77 (audio-in B) |
| 25 | b | 73x90 | 73x86 | 73x86 | 73x86 | 73x100 | 73x89 | 39201 | io 100 | 11.75 (audio-in B) |
| 25 | c | 73x90 | 73x86 | no fit (PROVEN) | no fit (PROVEN) | 93x102 | 73x89 | no fit: audio-in, audio-out | io 102 | 34.66 (bypass relay_in) |
| 26 | a | 76x86 | 76x86 | 76x86 | 76x86 | 76x101 | 76x89 | 40584 | io 101 | 1.77 (audio-in B) |
| 26 | b | 76x86 | 76x86 | 76x86 | 76x86 | 76x101 | 76x89 | 40584 | io 101 | 11.75 (audio-in B) |
| 26 | c | 76x86 | 76x86 | no fit (PROVEN) | no fit (PROVEN) | 95x100 | 76x89 | no fit: audio-in, audio-out | io 100 | 35.79 (bypass relay_in) |

WHAT THE LAST COLUMN MEASURES: a zone's edge to the nearest J39 pad centre in columns 13-32, not a part. At part level:
- reading a, 1.77: the zone reaches J39's courtyard, but G315's 2.0 courtyard gap holds every part's courtyard at least
  3.77 from a pad centre, about 2.9 from the pad copper.
- reading b, 11.75: the engine's 0.5 zone tolerance lets a courtyard reach 0.5 past the zone, so 11.25 from a pad centre.
- reading c: the figures do not grow with the spacing at every step (30.29 at 21 columns, 29.28 at 22, where power's vmid
  sets the least); read them per row.

io at MIN_WIDTH (J39 on its east edge), against io as searched (S6):
- 19 columns, reading ab: searched 77x88 (6776 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 19 columns, reading c: searched 83x100 (8300 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 20 columns, reading ab: searched 65x100 (6500 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 20 columns, reading c: searched 85x100 (8500 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 21 columns, reading ab: searched 68x100 (6800 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 21 columns, reading c: searched 88x100 (8800 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 22 columns, reading ab: searched 70x100 (7000 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 22 columns, reading c: searched 90x100 (9000 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 23 columns, reading ab: searched 73x100 (7300 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 23 columns, reading c: searched 93x100 (9300 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 24 columns, reading ab: searched 71x101 (7171 mm2); at MIN_WIDTH 71x101 (7171 mm2)
- 24 columns, reading c: searched 95x100 (9500 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 25 columns, reading ab: searched 73x100 (7300 mm2); at MIN_WIDTH 73x100 (7300 mm2)
- 25 columns, reading c: searched 93x102 (9486 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
- 26 columns, reading ab: searched 76x101 (7676 mm2); at MIN_WIDTH 76x101 (7676 mm2)
- 26 columns, reading c: searched 95x100 (9500 mm2); at MIN_WIDTH no fit (UNSEARCHED-SHAPES)
