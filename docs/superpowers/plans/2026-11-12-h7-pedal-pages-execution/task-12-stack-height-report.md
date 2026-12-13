Stack-height report for the owner (row STACK-HEIGHT-OWNER-REPORT)

This is a paper calculation for a board that has not been built. Nothing has been measured on hardware.

The two numbers

1. The stack is 15.17 mm. The small "module" board (the one carrying the processor) plugs into the audio board through a socket and a header. Measured down from the underside of the audio board, the pieces add up as follows. The socket is 4.19 mm, the header is 3.18 mm, the module's circuit board is 1.6 mm, and the tallest part on the module is 6.2 mm. That tallest part is the reset/boot button. The total is 15.17 mm. (docs/h7-platform/mechanical-and-controls.md:228-235; circuits/h7-platform/module-interface.json:62)

2. The connector-face limit is 4.97 mm. This is how tall any part may stand on the side of the module that faces the audio board. It is the socket plus header (7.37 mm), minus the 1.4 mm that the control leads (pots, LEDs and the HCTL button) poke out below the audio board, minus a 1.0 mm safety margin. (mechanical-and-controls.md:234; module-interface.json:56)

Do they conflict?

No. They measure different things. The 15.17 mm stack must fit in the 18.7 mm of room between the audio board's underside and the enclosure lid. That leaves 3.53 mm, or 2.53 mm after a 1 mm tolerance. (mechanical-and-controls.md:237) The 4.97 mm limit is a rule for parts on the connector face. Our module puts nothing there except the connector headers, and the Daisy Seed has parts on its top face only. So neither module uses that allowance. (mechanical-and-controls.md:237)

Earlier you accepted a 13.89 mm stack (decision O-17). That figure used a lower socket and header pair. The parts now chosen (Mill-Max, rulings R-54 and R-61) give 15.17 mm. The controller ruled that this still fits and should be reported to you. (decisions.md:1309; open-items.md row STACK-HEIGHT-OWNER-REPORT) No source shows that either number has reached you.

One weak spot. The 6.2 mm button height is read from the vendor's drawing and is marked as unconfirmed. (mechanical-and-controls.md:212)

The question

Do you accept a 15.17 mm stack and a 4.97 mm connector-face limit as the values to freeze in the contract?
