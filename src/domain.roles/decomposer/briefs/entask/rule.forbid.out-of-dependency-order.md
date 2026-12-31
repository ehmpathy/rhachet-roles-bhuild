# rule.forbid.out-of-dependency-order

> **no peer may depend on a higher-numbered peer, at any level of the tasktree.**

the forbid peer of `rule.require.dependency-order-at-every-level`. that rule sets the order; this
names the shapes that break it, since a shape is what a reader can spot.

## .the forbidden shapes

| 👎 forbidden | example | 👍 instead |
|---|---|---|
| a major that depends on a higher major | an M1 task waits on an M2 task | swap the majors, or move the task to the major it serves |
| a minor that depends on a higher minor of its major | M2.1.1F waits on M2.2.1F | swap the minors |
| a patch that depends on a higher patch of its minor | M2.1.1F waits on M2.1.2F | swap the patches |
| a wait added between concurrent peers so the numbers read as time | M1.2.1B made to wait on M1.1.1B, with no file that proves it | cut the wait; concurrent peers take any order |
| a number set by priority, size, or "it feels first" between dependent peers | the urgent task numbered below the one it waits on | the dependency sets the number; priority shows elsewhere |
| a recut that fixes the order but leaves an old slug cited | M2.2.1F renamed, a dispatch still says the old slug | rename every reference, in the same change |
| a view that draws a dependent before what it waits on | a gantt bar for M2.1.2F left of M2.1.1F | redraw from the waits; if the waits say so, the tasktree is the defect |

a swap never hands a dispatched slug to a peer: the task that moves takes a fresh slug, and its old slug
is retired (`rule.require.freeze-a-task-slug-once-dispatched`).

## .the test

per pair of peers at each level:

> **"does the lower one depend on the higher one?"**

yes → forbidden. renumber. no → compliant, whether the higher one depends on the lower or neither
depends on the other.

## .enforcement

- any shape above = **blocker**

## .see also

- `rule.require.dependency-order-at-every-level` — the peer require, and the worked case
- `rule.forbid.incompliant-tasks` · `rule.require.task-slugs-by-milestone`
