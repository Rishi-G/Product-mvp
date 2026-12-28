# AnswerCheck: how a local business appears online

**Who it is for:** an owner, or a small agency, looking after how local businesses appear in AI answers, listings and reviews.

**Problem.** A study of nearly 350,000 locations of multi-location brands found ChatGPT recommends about 1.2% of them ([SOCi press release](https://natlawreview.com/press-releases/ai-search-recommends-only-12-local-businesses-rest-are-invisible)), and business details were only about 68% accurate on ChatGPT and Perplexity, though 100% on Gemini ([Search Engine Land](https://searchengineland.com/ai-local-visibility-report-2026-468085)). The study did not cover single clinics or shops, so that part is my assumption.

**What I think is missing.** One set of confirmed facts that every listing, answer and reply is checked against, so a wrong answer leads to the listing that may have caused it.

## Features

- **Today.** Three businesses, facts right, rating, calls and direction requests, and what to fix first, with links to the exact item.
- **AI answers.** Questions customers ask, three assistants, facts marked in the sentence as right or wrong, what is missing, six weeks of history, who else is named, and which listing shows the same mistake. Paste a real answer or add a question.
- **Listings.** Five listings compared with the confirmed facts on name, phone, area, hours, main service, photos and special days. Fix one detail, one listing or all. Merge a duplicate.
- **Reviews.** Inbox with rating, theme and waiting time, an editable draft for each review, signs that a review may not be real, themes over three months, and a message that asks every customer for an honest review.
- **Report.** This month against the month before, work done and what comes next. Prints on its own and downloads as CSV.

## Main flow to try

On Listings, open Edit facts and change the clinic's hours. Listings and answers turn wrong. Fix all, merge the duplicate, then run the weekly check on AI answers. Reply to Tanvi Rao, whose draft already uses the new hours, and open Report.

## How the state connects

One book holds the facts, listings, answers, reviews and a work log for each business. `logic.js` has the matching rules and one pure reducer with Undo. Counts, badges and totals are never stored. They are worked out from the same records each time. Tests check that they agree after every main action and after a long random run.

- The latest answers are always judged by today's facts. When a new check comes in, the older one keeps the facts of its own week, so history does not rewrite itself.
- "Facts right" means right out of facts stated. A fact that is left out is shown as missing, not as wrong.
- "Named" leaves out questions that already contain the business name.
- A clinic's reply is checked for words that could confirm someone is a patient. Rewards for reviews, asking for stars, and asking only happy customers are refused.

## Limits

- Everything is sample data for invented businesses. Assistants, listings, replies and the weekly check are simulated. Nothing is saved or sent, and the day starts at 18 Dec 2026.
- In the sample, an assistant repeats one listing and names the business when that listing covers the question. Real assistants use many sources, can take weeks to change, and may not change at all.
- Matching is by text. A reworded service reads as missing, and "does not offer root canal" still counts as a match. Hours are one range for every open day, and closing after midnight is not supported.
- Hindi names, letters stored in two ways and Hindi digits are matched. Hours written in Hindi words are not.
- The order in Fix first, five photos to be named and the review warning signs are my own judgement.

**Next.** Read listings through their official connections, and hours for each day of the week.
