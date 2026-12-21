How Tayda measures a drill template

Source: Tayda Electronics, "Enclosure Custom Drill Service" guide,
https://www.taydaelectronics.com/hardware-tools/enclosures/enclosure-custom-drill-service.html,
as captured by the owner on 2026-12-20 (the site refuses automated fetches, so
the owner saved the page from a browser; the capture is not committed). The
quotations below are from that capture; the page numbers are the capture's.

- Lid off (p. 6, step 1): "All measurements are taken with the lid off."
- Origin (p. 6, step 2): "Measure the full length and full height of that face
  - including the rounded corners - then divide each by 2. That gives you the
  center, your (0, 0) origin for that face."
- Axes (p. 6, steps 3 and 4): "To the right of center is positive X. To the
  left is negative X." "Up is positive Y, down is negative Y."
- Faces (p. 7-8): "Below is your enclosure unfolded - flat - so you can see all
  five drillable faces and their independent origins." The drawing lays B out
  above the face, D below, C to its left and E to its right.

The owner, 2026-12-20: "None of the "drawings" from Tayda are meant to imply
actual dimensions. They are for reference." So the sizes printed on Tayda's
drawings (for example 35 x 122 mm on a side) are not used as dimensions
anywhere; a face's size comes from Tayda's A-5165 datasheet (ruling R17, below;
an earlier reading measured it off Hammond's 1590N1 STEP, which is now a
comparison only). The drawings are used only for the layout of the unfolded
box, which the text quoted above also states.
- Full faces, not artboards (p. 8): "Use the FULL outer dimensions of each face
  - including the rounded corners - to find the (0, 0) center. Do not use the
  dimensions from our UV print templates: those artboard sizes are
  intentionally a bit smaller than the real face because they don't include
  the rounded edges."
- Tolerance (p. 10-11): "the production tolerance is +/-0.5 mm on the top face
  and +/-1 mm on the side faces."
- Powder coat (p. 6-7, p. 11): "add 0.4 mm to every hole diameter - for every
  enclosure type, no exceptions. We drill before coating."
- Minimum hole (p. 11): 3 mm. Maximum 40 points per order.

What follows for the SoundSketch template (tayda-125B-soundsketch.txt): a side
wall's origin is half its full outer height with the lid off, measured from
the face edge. Tayda's datasheet for the 125B (TAYDA-A-5165, drawing dated
10/7/2024, https://www.taydaelectronics.com/datasheets/files/TAYDA-A-5165.pdf;
the owner, 2026-12-20: "You *can* use the dimensions from the data sheet")
gives the body height as 35.3 mm (dimension L), so a side wall's origin is
17.65 mm from the face edge. The same sheet's general tolerance (0 = +/-0.50,
0.0 = +/-0.10, 0.00 = +/-0.02, angles +/-1 deg) applies to its dimensions.
