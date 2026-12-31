# rule.require.declapract-upgrade-before-work-in-a-stale-repo

> **a repo whose last declapract upgrade is more than 3 months old gets a declapract upgrade as its
> first task, and every other task in that repo waits on it to build.**

a stale repo fails in ways that look like task defects: a runtime aws no longer accepts, a node the
build tools no longer run on, an old command name the shared verbs do not call, a pin a tool cannot
read. each one costs a diagnosis, a patch, and a detour; the upgrade cures them all at the source.

## .how

1. per repo the tasktree targets, read how old its last declapract upgrade is: the last `practs` commit on
   main, or the staleness the sprout gate reports
2. over 3 months → put it in the roadmap, as a task like any other: `M$N.$M.$O[FB]` "the declapract
   upgrade of <repo>", at the lowest number in its milestone, its own section, sized from the gap (a
   major runtime or framework bump is not nano), on the critical path where its repo is
3. every task in that repo takes a build wait on it
4. an upgrade already open counts: name its pull; never cut a second one
5. **kick it off the moment you detect it.** it waits on no other task and earns its place in any
   tasktree, so seed it to the coordinator then, before the roadmap is approved: every day it runs early
   is a day off the critical path

## .the test

> **"for each repo this tasktree touches, is its last declapract upgrade within 3 months?"**

no → the upgrade is a task, and it goes first in that repo

## .the worked case

a reservations tasktree of sandpine, a surf school. `sandpine/svc-lessons` ran node 14 and a
`nodejs14.x` lambda, far past 3 months behind. its upgrade was open but not in the tasktree as a wait,
and a later wait even put it behind the front door. the front door's prep deploy then failed on the
runtime aws refuses, and four gaps were filed against the shared deployer verbs, all of which the
upgrade cured. the recut then added the upgrade as M1.0.3B, with a build wait from the front door.

## .enforcement

- a task in a repo over 3 months stale with no declapract upgrade task before it = **blocker**
- an upgrade task that a task in its repo does not wait on = **blocker**

peer: `rule.forbid.work-in-a-stale-repo-before-its-upgrade` · `rule.forbid.bend-a-tool-to-a-stale-repo` · `rule.require.dependency-order-at-every-level` (role decomposer) · `rule.require.every-task-earns-its-place` (role decomposer)
