# Syndicate

A simulated trading app where the user creates AI investment agents that run a portfolio. Each agent follows one investment philosophy in one market.

## Language

**Agent**:
An AI investment agent the user creates. It follows one philosophy in one market and manages a share of the portfolio.
_Avoid_: bot, advisor, worker

**Roster**:
The set of agents the user has created, active or paused.
_Avoid_: channel, lineup, team, list

**Portfolio**:
The single simulated portfolio all agents work on.
_Avoid_: account, fund

**Philosophy**:
The investment philosophy an agent follows. It is a preset or the user's own words.
_Avoid_: strategy, system prompt

**Preset**:
A named, ready-made philosophy, such as Value (Buffett) or Global Macro (Soros).
_Avoid_: template, archetype

**Market**:
Where an agent trades: stocks, bonds, or crypto.
_Avoid_: asset class, exchange

**Risk profile**:
How aggressive an agent is: conservative, balanced, growth, or aggressive.
_Avoid_: risk level, risk tolerance

**Capital share**:
The percent of the portfolio an agent controls. It is the input the user sets.
_Avoid_: allocation

**Allocation**:
How the portfolio's value is spread across markets or agents. It is the result, not the input.
_Avoid_: split, distribution

**Constraint**:
A limit on an agent, such as a max cash level or a stop-loss.
_Avoid_: rule, guardrail

**Model**:
The AI model that powers an agent's reasoning, such as GPT-5.6 Sol.
_Avoid_: LLM, engine, backend

**Simulation**:
The mock trading run that produces reasoning and actions. It has play, pause, and speed control.
_Avoid_: engine, backtest

**Feed**:
The live stream of reasoning and actions on the home screen.
_Avoid_: activity log, timeline

**Reasoning**:
An agent's out-loud thinking, shown with a typewriter effect.
_Avoid_: thought, narrative, inner monologue

**Action**:
A trade event in the feed: buy, sell, rebalance, or alert.
_Avoid_: trade, transaction, order

**Position**:
What an agent currently holds: the asset and the amount.
_Avoid_: holding
