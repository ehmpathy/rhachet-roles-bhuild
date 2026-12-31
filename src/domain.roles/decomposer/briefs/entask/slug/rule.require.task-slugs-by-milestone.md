# rule.require.task-slugs-by-milestone

> **a task's slug is its patch number plus its surface: `M$N.$M.$O` then `F` or `B`.**

```
M1.1.1B   major 1 · minor 1 · patch 1 · backend
M2.1.1F   major 2 · minor 1 · patch 1 · frontend
M2.1.2F   major 2 · minor 1 · patch 2 · frontend
```

shape: `^M[0-9]+\.[0-9]+\.[0-9]+[FB]$`. one label per task: no second slug beside it.

## .the milestone — which number

- the numbers are a dependency order at every level: majors among majors, minors among minors,
  patches among patches. a dependent peer takes the higher number; concurrent peers take any order
  (`rule.require.dependency-order-at-every-level`, declared there once)
- the major and minor are the milestones the task serves (`define.entaskment`); the patch is its
  place in sequence inside that minor
- a recut that moves a task renames it. every reference moves with it, in the same change

## .the surface — which letter

| letter | the task's benefit is watched | examples |
|---|---|---|
| **F** frontend | on a user's screen: an app, a website, a ui library | prerendered pages, a hand-off cta, a deep link screen, a surfer served the new site |
| **B** backend | anywhere else: a service, infra, the edge, ci, data | a front door with a request log, a reminder metric, a deploy job |

test: **"where does a user or operator watch this benefit work?"** on a screen → F. anywhere else → B.

a task reads by where its benefit is observed: a frontend benefit that needs a bucket is still F
(the bucket is its part).

## .why

- one label carries both facts a reader routes by: when it ships (the milestone) and which side it
  lands on (the letter), with no lookup table
- two slugs for one task (a position and an identity) make every reader translate between them

## .enforcement

- a task slug outside `M$N.$M.$O[FB]` = **blocker** (`rule.forbid.incompliant-tasks`)
- a second slug beside the patch slug (`F001`, `B002`, `T23`) = **blocker**
- a frontend benefit under `B`, or a backend benefit under `F` = **nitpick**

## .see also

- `define.entaskment` — what a task is, and the boundary of each tasktree level
- `howto.decompose-into-a-tasktree` — the tasktree these slugs fill
