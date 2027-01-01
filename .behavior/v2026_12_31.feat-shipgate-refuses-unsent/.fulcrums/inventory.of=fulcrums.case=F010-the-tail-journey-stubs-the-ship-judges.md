---
rework: clean
revoke: two-way
disputes: repo-rules/i003/blocker.2
confidence: 80%
verdict: null
---
# the tail journey stubs the ship judges, and the ship judge journey walks them live

## the fork

`rule.forbid.live-review-rosters-in-acceptance-journeys` asks that a journey stub the review rosters and test them
apart. the tail journey walks the tail stones through the bhrain driver. the guards of those stones now carry ship
judges, which read the live pull, the reviews, and the radio queue. the journey can:

- a. walk the judges live, so the tail journey needs a pull, a remote, and a radio
- b. stub the judges to pass, and walk each judge live in its own journey

## taken

b, and it is disputed: a judge is a command that reads one fact, and no review roster. a temp repo has no pull, no
remote and no radio, so a live judge can only refuse, and the journey would prove naught of the guard it walks. the
live judges are walked in `skill.route.ship.judge.journey.acceptance.test.ts` (its guards, its gate, its refusal and pass),
and in the cli acceptance test.

- reachable: no. the rule names review rosters; a ship judge is no reviewer, and a run of the real judge needs a pull
  that a temp repo cannot have.
- rational: no. a stub of a judge here cannot hide a defect, since the judge is walked live in its own journey.
- relevant: no. the rule exists to keep a suite inside its time budget; a judge is one call, so the cost it saves is nil.
- baseless: no. the rule text names review rosters, and the judge journey and the judge cli test walk each judge live.
- reckless: no. a test helper is cheap to put back, and a wrong dispute costs one clean rework.
- orphaned: no. none, the rule is this repo's own and is left as it reads; the judges are walked live in `skill.route.ship.judge.journey.acceptance.test.ts`.

## rework, why

clean: one helper, `asGuardWithShipJudgesStubbed`, and the journeys that call it.

## revoke, why

two-way: a test helper is read by the next writer, and no record keeps it.

## confidence, why low

80%: the rule reads "review roster" and the reviewer read a judge as one. a reader may weigh the letter of the rule over
its cost reason.

## where

`blackbox/role=behaver/.test/skill.init.behavior.guards.journey.ts`, `asGuardWithShipJudgesStubbed`.
