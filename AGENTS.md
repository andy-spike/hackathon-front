# AGENTS.md

## Docs

- **PRODUCT.md** is the product truth: users, purpose, capabilities, brand. Read it before changing screens, features, agent fields, presets, markets, models, brand, or tone. Read it before writing copy that makes claims. Update it in the same change when a confirmed product decision changes.
- **CONTEXT.md** is the domain language. Use its words in code, routes, and copy. When a change or a user message uses a conflicting term, name the conflict and fix the source doc, not the code.
- **docs/adr/** holds accepted decisions and why: trading mode, portfolio structure, visual world, reasoning source. Read the matching ADR before changing any of these. To reverse one, write a new ADR that supersedes it. Write a new ADR only when a decision is hard to reverse, surprising, and a real trade-off.

## Rules

- One word, one meaning. Terminology fixes land in CONTEXT.md.
- Docs update inline with the change that made them stale.
- Commands live in `package.json` scripts. Use them as written.
