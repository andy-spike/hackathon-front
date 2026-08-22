---
Status: accepted
Supersedes: ADR-0003
---

# Night Desk visual world, replacing Signal Bench

Signal Bench shipped as specified and was unreadable: plates, wells, etched grids, glowing traces and 13px tracked-out caps, three columns of them at once. Night Desk replaces it — a trading desk after hours. One flat near-black ground, hairline borders, 15px sentence-case Archivo, JetBrains Mono figures, and orange held back for live state and actions. The density was not a defect in the build; it was the tone commitment ("dense, numbers-first") built faithfully, so the commitment goes with it.

## Consequences

- The density commitment leaves PRODUCT.md. Progressive disclosure replaces show-everything: Market rows expand in place, full allocation moves off Home to Portfolio, and Home carries one focus pane instead of three columns.
- Orange stops being surface decoration. Traces are hairline, no glow, no grid, and stay ink until the agent is live. Green is still banned: gains read orange, losses steel.
- "Channel" leaves the vocabulary. CH01 badges go, "Mute channel" becomes "Pause agent", "Channel feed" becomes "Activity". Roster enters the vocabulary (see CONTEXT.md).
- The signature moment survives, quieter. Reasoning still types out and still resolves into a stamped action; the orange wash and the blur are replaced by a short settle.
- ADR 0002 still holds. The roster rail is navigation, not the hero: Home opens on the combined feed of every agent under a thin portfolio value strip, and selecting an agent only filters that feed.
- Chrome stays web-native — normal page scroll, no app shell — with the roster rail sticky under the header.
- What we take from Grok Bot is the look. Its interaction model, where you message one named specialist like a teammate, contradicts ADR 0002 and needs its own ADR before anyone builds it.
- `src/lib/sim.ts` is untouched. The simulation, the presets and the selectors are world-independent; only the skin is replaced.

## Considered Options

- **Polish Signal Bench.** Soften the bevels, cut a column, raise the type size. Rejected: the world was doing exactly what it was told to do, and a half-measure keeps the plates while losing the reason for them.
- **App shell chrome**, with a fixed viewport and independently scrolling panes. Recommended and rejected by the user: page scroll is the safer read for a browser mockup.
