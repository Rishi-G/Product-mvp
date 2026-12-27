# DueRight: late payment helper

**Who it is for:** a micro or small supplier with a few large buyers.

**Problem.** The law allows 15 days without a written agreement and at most 45 with one ([Bajaj Finserv guide](https://www.bajajfinserv.in/section-43bh-of-income-tax-act)). One report says over 52% of B2B payments in industrial hubs are more than 90 days overdue ([Devdiscourse, May 2026](https://www.devdiscourse.com/article/business/3916401-indias-45-day-msme-payment-rule-exposes-structural-gap-in-industrial-supply-chain-finance)). Suppliers who push hard fear losing the contract ([Free Press Journal opinion](https://www.freepressjournal.in/analysis/the-compliance-catch-22-how-indias-tax-architecture-devours-msmes)).

**What I think is missing.** Advice that weighs the relationship as well as the delay.

**What the MVP does.** Works out the due date and interest, then picks the gentlest useful step from how late the invoice is, how much the buyer matters and whether invoice discounting is possible. It also writes the message.

**Limits.** The bank rate starts at 6.25% ([RBI, Dec 2026](https://rbi.org.in/scripts/FS_PressRelease.aspx?fn=2752&prid=64220)) and must be checked. The 30% share and the 90-day cut-off for a large buyer are my own judgement. This is a planning aid, not legal or tax advice.

**Next.** Import invoices from accounting software and track days to payment.
