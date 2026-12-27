# ADR-0012: Motion tokens and operator registry blocks

**Status:** accepted, 2026-12-27

## Decision

Sapphire adopts a restrained, zero-dependency CSS motion system and ships reusable
operator workflow patterns as vendored `/r/v4/` registry blocks under `blocks/`.

### Motion tokens

`css/tokens.css` declares four semantic easing curves and three durations on `:root`,
mapped in `css/tailwind.css` and documented in `DESIGN.md`:

- `--ease-snappy` (`cubic-bezier(0.2, 0, 0, 1)`) for micro-interactions such as hover,
  focus rings, active press, switches, and tabs.
- `--ease-out-expo` (`cubic-bezier(0.16, 1, 0.3, 1)`) for entrances such as dialogs,
  sheets, popovers, disclosures, and view reveals.
- `--ease-in-swift` (`cubic-bezier(0.4, 0, 1, 1)`) for exits that leave slightly faster
  than they enter.
- `--ease-spring` (`cubic-bezier(0.34, 1.25, 0.64, 1)`) for quiet confirmation states
  such as copy checkmarks and indicator settlement.
- `--duration-fast` (`140ms`), `--duration-base` (`200ms`), and `--duration-sheet` (`240ms`).

The existing shorthand tokens `--transition-fast`, `--transition-base`, and
`--transition-slow` compose these primitives so every existing component upgrades its
feel without adding runtime JavaScript or inflating component stylesheets. Sheet
entrances move from `500ms ease-in-out` to `var(--duration-sheet) var(--ease-out-expo)`
and exits reverse the slide in `var(--duration-fast)`. Accordion content animations
drop the invalid duplicate timing keyword and read `var(--transition-base)` directly.
Every motion rule continues to disable animations and transitions under
`@media (prefers-reduced-motion: reduce)`.

### Operator blocks in `/r/v4/`

The full `sapphire.css` bundle remains strictly within the 24 KiB gzip ceiling
(ADR-0003). Higher-level operational patterns—`status-dot`, `copy-value`,
`inline-confirm`, `split-inspector`, and `top-progress`—belong in `blocks/` and ship
through `/r/v4/` as self-contained registry blocks with their own token-driven CSS and
public behaviour tests. Placing them in `blocks/` gives consuming applications full
source ownership, keeps core `sapphire.css` lean, and avoids raising the shared CSS
budget.

### Reusable Design Studio skill

Before implementing multi-screen product interfaces on Sapphire, contributors may build
a lightweight, single-file 3-variant HTML design studio following
`skills/design-studio/SKILL.md` and `skills/design-studio/studio-template.html`.
Product-specific prototypes stay inside their consuming repositories; Sapphire owns only
the generic methodology and starter template.

## Compatibility

Adding motion custom properties to `css/tokens.css` extends the public CSS surface in a
backward-compatible minor release (`4.2.0`). Existing shorthand token names remain valid
and keep the same semantic roles. New operator blocks are additive `/r/v4/` registry
items with zero new runtime dependencies.

## Verification

- `token-check` verifies every new motion token is mapped in `css/tailwind.css` and
  agrees with `DESIGN.md`.
- `budget-check` verifies `sapphire.css` stays at or below 24,576 bytes gzipped.
- `api-check` verifies the `4.2.0` version increase, `CHANGELOG.md` entry, and
  regenerated `tooling/package/api-snapshot.json`.
- Unit tests cover every new block's public props, accessible roles, keyboard actions,
  and state transitions, alongside `check:registry`, `docs-check`, and `bun run gate`.
