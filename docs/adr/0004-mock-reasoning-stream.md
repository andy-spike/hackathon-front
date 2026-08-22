---
Status: accepted
---

# Mock reasoning, no live model calls

The agent reasoning in the feed is mock text with a typewriter effect. No live model is called. We chose this because the app is frontend-only, and a live model needs keys and a server call. The reasoning UI is structured so a real stream can drop in later.

## Considered Options

- **Live model through the installed `@tanstack/ai` packages.** Deferred: needs keys and a server call, outside the frontend-only scope.
