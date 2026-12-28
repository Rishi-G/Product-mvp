# Six product MVPs

**[Open the live demo](https://rishi-g.github.io/Product-mvp/)**

Six working products for six industries, each with five connected screens. By Rishi Gautam, product design lead.

| Product | Industry | Who it is for | Screens |
|---|---|---|---|
| [LotLedger](src/apps/parking) | Parking | Manager and gate staff of a paid lot | Live, Gates (plate reads), Sessions, Tickets, Money |
| [ClaimReady](src/apps/health) | Healthcare | Cashless insurance desk of a hospital | Desk, Admissions, Claims, Rejections, Reports |
| [DueRight](src/apps/fintech) | Fintech | Owner of a small supply business | Today, Collect, Money loss, Stock, Reports |
| [ProofHire](src/apps/hiring) | Recruitment | Recruiter or hiring manager | Today, Jobs, Candidates, Interviews, Reports |
| [AnswerCheck](src/apps/marketing) | Marketing | Whoever looks after local businesses online | Today, AI answers, Listings, Reviews, Report |
| [AgentGate](src/apps/delivery) | Project delivery | Manager responsible for a company's AI agents | Today, Agents, Reviews, Live, Money |

Each folder has its own README with the problem, sources, main flows and limits.

## Run it

```bash
npm install
npm run dev     # open the address it prints
npm test        # rules behind every product
npm run build   # static site in dist/
```

## How the screens work

The screens of a product share one state. An action on one changes the others: a car let in at the gate appears on the live map, becomes an overstay when time passes, and its payment shows up in the money screen. The first screen of each product says what needs attention now and links straight to it.

## How it is built

React 19 and Vite, with no backend, coded with AI assistance. Each product folder has `logic.js` (plain functions with the rules), `data.js` (sample data), `logic.test.js`, the screens, and `app.css`. The shared frame, form parts and drawn faces are in `src/shared`. The rules never touch the screen, so they can move to a server later. Cameras, insurers, assistants and payments are simulated.

All names, vehicles, patients, invoices and candidates are invented. Nothing is saved or sent. These are MVPs: none has been tested with customers yet.
