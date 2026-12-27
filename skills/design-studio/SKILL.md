---
name: design-studio
description: Build a lightweight interactive 3-variant-per-screen HTML design studio on Sapphire UI tokens and record chosen design directions in a per-project docs/DESIGN.md source of truth.
---

# Sapphire Design Studio

Use this approach before designing or redesigning a product surface on Sapphire UI.
Define three project-specific design directions, explore them consistently across every
screen in one self-contained HTML studio, shortlist per screen, and capture the lasting
design decisions in a per-project `<project>/docs/DESIGN.md` artifact before implementing.

Read `DESIGN.md` and `skills/sapphire/SKILL.md` first so every prototype stays faithful to
Sapphire's palette, density, typography, reduced-motion, and accessibility contracts.

## 1. Inventory screens and cut copy

- Map the product journey into the smallest set of canonical screens (typically 4–10),
  merging redundant read-only views and dead routes.
- Audit banners, empty states, helper paragraphs, and dialogs. Cut explanatory prose by
  50–70% by replacing text walls with status indicators, scoped badges, inline edits, and
  direct confirmation controls.
- Record every hard domain invariant (security rules, mandatory steps, colour-scheme
  constraints) before sketching so no direction violates a product contract.

## 2. Create three project-specific directions (A / B / C)

Do not reuse a fixed template of three directions across unrelated products. For each
project or workstream, invent **three distinct, named design directions** tailored to its
domain, task gravity, and users—varying spatial architecture, navigation model, disclosure
grammar, density, and motion pacing (never cosmetic colour swaps):

- **Direction A** — one coherent hypothesis (for example, compact keyboard-first density,
  editorial document rhythm, or single-column mobile-first cards).
- **Direction B** — a genuinely different structural hypothesis (for example, guided
  visual progression, contextual sidebars, or progressive disclosure rails).
- **Direction C** — a third distinct hypothesis (for example, persistent split workbench,
  canvas-first workspace, or command-driven shell).

Apply those exact three named directions consistently across every screen in the studio so
reviewers can either adopt one system-wide or intentionally mix them per screen, and keep
using the chosen direction vocabulary throughout implementation.

## 3. Build one self-contained HTML studio

Start from `skills/design-studio/studio-template.html` and replace its placeholder
`DIRECTIONS` and `SCREENS` arrays with your project's own directions and screens:

- Scope Sapphire light or dark palette variables on a preview stage so the studio chrome
  does not clash with the viewer's host theme.
- Include only five studio controls: **Screen switcher**, **Direction A / B / C switcher**,
  **Desktop / 390px viewport toggle**, **Motion / Reduced-Motion toggle**, and **Per-screen
  Shortlist picker** with copyable `<project>/docs/DESIGN.md` draft export.
- Wire real micro-interactions on critical flows using Sapphire's motion tokens
  (`--ease-snappy`, `--ease-out-expo`, `--duration-fast`, `--duration-base`, `--duration-sheet`)
  and `blocks/` operator patterns (`status-dot`, `copy-value`, `inline-confirm`, `split-inspector`,
  `top-progress`) so reviewers feel real timing rather than static wireframes.
- Keep all product-specific studios inside the consuming repository, never in Sapphire.

## 4. Persist `<project>/docs/DESIGN.md` and deliver in phases

1. Lock one chosen direction per screen (mixing A, B, and C across screens is encouraged
   when each direction fits its task).
2. Create and maintain a per-project **`<project>/docs/DESIGN.md`** in the consuming repository as
   the durable source of truth for choices that code alone does not explain and that erode
   over time:
   - Named design directions explored and which direction(s) were chosen (and why).
   - Locked per-screen shortlist with layout, overlay, and disclosure conventions.
   - Visual taste, density targets, motion feel, copy voice, and explicit "do not regress"
     rules (such as no modal chains or no defensive helper paragraphs).
3. Extract reusable tokens, motion primitives, or registry blocks into Sapphire first
   (recording an ADR in `docs/adr/` and passing `bun run gate` and `budget-check`).
4. Implement the consuming product phase by phase: shell and CSS cleanup first, hero
   workflows next, remaining screens and visual/accessibility verification last.
