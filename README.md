# Six product MVPs

**[Open the live demo](https://rishi-g.github.io/Product-mvp/)**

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

## How the screens work

Every tool answers one plain question with one picture you can tap: a parking lot, patients in rings, money as tokens, a proof board, a chat, a staircase. A dark panel then gives the single next thing to do. Base styles, drawn faces and form parts are in `src/shared` and `src/style.css`; each tool sets its own colours in its `app.css`.

## How it is built

React 19 and Vite, with no backend. Each product folder has `logic.js` (plain functions with the rules), `data.js` (sample data), `logic.test.js`, `App.jsx` (the screen), `app.css` and `Mini.jsx` (its picture on the home page). The rules never touch the screen, so they can move to a server later.

All names, vehicles, patients, invoices and candidates are invented. Nothing is saved or sent. These are MVPs: none has been tested with customers yet.
