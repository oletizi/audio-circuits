"""The h7-carrier codec_5v page's placement, in mils, sheet coordinates (x east, y south).

Read by `draughting/pages/place.py` (op-list 01), `02-wire.py` and `draughting/pages/text_edits.py`.
Nothing here is computed from the draft.

The block (`circuits/h7-platform/carrier/codec-5v.ts`): U12 (U_LDO, TPS7A4901) makes 5V_A_CODEC from
VIN_IN, IN and EN on VIN_IN, NC (3) and DNC (7) no-connects; C44 (C_LIN) on VIN_IN; R41 (R_LDOT) and
R42 (R_LDOB) the feedback divider, C47 (C_FF) from OUT to FB, C46 (C_NR) on NR/SS, C45 (C_LOUT) on
5V_A_CODEC, TP9 its test pad (CR-CARRIER-CODEC-SUPPLY); R43 (R_PFTPD, 100 k) from PF_TRIP to GND
and TP10 on PF_TRIP (CR-CARRIER-PF-TRIP, as amended).

THE LDO SECTION IS THE PEDAL'S ldo_vmid LDO SECTION, PART FOR PART AND POINT FOR POINT
(`../../../h7-pedal/repair/ldo_vmid/layout.py`, the owner's 2026-11-13 verdict on that page): the
same circuit from the same builder (`ldo5v`), drawn with the same symbols, so its placement is
taken from there with the references mapped (U4 -> U12, C25 -> C44, C27 -> C46, R19 -> R41, R20 ->
R42, C28 -> C47, C26 -> C45, TP5 -> TP9). That page's R21 (R_5VA) is not on the carrier
(CR-CARRIER-CODEC-SUPPLY), so U12's OUT row ends in 5V_A_CODEC's label where the pedal's 5V_A label
is. A drawing choice, not a transcription.

One band between a VIN_IN row on top and a GND row at the bottom, both from their hierarchical
labels at the west edge. C44 across the rows by the labels; a riser from VIN_IN into U12's IN and EN;
U12's OUT east on the 5V_A_CODEC row, with R41, C47, C45 and TP9 on it and 5V_A_CODEC's label at its
east end. U12's FB drops and runs east on the FB row under R41 and C47, R42 hanging from it to GND;
C46 hangs from NR/SS to GND and crosses the FB row (the pedal page's one crossing: NR/SS sits
between OUT and FB on the symbol, inside the loop OUT-R41-FB). East of it, the PF_TRIP hold-off:
PF_TRIP's label pointing west, the row east past TP10 into R43, which hangs to the GND row.

Symbol geometry (the pedal layout's, read from its draft's lib_symbols): Device:R and Device:C pin 1
150 mil north, pin 2 150 mil south; h7-platform:TPS7A4901DGN IN (8), NC (3), EN (5) 300 mil west at
100 north, 0 and 100 south, OUT (1), NR/SS (6), FB (2) 300 east likewise, DNC (7) 300 north, GND (4)
and PowerPAD (9) both 300 south; Connector:TestPoint pin 1 at its origin, body north.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "draughting" / "pages"))
from page import east, fields  # noqa: E402

Y_VIN = 2400       # the VIN_IN row
Y_5V = 2900        # U12's OUT east: the 5V_A_CODEC row
Y_FB = 3500        # the FB row under R41 and C47
Y_PF = 3500        # the PF_TRIP row
Y_GND = 4500       # the GND row
X_WEST = 1300      # the VIN_IN and GND labels
X_VTAP = 1950      # VIN_IN's riser into U12's IN and EN
X_FB = 2800        # U12's FB drop
X_OUT = 5100       # the 5V_A_CODEC label
X_PF_LABEL = 6600  # PF_TRIP's label

# ref: (x, y, rotation, mirror)
PARTS = {
    "C44": (1650, 3450, 0, "none"),
    "U12": (2400, 3000, 0, "none"),
    "C46": (2950, 3150, 0, "none"),
    "R41": (3400, 3200, 0, "none"),
    "R42": (3400, 3800, 0, "none"),
    "C47": (3850, 3200, 0, "none"),
    "C45": (4300, 3500, 0, "none"),
    "TP9": (4700, Y_5V, 0, "none"),
    "TP10": (6900, Y_PF, 0, "none"),
    "R43": (7300, 3650, 0, "none"),
}

# Offsets in mm: the pedal page's for the LDO section; TP10's as TP9's, R43's as R42's.
FIELDS = {
    "C44": east(2.794),
    "U12": fields((0, -12.7, None), (0, -10.16, None)),
    "C46": east(2.794),
    "R41": east(1.778),
    "R42": east(1.778),
    "C47": east(2.794),
    "C45": east(2.794),
    "TP9": fields((1.27, -3.81, "left"), (1.27, -1.27, "left")),
    "TP10": fields((1.27, -3.81, "left"), (1.27, -1.27, "left")),
    "R43": east(1.778),
}
RECT = (21.59, 53.34, 205.74, 119.38)
TITLE = "h7-carrier: codec_5v"
PWR_FLAGS = 0
