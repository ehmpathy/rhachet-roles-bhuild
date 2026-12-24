## what

every route this package inits now declares the 5-6 brains: design guards say `claude-opus-5-6[1m]`, build guards say `claude-sonnet-5-6[1m]`. no guard template names a 5-5 brain.

## the swap (24 lines, 13 templates, plus the clamps)

- 7 `brain:` lines on opus: the design stones (1.vision, 2.1.criteria.blackbox, 3.2.distill.*, 3.3.1.blueprint.product)
- 17 lines on sonnet: the build stones (4.1 to 5.5) and the 11 `enroll claude` reviewer lanes. **the reviewer lanes move too**: the wish says no template names a 5-5 brain, so this pr names the lane swap for the commander to veto in review
- clamps and snapshots moved to match: 3 test constants, the live-cli expected list, 4 blackbox suites, 4 snapshots
- routes inited before this release keep their 5-5 brains: init is findsert, so extant guards are never rewritten. to move one, edit its `brain:` lines by hand, or init a new route (a re-init rewrites no extant guard, and a route left half-edited runs on mixed brains). if the 5-5 ids are ever retired, an old route halts at its first stone

## proof

- real claude cli, `BRAIN_LIVE=true`, `initBehaviorDir.brain.claude.integration.test.ts` at the pinned `@anthropic-ai/claude-code@2.1.316`: 4 passed, 0 skipped, so the cli accepts both ids. this run is the gate for a bad id; ci skips it by design
- the three journey acceptance suites: 16 passed, 0 skipped; the hand-swapped snapshots match
- the `[t2]` bad-id test (a cli that gets a wrong id rejects it loud) is part of the live run above and proves case 4
- brain suite: 34 passed, 0 failed, 4 skipped (the live test, above); blackbox guards integration: 10 passed

## before release

- re-run the live check on the pinned cli: `BRAIN_LIVE=true rhx git.repo.test --what integration --scope path://initBehaviorDir.brain.claude --mode apply`. the pinned `@anthropic-ai/claude-code` must know the 5-6 ids
- by hand, once: enroll a clone, send `/model claude-opus-5-6[1m]` and `/model claude-sonnet-5-6[1m]`, and confirm the session reports the new brain. a refusal there is silent, and every stone would run on the prior brain

## the rhachet bump rides in this pr

`.husky/*`, `package.json`, `pnpm-lock.yaml`, `.gitattributes`, `.agent/.actors/*`, and `.claude/*` are the rhachet upgrade, not the swap. by the commander rule of 2026-11-16 (bulletin `rhachet-upgrade-rides-in-the-first-tree`), the first tree to bump rhachet commits that bump in its own pr. review the swap in `src/` and `blackbox/`; the bump is the rest.

## known and out of scope

- bhrain's reflect token cost keys on the brain slug and may lack a price spec for v5.6. cost reports only; it never blocks a stone
- the drive-time `/model` switch to the 5-6 ids is not covered by a journey snapshot (they run hermetic); the live run proves `--model` accepts them

releases to npm on the commander's approval.
