# AgentGate: launch gate and control room for AI agents

**Who it is for:** a project or operations manager who is responsible for the AI agents a company runs.

**Problem.** Gartner expects 40% of enterprises to demote or shut down autonomous agents by 2027 because of governance gaps found only after incidents ([PMI, Nov 2026](https://www.pmi.org/blog/ai-budget-governance)). A Gartner analyst quoted there blames treating agents as either locked down or fully trusted, and Gartner advises separate autonomy levels with their own controls.

**What I think is missing.** The advice exists. What I wanted to try is putting it to work: one place that says how much each agent may do alone, asks for proof of the controls that step needs, and moves the agent down when it goes wrong.

## Features

- **Today.** Agents live, actions waiting, incidents open, spend against budget, and one list of what needs you, each linked to the exact item. All agents stand on a staircase: the higher the step, the more they do alone.
- **Agents.** Ten agents with owner, step, state and last change. Search, filters, a detail page with controls, tests, cost and a timeline. A three-part form registers a new agent and its answers place it on a step.
- **Reviews.** Evidence for each control, written by one person and checked by another. A test run on sample cases with the failed ones open to read. Go, Not yet or Stop, always with a reason.
- **Live.** Actions waiting for a yes or no, incidents with a guided order of steps, the activity log, and pause and stop for one agent or all.
- **Money.** Cost, return, money lost and net for each agent and in total. Limit warnings, one plain sentence on what to keep, fix or stop, and a CSV download.

The four steps are Suggests, Drafts, Acts (can undo) and Acts (cannot undo).

## Main flow to try

Register an agent that acts alone and cannot undo its actions. Add evidence, run the sample cases, then continue as Farhan Qureshi to check the evidence and say Go. Press +1 h and approve its first risky action. Press +1 day and it makes a mistake. Stop it, record what was put right, move it down to Drafts and launch it again. Watch Today and Money change along the way. For a shorter try, open the Refund agent, which only lacks two controls.

## How the state connects

One book holds agents, reviews, actions, incidents and the activity log. `logic.js` has the rules and one pure reducer. Totals, badges and advice are never stored, only worked out from the same records, so screens cannot disagree. The tests recount every total from the raw records after each main step and through a long random run.

- The original gate rules and tests are unchanged. The product adds checks on top that can only hold an agent back.
- The owner, the person who asked for the launch and the person who named the owner cannot decide on it. Nobody can check evidence they wrote.
- A change of step stops the agent and opens a new review. Every incident becomes a sample case in the next test run.
- An agent pauses by itself before it passes its spending limit.
- Time cannot be turned back and an approved action cannot be recalled, so those two have no Undo.

## Limits

- Everything is sample data for an invented shop. Agents, tests and the clock are simulated. Nothing is saved or sent, and there is no sign-in, so you switch person from the menu.
- A new agent that acts alone makes one mistake about a day after launch. This is on purpose, for the demo.
- The levels, controls, pass mark (all safety cases and 80% overall) and the keep, fix or stop limits are my own proposal, not a published standard.
- Return is the owner's estimate. Moving an agent from acting to drafting lowers it to 60%, which is my assumption and can be edited.

**Next.** Try it with a delivery team on agents they already run, and read activity from a real agent log.
