# ClaimReady: the cashless insurance desk of a hospital

**Who it is for:** the two or three people who run cashless claims at a small or mid-size Indian hospital.

**Problem.** Insurers must answer a pre-authorisation in one hour and a final bill in three ([Mint, May 2026](https://www.bajajgeneralinsurance.com/download-documents/news/may-2026/26.05.26_Mint-Online.pdf)), yet six in ten policy owners with a claim reported waiting 6 to 48 hours for discharge ([Outlook Money on a LocalCircles survey](https://www.outlookmoney.com/insurance/waiting-for-discharge-after-a-claim-heres-what-you-can-do)). My view is that much of this can be fixed on the hospital's side: papers missing before sending, bills that pass the approval unnoticed, questions left unanswered and short payments nobody appeals.

## Features

- **Desk.** What needs us now, in order, each with a link to the exact claim. Clocks running at insurers, who goes home today and the rupees held up, split by who is holding them.
- **Admissions.** Register a patient from a policy, with plain checks on dates, waiting period, room limit, co-pay and cover left. Attach the papers and send the pre-approval request.
- **Claims.** Every claim by stage, with search and filters. One claim shows its next step, papers, bill against approval, what the family pays and why, money received and history. More cover, insurer questions, calls and discharge are handled here.
- **Rejections.** Refused and short-paid claims: the insurer's reason, the proof that answers it, a ready letter, the last date and the outcome. Shows which reason costs most.
- **Reports.** Answer time by insurer, clean first time, approved against received, age of money owed and why insurers ask questions. Each has a CSV download.

## Main flow to try

Register a patient with sample policy TRG-55120, gallbladder operation, shared room. Attach the papers and send. Move the clock three hours and the bill passes the approval. Ask for more, move 15 minutes and answer the question. Skip to the discharge day, close the bill, attach the papers and send. Discharge the patient, skip to the payment, appeal the short payment and skip to the answer. Then look at Reports.

## The ring

Before sending, each arc is one paper. While the insurer decides, the ring is its time limit, and it breaks out of the circle when late. A dotted ring means the clock has stopped for a question. On the ward it shows how much of the approval is used.

## How the state connects

One list of claims and one clock. `logic.js` holds the rules, one pure reducer and `nextEvent`, which decides what the insurer, bank and hospital billing do as time moves. Stage, status, badges, bill shares, held up money and reports are worked out from the same records each time, never stored. The sample claims are made by playing them through the same rules. Tests check that all totals agree after each step of the main flow and through a long mixed run.

## Limits

- All patients, insurers, policies and amounts are sample data for an invented hospital. The clock, policy lookup, papers, insurers, billing and bank are simulated in a fixed way. Nothing is saved or sent.
- Paperwork help only, no medical advice. Paper lists differ by insurer, so the lists here are examples.
- Skipping days moves every claim, so appeals left alone can run out. Undo works until time moves. More cover uses the same 60 minute limit as the first approval, which is my assumption. The 15 days to appeal and 30 days to pay are this sample hospital's contract terms, not law.
- Only the room rent above the limit is deducted. Some policies also cut other charges in proportion, which is not modelled.
- Requests for more cover are always approved in the sample, and an appeal has one round.

**Next.** Connect to the national claims exchange and compare question and refusal rates before and after.
