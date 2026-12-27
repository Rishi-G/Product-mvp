# LotLedger: run a paid parking lot

**Who it is for:** the manager and the gate staff of one paid lot in India.

**Problem.** Money in this sector is hard to trace. Delhi's municipal body says operators owe it about ₹80 crore in licence fees and contract dues from three years, and it is mapping its sites to plug leakage ([Business Today, Sep 2026](https://www.businesstoday.in/india/story/delhis-parking-chaos-mcd-parking-operators-owe-rs80-crore-unpaid-dues-over-last-3-years-558126-2026-09-28)). FASTag records and number plates also do not always match ([Devdiscourse, Apr 2026](https://www.devdiscourse.com/article/law-order/3875186-nhai-orders-urgent-fastag-data-cleanup-to-curb-toll-fraud-boost-accuracy)).

That figure is unpaid dues, not loss at the gate. I do not have a figure for loss per shift, so measuring it is the first thing to test.

**The idea.** The gate, the session, the ticket and the cash count are one record. When money is missing, the manager can walk back from the shift to the car and to the camera read.

## Screens

1. **Live.** Every bay from above, with time left, overstays, wrong bays and tickets. "Needs you now" links to the exact item.
2. **Gates.** Number plate cameras (LPR) for entry and exit, a feed of reads, and a simulator with six cases for each lane.
3. **Sessions.** Start, extend, move, end, collect. Each has a bill line by line, a receipt and a timeline.
4. **Tickets.** Overstay, wrong bay, no session, blocking. Evidence, disputes, waivers with a reason, ageing.
5. **Money.** Expected against collected, by shift and payment type, the cash count, questions for the attendant, and the tariff.

## The flow to try

Gates: send a dirty plate and correct it. See it on the map. Move the clock forward 2 hours 15 minutes. Issue the overstay ticket. Send the car to the exit camera and take the payment. Open Money and count the evening cash. The clock is at the top right.

## Rules

- At 90% confidence or more the barrier opens by itself. Below that, or with no read, a person sets the plate. The old and the new read are both kept.
- Plates are checked against Indian formats, including the BH series. O and 0, B and 8 are repaired by their place in the format.
- Two-wheelers pay half of the parking fee. The daily cap applies to each 24 hours.
- An overstay starts after the grace. Its ticket takes the place of the overstay charge, so nobody pays twice.
- The bill stops when the car reaches the exit camera. Disputed and waived tickets are not asked for there.
- An exit with no session is charged the daily cap.
- New prices change parked cars only.
- A cash day runs from 22:00 to 22:00, because the night shift hands over in the morning.
- A flag is a question to ask, not proof of theft.

## How it is built

`logic.js` holds one reducer and pure functions for the bill, status, matches and money. `plate.js` holds the plate rules. `data.js` plays a sample day through the same reducer, so the totals agree with the records. Badges and totals are worked out from the state and never stored. `logic.test.js` covers the rules and the whole flow above.

## Limits

One lot, two lanes, one person at a time. Cameras, payments and the clock are simulated. The camera confidence values, prices and ticket amounts are my assumptions, not measured or legal figures. Nothing is saved: a reload starts the sample day again.

All plates, people, passes and amounts are invented sample data.

**Next.** Test the plate check with gate staff at a busy hour, then import real gate and payment files and measure how much flagged money is recovered.
