---
name: design-studio
description: Build a lightweight interactive 3-variant-per-screen HTML design studio on Sapphire UI tokens before implementing product screens.
---

# Sapphire Design Studio

Use this approach before redesigning a product surface or multi-screen workflow on Sapphire UI.
Explore three distinct layout and interaction directions per screen in one self-contained HTML
file, review and shortlist per screen, then record an ADR and build in phases.

Read `DESIGN.md` and `skills/sapphire/SKILL.md` first so every prototype stays faithful to
Sapphire's palette, density, typography, reduced-motion, and accessibility contracts.

## 1. Inventory screens and cut copy

- Map the full product journey into the smallest set of canonical screens (typically 4–10),
  merging redundant read-only views and dead routes.
- Audit every banner, empty state, helper paragraph, and dialog. Cut prose by 50–70% by
  replacing explanatory walls with status indicators, scoped badges, inline edits, and direct
  confirmation controls.
- Record every hard domain invariant (security rules, mandatory steps, scheme constraints) before
  sketching so no variant violates a contract.

## 2. Define three distinct directions per screen

Give every screen three genuinely different spatial and interaction choices—never cosmetic color
swaps—so reviewers can either adopt one system-wide or mix and match per screen:

| Variant | Direction | Core pattern |
| --- | --- | --- |
| **A** | **Precision** | Collapsible sidebar, dense hairline rows, faceted filters, inline confirmation popovers. |
| **B** | **Guided Rail** | Open canvas, visual milestone rails, relationship diagrams, timeline cards. |
| **C** | **Split Inspector** | Master-detail split panes (zero modal ping-pong), inline drawers/vaults, keyboard focus. |

## 3. Build one self-contained HTML studio

Start from `skills/design-studio/studio-template.html`. Keep the prototype lightweight and fast:

- Scope Sapphire light or dark palette variables on a preview container so the studio wrapper
  does not clash with the viewer's host theme.
- Include only five studio controls: **Screen switcher**, **Variant A / B / C switcher**,
  **Desktop / 390px viewport toggle**, **Motion / Reduced-Motion toggle**, and **Per-screen
  Shortlist picker** with copyable summary export.
- Wire real micro-interactions on the critical flows using Sapphire's motion tokens
  (`--ease-snappy`, `--ease-out-expo`, `--duration-fast`, `--duration-base`, `--duration-sheet`)
  and `blocks/` operator patterns (`status-dot`, `copy-value`, `inline-confirm`, `split-inspector`,
  `top-progress`) so reviewers feel the timing rather than staring at static wireframes.
- Keep all domain-specific prototypes inside the consuming product repository, never in Sapphire.

## 4. Shortlist, record ADR, and phase delivery

1. Lock one variant per screen (mixing A, B, and C across screens is encouraged when each fits its
   task).
2. Extract reusable tokens, motion curves, or primitives into Sapphire first (recording an ADR in
   `docs/adr/` and checking `bun run gate` and CSS budget).
3. Implement the product screens phase by phase: shell and CSS cleanup first, hero workflows next,
   remaining screens and visual/a11y verification last.
