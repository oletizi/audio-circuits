# The h7 Seed stack's header arrangement

The owner chose arrangement 3 from `arrangements.png` (G361 in `docs/known-gaps.md`): J38, the 2 x 14 audio socket,
along the west edge at the north; J39, the 2 x 32 digital socket, along the east edge, reaching the south.

`measurement/` is the run that produced the drawing, committed as it ran on 2026-12-17 at 1cac3837, on the pinout
approved at 3915e0b0. It is NOT a tool in the repository: the scripts carry the session scratch paths they ran from,
and they read `cy5.json`, the parts' courtyards taken from the stack's committed `.kicad_pcb` files of the time.

- `arr.py` defines the arrangements (`arrangements/g*.json`) and finds each board's least size: widths from the
  arrangement's own up to 129.5 in steps of 8, the least depth at each by bisection, up to 106.
- `packb.ts` is a batch port of the zone-fit packing in `integration/circuits/h7-seed-stack-zone-fit.test.ts`. Here
  every board's parts are packed as ONE zone, so each size is a lower bound; zoning will grow them.
- `seed8.ts` sizes the Seed board from the bench's own socket and volume functions; the Seed's USB plug must reach an
  edge.
- `results.jsonl` and `seed.txt` are the outputs; `draw.py` draws the least total of each arrangement.

The socket spacing of arrangement 3 was stepped every 4 mm from 40; 40 (J39's courtyard at x 40, the holes at x 12.6
and 34.0) gave the least total, 27,897 mm2. Those figures are this measurement's, not the owner's: the anchors are
set from them as controller rulings in `docs/h7-seed-stack/decisions.md`, where the owner may override them.
