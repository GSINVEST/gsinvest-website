---
title: Research principles — the gates a quant research hypothesis must pass before it goes live
slug: principles
lang: en
translation_of: principles
date: 2026-12-01
summary: Five research principles: set the bar before seeing results, deduct costs first, expect most ideas to fail, build risk limits in, keep it auditable. Not investment advice.
tldr:
  - Pass criteria and stopping rules are written before the backtest; changing them later must be justified on record.
  - Trading costs come first; an effect that disappears after costs is dropped.
  - Most hypotheses fail, and the reason each one was dropped is recorded.
  - Risk limits live in the system; proving a strategy live means an auditable process, not published returns.
faq:
  - q: Why don't you publish performance?
    a: Publishing performance can read as soliciting investment, and the firm is not a licensed securities investment advisory enterprise. Publishing details would also make the research worthless. We publish our methods instead, so anyone can examine how we decide.
  - q: What does proving a strategy with our own capital mean?
    a: A hypothesis that passes the research gates first goes live at small size with the firm's own capital, so real fills and costs test it. The whole process is recorded for internal audit.
  - q: Are these principles investment advice?
    a: No. This page describes how our research process is designed. It does not cover any security, signal or result.
---

Our quantitative research at Genesis International Capital follows five principles. Their purpose is to drop ideas that will not hold up in real trading as early as possible, not to find as many good-looking results as possible. This page describes methods only and is not investment advice.

## 1. Set the bar before seeing results

Before any backtest, each hypothesis gets a short research spec: the hypothesis, the data range, cost assumptions, pass criteria and stopping rules. The spec is version-controlled. Changing a criterion later requires a written reason and counts as a new attempt.

A bar set after seeing the results tends to land just low enough to pass. Writing it down first is the only way to know it was set without knowing the outcome.

## 2. Deduct trading costs first

Commissions, taxes, slippage and market impact are the first gate, not an afterthought. Many effects that look real are smaller than the cost of trading them. Cost estimates are deliberately conservative and stress-tested: does the conclusion still hold when costs go up?

## 3. Most hypotheses fail

Most hypotheses are dropped at some gate: costs, out-of-sample testing or robustness checks. The more combinations are tried, the more likely one looks good by chance, so the bar rises with the number of attempts, and every attempt is logged, including the failures.

The reason each hypothesis was dropped is recorded too, so the next similar idea can be checked against it.

## 4. Risk limits live in the system

Circuit breakers, trading limits around major events and position caps are built into the trading system. People can change the rules, but changes are reviewed and cannot be made on the fly during trading.

## 5. The process is auditable

Research specs, data snapshots, code versions and review records are all kept. Proving a strategy live with our own capital means a hypothesis that passes the research gates first goes live at small size, and the whole process can be audited internally. It does not mean publishing returns.

## Why we do not publish performance

Publishing performance can read as soliciting investment. The firm is not a licensed securities investment advisory enterprise, and we do not give investment advice or manage assets for others. Publishing research details would also make the research worthless. So we publish our methods instead, so anyone can examine how we decide rather than how much we made.

A longer write-up (in Chinese) is on our blog: [how we drop quant research hypotheses](/blog/how-we-kill-hypotheses/).
