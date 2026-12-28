# ProofHire: proof before polish

**Who it is for:** a recruiter or hiring manager with too many good-looking resumes.

**Problem.** In one 2026 study 92% of recruiting leaders called AI-written resumes commonplace, and only about a third were highly confident a resume shows real ability ([Deel, citing Criteria Corp](https://www.deel.com/deel-works/ai-resume-crisis)). In a Greenhouse survey, 90% of US employers thought they may have rejected real people as fake ([HR Dive](https://www.hrdive.com/news/job-candidates-ai-usage-is-obscuring-their-viability-report-finds/875232/)).

**What I think is missing.** A ranking that separates what is claimed from what is shown, and tells the interviewer what to ask. Everyone stays on the list. A person decides who moves on.

## Features

- **Today.** Who is waiting on us and for how long, interviews today, offers awaiting reply and roles at risk. Each line opens the exact item.
- **Jobs.** Roles with weighted skills, stage counts and a fill-by date. A word check marks vague or possibly biased words and says why.
- **Candidates.** The proof board: faces across, skills down, one icon per kind of proof. Also the seven stages as columns or a list, and a page per person with proof on file, notes, history and one clear next step.
- **Interviews.** Booking with a clash check, a kit whose questions come from the missing proof, and scorecards that stay hidden until you send in your own. Then they appear side by side, with large differences marked.
- **Reports.** Time in each stage, where people wait, proof by source, offer results and a fairness check. Each has one plain sentence and a CSV download.

## Main flow to try

Create a role in Jobs. Add a candidate who only claims a skill. Ask for proof, then add a work link and watch the rank change on the board. Book an interview, move the sample clock to its start, use the kit and send in two scorecards. Compare them, make an offer and record a yes. Today, Jobs and Reports have all changed.

## How the state connects

One book holds roles, people, interviews and offers. `logic.js` has the rules and one pure reducer. Percent proven, rank, whose turn it is, badges, risk and every report are worked out from the same records each time, never stored. The sample book is made by playing past actions through the same rules. The tests check that all totals agree after every step of the main flow and after a long random run of actions.

- Real proof answers an open request, changes the rank and removes that question from later kits.
- The last scorecard moves a person to Decision. It never decides for you.
- A yes to an offer fills an opening. When a role is full, the people still waiting show up on Today, so that someone tells them.
- Setting someone aside needs a reason and stays open work until they have been told. They can always be brought back.

## Limits

- All people, companies, links and amounts are sample data. The clock, the calendars and switching between interviewers are simulated. Changes live in memory only and no message is sent.
- The proof values (20, 60, 80 and 100%), the role risk rule, the five day reminder and the group size of 10 are my own judgement, not research.
- The word check is a short list I wrote. It misses things and can mark a word that is fine.
- The fairness check compares source and public portfolio only. The product stores no gender, age, religion, caste or health, so it cannot show bias on those.
- Roles cannot be paused and an open offer cannot be changed, except with Undo.

**Next.** Test whether proof scores agree with later work results, and check for unfair effects before any real use.
