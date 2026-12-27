# DueRight: money and stock for a small supplier

**Who it is for:** the owner of a small Indian supplier or distributor who runs money and stock without a finance team.

**Problem.** The law allows 15 days without a written agreement and at most 45 with one ([Bajaj Finserv guide](https://www.bajajfinserv.in/section-43bh-of-income-tax-act)). One report says over 52% of B2B payments in industrial hubs are more than 90 days overdue ([Devdiscourse, May 2026](https://www.devdiscourse.com/article/business/3916401-indias-45-day-msme-payment-rule-exposes-structural-gap-in-industrial-supply-chain-finance)). Suppliers who push hard fear losing the contract ([Free Press Journal opinion](https://www.freepressjournal.in/analysis/the-compliance-catch-22-how-indias-tax-architecture-devours-msmes)). Late bills are only part of it. My view is that money also leaks through deliveries nobody billed, supplier mistakes and stock that goes missing, and that these are hard to see in separate books.

## Features

- **Today.** Cash in bank, a 30 day forecast with its lowest point marked, and at most three things to do first, with the rupees at stake.
- **Collect.** Who to call, sized by rupees and placed by lateness. Bill history, part payments, promise dates, instalment plans, broken promises and write off. The next step weighs the relationship as well as the delay, and the message is ready to copy.
- **Money loss.** Six kinds of leak, each with the two records side by side: never billed, billed twice, price above the agreed rate, unexpected bank charge, paid short and stock missing.
- **Stock.** Quantity, value, days left, movements, stock count and a reorder suggestion that shows what the order does to cash.
- **Reports.** Billed and received, who owes, stock value, money lost and recovered. Each has one plain sentence and a CSV download.

## Main flow to try

Open the unbilled delivery on Today. Raise the bill, open it in Collect and record a part payment. Look at the cash and the chart on Today. Count an item short in Stock, open the new case, then see it all in Reports.

## How the state connects

One book holds bills, deliveries, supplier bills, cash entries, stock movements and cases. `logic.js` has the rules and one pure reducer. Balances, cash, stock quantities, badges and totals are never stored. They are worked out from the same records each time, so screens cannot disagree. Leaks are found by comparing records in `detect`. The tests check that all totals agree after every main action and after a long random run of actions.

- A payment on a bill raises cash and lowers what is owed. If the bill came from a leak, the money also counts as recovered.
- Late bills with no agreed date are left out of the forecast. A promise adds them and a broken promise removes them.
- Bills not yet due are expected on the due date plus the buyer's usual delay, taken from bills they have already paid.
- Refusing a double bill saves money without raising cash. A count that is short lowers stock value and opens a case.

## Limits

- All names, bills and amounts are sample data for an invented business, and the day is fixed at 26 Dec 2026. Changes live in memory only. No bank is connected and nothing is sent.
- Leaks in the sample books are compared once, when the books open. New cases come from short payments, stock counts and write offs.
- Suppliers cannot be paid early or late, and a stock order cannot be cancelled except with Undo.
- Stock is valued at the agreed buying rate. Amounts include GST and there is no GST return.
- The bank rate starts at 6.25% ([RBI, Dec 2026](https://rbi.org.in/scripts/FS_PressRelease.aspx?fn=2752&prid=64220)) and must be checked. The 30% share, the 90 day cut-off for a large buyer and the low, slow and dead stock limits are my own judgement.
- This is a planning aid, not legal or tax advice.

**Next.** Import from accounting software and a bank statement, so that leaks are checked every day.
