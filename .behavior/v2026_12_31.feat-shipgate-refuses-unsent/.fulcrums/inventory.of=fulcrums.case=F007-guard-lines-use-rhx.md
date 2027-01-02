---
rework: clean
revoke: two-way
confidence: 85%
verdict: null
---
# the judge lines of the guards read `rhx route.ship.judge`, and not `$rhachet run --repo bhuild`

## the fork

the extant judge lines of the guards read `$rhachet run --repo bhrain --skill …`. the new lines can read:

- a. `rhx route.ship.judge …`, the short form of the repo's own skills, which is what a driver types
- b. `$rhachet run --repo bhuild --skill route.ship.judge …`, the form of the extant lines

## taken

a. the vision, as approved, shows `rhx`, and a guard runs it through a shell where `rhx` is found.

## rework, why

clean: three lines of two templates, and one clamp in `templates.tail.integration.test.ts`.

## revoke, why

two-way: a template is copied into a route at init; a change of it reaches a later route only.

## confidence, why low

85%: a foreign guard that copies the line runs in a repo where `rhx` may be absent. the clamp reads the line as shipped.

## where

`src/domain.operations/behavior/init/templates/6.preship.guard`, `7.3.release.guard`.
