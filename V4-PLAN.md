# Sapphire UI 4.2 release

Version `4.2.0` adds the CSS motion primitives, tactile component timing refinements,
five `/r/v4/` operator blocks (`status-dot`, `copy-value`, `inline-confirm`,
`split-inspector`, `top-progress`), and the generalized `skills/design-studio/`
methodology recorded in [ADR-0012](docs/adr/0012-motion-and-operator-blocks.md).
Existing `4.1` consumers remain source- and style-compatible; `4.0` consumers still
follow [the 4.1 migration guide](docs/migrate-v4-1.md) (ADR-0011). Version `4.0.0` is
published. The registry stays at `/r/v4/`; the legacy `/r/` distribution remains frozen.

## Release checks

1. Run the fresh integrated gate (`bun run gate --force`), package/registry consumer
   smokes (`bun run test:release`), and production docs build (`bun run build:docs`) for
   `4.2.0`.
2. Push the candidate and verify remote CI passes `quality`, multi-browser `a11y`, and
   `ubuntu-24.04-arm` `visual` pin checks before tagging.
3. Publish `v4.2.0` through the tag workflow using trusted publishing and provenance;
   installs, builds and tests use Bun.
4. Verify the npm artifact, automated catalogue deployment and production registry with
   the published consumer smoke.

Publication, production deployment and consumer verification remain open until those
checks pass. Local checks alone do not establish release completion.

The CSS ceiling remains 24 KiB as recorded in ADR-0003. Visual pins change only through
reviewed `bun run pin` updates; existing approved pins remain intact.
