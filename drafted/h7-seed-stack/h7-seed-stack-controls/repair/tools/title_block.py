"""The h7-seed-stack-controls board's title-block data for its panel and connectors pages, the board data
`draughting/pages/page.py`'s op-list 02 writes. Copied from the bench's
(`drafted/h7-seed-bench/h7-seed-bench/repair/tools/title_block.py`) with DATE changed (h7 Seed stack plan 2, Task 8).

The panel page is the box version's panel page less its footswitch headers J12-J15, with each switch redrawn as
`Switch:SW_SPDT` (plan 2 Task 8), and the connectors page is laid out fresh: both pages' layouts were made on the date
below. The board's bus page takes its title block from the shared `drafted/h7-seed-stack/bus-page/title_block.py`, not
from here. Each value is a literal, never computed, so a replay writes the committed bytes.

- DATE: the date these pages' layouts were made (plan 2 Task 8).
- REV: the pages' revision.
- COMMENT1: the first comment line, saying the page is generated (the module's and pedal's wording).
"""

DATE = "2026-12-13"
REV = "A"
COMMENT1 = "generated - do not edit"
