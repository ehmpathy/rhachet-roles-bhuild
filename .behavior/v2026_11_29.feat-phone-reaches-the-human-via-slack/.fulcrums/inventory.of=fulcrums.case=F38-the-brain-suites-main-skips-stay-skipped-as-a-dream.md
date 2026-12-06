# F38 — the brain suites main skips stay skipped, caught as a dream

- rework: clean
- confidence: 70% — the stone forbids skips; this route leaves eight in place
- status: open for the commander

## .the fork

5.3.verification says to remove each skip and make it pass. eight suites carry a `describe.skip` or `given.runIf` from main, none touched by this branch: two decomposer brain suites, one `initBehaviorDir` brain suite, five behaver review acceptance suites. each calls a paid brain (a `claude` cli or an api brain) on every run.

| option | cost |
|---|---|
| unskip all eight here | every default test run pays for brain calls; a test-policy change across three roles rides a slack pr |
| **leave them, caught as a dream** (taken) | eight suites still read as coverage that is not run |

## .taken, why

the paid run is a release-gate decision the human owns, and the shape of the fix (a named brain suite a gate runs on purpose) is a change to how the repo runs tests, not to this wish. the two skips that cost only a token were unskipped here, since they cost naught but a key.

## .rework, why clean

each unskip is one line per file; the dream records the shape: `.dream/v2026_11_30.test.unskip-the-suites-main-skips.md`.

## .where

`src/domain.roles/decomposer/skills/decompose.behavior.brain.case1.integration.test.ts`, `src/domain.operations/behavior/decompose/imaginePlan.brain.case1.integration.test.ts`, `src/domain.operations/behavior/init/initBehaviorDir.brain.claude.integration.test.ts`, `blackbox/role=behaver/skill.review.*.acceptance.test.ts`

## .verdict

open — the commander rules whether the brain suites move to a gate command, or unskip in the default run.
