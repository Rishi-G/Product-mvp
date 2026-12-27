# Six product MVPs

Six small working products, each for one gap in a different industry. By Rishi Gautam, product design lead.

| Product | Industry | The gap |
|---|---|---|
| [LotLedger](src/apps/parking) | Parking | Operators see totals, not which shift lost the money |
| [ClaimReady](src/apps/health) | Healthcare | Cashless claims fail at discharge for reasons known earlier |
| [DueRight](src/apps/fintech) | Fintech | Small suppliers have rights but fear losing the buyer |
| [ProofHire](src/apps/hiring) | Recruitment | Polished resumes no longer show who can do the job |
| [AnswerCheck](src/apps/marketing) | Marketing | AI assistants skip or misstate local businesses |
| [AgentGate](src/apps/delivery) | Project delivery | AI agents launch before anyone checks the controls |

## Run it

```bash
npm install
npm run dev     # open the address it prints
npm test        # rules behind every product
npm run build   # static site in dist/
```

## One drawing for all six

Every product uses the same bar (`Bar` in `src/shared/ui.jsx`). Solid is what the record contains, red hatching is the gap, and an outline is something not there or not due. Each product's `bars.js` turns its data into bar segments and the sentence at the top, and `src/shared/bars.test.js` checks that the drawing matches the numbers.

## How it is built

React 19 and Vite, with no backend. Each product folder has `logic.js` (plain functions with the rules), `data.js` (sample data), `logic.test.js`, `bars.js` and `App.jsx` (the screen). The rules never touch the screen, so they can move to a server later.

All names, vehicles, patients, invoices and candidates are invented. Nothing is saved or sent. These are MVPs: none has been tested with customers yet.
