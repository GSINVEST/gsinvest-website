---
title: What we do — principal investment research, an AI engineering platform and data engineering
slug: business
lang: en
translation_of: business
date: 2026-12-01
summary: Principal investment research with our own capital, the Genesis Deck AI engineering platform, data engineering and AI consulting. No investment advice or outside money.
tldr:
  - Research and trading use only the firm's own capital. We take no outside money and give no investment advice.
  - Genesis Deck is the AI work platform we build and use every day inside the firm.
  - Research data sits in a layered data lake, with a daily check that every table is up to date.
  - Consulting covers AI and data engineering only, never analysis of securities.
faq:
  - q: Do you give investment advice or stock recommendations?
    a: No. The firm is not a licensed securities investment advisory enterprise. This site and our articles do not discuss individual securities, market forecasts or investment advice.
  - q: Can I invest with you or have you manage my money?
    a: No. We only research and trade the firm's own capital. We do not manage assets for others or raise outside funds.
  - q: Is Genesis Deck available to other companies?
    a: For now it is used inside the firm. A pilot for professional-services firms is being planned, and we will announce details on this site.
  - q: What does the AI and data engineering consulting cover?
    a: Helping companies adopt AI work platforms and data pipelines, and set up processes to check AI-produced work. It does not include analysis or recommendations on securities.
---

Genesis International Capital (GS Genesis) is a fintech firm founded in Taichung, Taiwan, in 2025. We have three lines of work: research and trading with the firm's own capital, Genesis Deck (an AI engineering platform we build ourselves), and the data infrastructure behind our research. We also offer AI and data engineering consulting.

## Principal investment research

We research and trade Taiwan equities, futures and overseas stocks systematically, with the firm's own capital only. Research and going live both pass gates that are set in advance:

- **Research gates**: pass criteria and stopping rules are written before any backtest, trading costs are deducted first, and out-of-sample testing comes last. See our [research principles](/en/principles/).
- **Risk gates**: cost stress tests, trading limits around major events and automatic pauses after consecutive losses are built into the system, not left to judgment in the moment.

We do not manage money for others, give investment advice or publish performance. Publishing performance can read as solicitation, and publishing research details would make the research worthless.

## Genesis Deck, our AI engineering platform

Genesis Deck is the AI work platform we build and use every day inside the firm. Most of our software is written by AI agents, so the platform is designed to make that work checkable and its cost traceable:

| Feature | What it does |
|---|---|
| Skills | Recurring workflows are written down once and loaded only when an AI agent needs them |
| Evidence for completion | A "done" report must include what changed, how it was verified and the actual output; UI work adds a recording, and a person approves it |
| Per-task settings | Coding, writing reports and code review each run with their own settings |
| Cost tracking | AI usage, compute power and CI costs on one ledger |
| Tiered alerts | Alerts are graded by severity and can escalate to a phone call |
| Post-quantum cryptography | Rolled out in stages, highest-risk links first |

We write about this work on our blog (in Chinese), for example how we [check work handed in by AI agents](/blog/evidence-before-done/) and how we [load workflow skills only when needed](/blog/skills-progressive-disclosure/).

## Data engineering

Research data lives in a layered data lake:

- **Bronze**: data exactly as received, so every value can be traced to its source.
- **Silver**: consistent formats, corrected errors and aligned trading days.
- **Gold**: the tables research actually uses.

Every table is checked daily and raises an alert if it was not updated. Tables are built to avoid look-ahead bias, so each row only uses information that was public at the time. Third-party data is used for internal research within its licence and is never resold or redistributed.

## AI and data engineering consulting

We offer the engineering methods we have proven internally to other companies: adopting AI work platforms, building data pipelines and designing how AI-produced work is checked. Consulting does not include analysis or recommendations on securities.

## What we do not do

| We do not | Why |
|---|---|
| Manage money for others | We trade the firm's own capital only |
| Give investment advice or stock picks | The firm is not a licensed advisory enterprise |
| Raise outside funds | We take no outside money |
| Publish performance | It can read as solicitation, and it would expose our research |
