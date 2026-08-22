---
Status: accepted
---

# Simulated trading, no real money

Syndicate trades a simulated portfolio. It never places a real order and holds no broker keys. We chose this because the app is a demo and a UI exercise; a real broker adds keys, compliance, and money at risk for no near-term gain.

## Considered Options

- **Real broker (Alpaca-style).** Rejected: needs API keys, compliance, and can lose real money.
- **Hybrid, simulated now and real later.** Kept open, not built.

## Consequences

All prices and returns are synthetic and are labeled as such. No real return is shown or implied.
