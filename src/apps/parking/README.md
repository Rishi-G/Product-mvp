# LotLedger: parking revenue audit

**Who it is for:** the owner or city team that runs several parking lots.

**Problem.** Delhi's municipal body said parking operators owed it about ₹80 crore over three years ([Business Today, Sep 2026](https://www.businesstoday.in/india/story/delhis-parking-chaos-mcd-parking-operators-owe-rs80-crore-unpaid-dues-over-last-3-years-558126-2026-09-28)). FASTag records and number plates also do not always match ([Devdiscourse, Apr 2026](https://www.devdiscourse.com/article/law-order/3875186-nhai-orders-urgent-fastag-data-cleanup-to-curb-toll-fraud-boost-accuracy)).

**What I think is missing.** A daily check that compares gate, ticket and payment records and points at one shift, rather than a monthly total.

**What the MVP does.** Recalculates the tariff for every exit, flags five kinds of mismatch, and ranks shifts by loss. Flags are questions to ask, never proof of theft.

**Next.** Import gate and payment files, then measure how much of the flagged amount is recovered.
