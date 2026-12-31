# howto.decompose-into-a-tasktree

## .what

whatever was decomposed, its tasks come out in one shape: a **tasktree**, whose nodes are numbered
`M$N.$M[.$O]`. **every patch is a release, so every tasktree is a rollout.** the number says where a
release sits in time and how much it matters, at a glance. the cut itself is **entaskment**
(`define.entaskment`).

| level | shape | contains |
|---|---|---|
| major | `M$N` | a big behavioral accomplishment: a condition a human could check and say "that works now" (`rule.forbid.overpacked-majors`) |
| minor | `M$N.$M` | a smaller behavioral milestone inside its major, reached when its patches have released |
| patch | `M$N.$M.$O[FB]` | **one task: one benefit, one repo, one pull, one release** (`rule.require.decompose-by-release-and-benefit`) |

a task's slug **is** its patch number plus its surface: `M2.1.1F` (frontend), `M1.2.1B` (backend)
(`rule.require.task-slugs-by-milestone`). one label per task: the milestone sets the order, the
letter sets the surface. a recut that moves a task renames it, and every reference with it.

an apply, a publish, or a dns move is a step inside its task's release, listed in the task, never a
number of its own. it is no human step: a clone runs prep applies via the deployer skills, and cicd
runs prod applies on release. the human's one step per task is its shipgate, marked `👇`
(`define.shippable-and-shipgate`, role shepherd).
`M0` carries decision releases, never tasks.

**size each task in the tasktree**: its code days, and its release days after the code lands. the
tasktree owns the size; the roadmap draws it, never predicts it.

**a code size is clone time, never human time.** size each task by what a clone needs, not what
a person would. release days (review, applies, the shipgate) do not shrink with clone speed,
so they keep their own count.

**the tasktree carries no dates.** the shepherd's roadmap lays each task on the calendar, from the sizes
and the waits (`define.decomposer-shepherd-intersection`).

**every task earns its place** (`rule.require.every-task-earns-its-place`): name who is harmed on
this wish's path if the task is cut, or cut it.

**every dependency is in the tasktree.** work the tasktree waits on is a task of the tasktree, even where its
own issue already exists: the task links the issue. only the wish's fast follows sit apart, as the
last major.

**size each task by its benefit, never by its parts**, and bound it from both sides:
- **over-entaskment**: a part (config, infra, a util, a harness, a check, a read) cut as a task. it
  rides the first task whose benefit needs it (`rule.forbid.over-entaskment`)
- **under-entaskment**: two tasks fused into one. a benefit that needs two repos is two tasks,
  joined by a `⟵`; a second pull in one repo for a later env (a flag, a var, a record flip) is a
  second task (`rule.forbid.under-entaskment`)

**no part sits in two tasks, and the tasks build at once only where their code is apart.** a task
whose code builds on another's files (a layout it mounts in, a config it reads, a value it changes)
waits for it, marked `⟵`. where that code is already written (an open pull), the task branches from
its head and only its merge waits: a prove wait, not a build wait. the tasktree's wall time is its
**critical path** (never "critical run"): the longest chain of sized tasks joined by `⟵`.

**a wait is a proof the release needs, never a nice-to-have first.** a benefit no user sees (an
attribution sensor, a metric) does not gate the cutover; a short gap after it is accepted, and
the task releases beside or after it.

## .the two terms

| term | means | never |
|---|---|---|
| **release** | one patch of the tasktree, or one `M0` call: one change shipped, to code or to a decision record | a kind of tasktree; a synonym for rollout |
| **rollout** | the whole tasktree: the sequence of its releases | a synonym for release |

a rollout is composed of releases. a release is never composed of a rollout.

## .the rules

- **start at `M0`.** `M0` is always the greenlight: the human calls every later major waits on.
  each one is a release too, of a decision record (an amended wish, a fulcrum verdict)
- **dependency order at every level** (`rule.require.dependency-order-at-every-level`). majors
  among majors, minors among minors, patches among patches: a dependent peer takes the higher
  number; concurrent peers take any order
- **peers build in parallel, unless one builds on the other.** a task waits on another where its
  benefit cannot be proven without that release, or where its code builds on that task's files; mark
  the wait `⟵ M$N.$M.$O[FB]`, always on a lower number. an unmarked task starts at once
- **the tasktree is the order.** a dependency table beside it carries only the proof of each wait (the
  consumer file), keyed by task slug, never a second order
- **nice-to-haves take the high numbers.** they come last and can be cut without a renumber
- **one accomplishment per major.** a second accomplishment is a second major, never a minor packed
  under the first (`rule.forbid.overpacked-majors`)
- **mark the directional majors.** a major drawn only to show where the work goes next is marked
  `directional` and never dispatched (`rule.require.directional-work-marked-and-undispatched`)
- **draw the screens before the tasktree is approved.** a tasktree with a frontend task carries options and
  an endpoint census per screen (`rule.require.screen-options-census-their-endpoints`)
- **mark the human steps.** `👇` on a step only a human may take (the shipgate), so the gates
  read at a glance. an apply is never one. `😶` marks a clone's own step (a prep apply, a
  publish); `⚙️` a step cicd runs on release
- **title each dispatch by its slug**: `[M2.1.1F] …` (`rule.require.task-title-carries-its-slug`)
- **say task, never ticket** (`rule.forbid.term=ticket`)

## .two kinds of rollout: cutover vs sliced

both are rollouts, released number by number. they differ by what a major names.

| kind | a major names | users see the behavior |
|---|---|---|
| **cutover rollout** | a phase | at one cutover; every earlier release lands dark |
| **sliced rollout** | a behavior slice a user can see | at each major |

### cutover rollout

the behavior is built across repos, one task per repo release, proven on prep, then switched on for
users at one cutover — itself a task in the one repo that owns the switch.
its majors follow the default template, each named in the tasktree by the behavior it accomplishes:

```
M0 greenlight      the human calls (wish, design forks only a human owns)
M1 foundations     what the build stands on, live on prod with no user-visible change
M2 preparation     the behavior works end to end on prep, one minor per behavioral milestone
M3 production      the cutover, and the live check after it
M5 fast follows    what the cutover does not need, in priority order (M4 skipped, to end odd)
```

stick to the default, and `M4` is always skipped.

a foundation is still a task only if its release delivers a benefit (an operator who reads a new
log, a lever that swaps an origin); a host, a test harness, or a bucket with no benefit of its own
is a part of the first task that stands on it.

### sliced rollout

each major is the next behavior a user gets value from, live. foundations live inside the first
slice that needs them, never as a major of their own.

```
M0 greenlight      the human calls
M1 first slice     the smallest behavior a user gets value from, live
M2 next slice      the next behavior on top, live
…
M$N last slice     the behavior the wish names, complete; fast follows come after it
```

| sign | cutover | sliced |
|---|---|---|
| one switch moment (dns, a migration, a flag flip) | ✅ | — |
| each increment useful to a user alone | — | ✅ |
| work across repos that must go live together | ✅ | — |

## .the test

read the tasktree aloud from the top: each major should name one big behavioral accomplishment, each
minor a smaller milestone its patches reach, and each patch one task named `M$N.$M.$O[FB]`: one
benefit, one repo, one pull, one release. no part should sit in two tasks, each `⟵` should point at a
lower number and be a wait no cut could remove, each task should carry a size, every task the tasktree
waits on should be in it, and every 👇 should be a call no driver could make
(`rule.forbid.incompliant-tasks`).

## .the human gate

the guard of the stone that yields the tasktree carries the `approved?` judge, so a human reviews the
tasktree before any task is dispatched. a shepherded route gets it from `behavior.upgrade.for.shepherd`; on
any other route, the decomposer adds it:

```yaml
judges:
  - rhx route.stone.judge --mechanism approved? --stone $stone --route $route
```

a tasktree that no human reviewed dispatches its mistakes to every crew downstream.

hand the reviewer the tasktree drawn as a roadmap, one new version per change (`howto.render-a-roadmap`,
role shepherd). the page derives the critical path from the sizes and waits, so a wrong wait shows
before review.

## .example

a tasktree for the `spot-forecast-widget` initiative of sandpine, a surf school: a
cutover rollout across four repos (`sandpine/app-surf-web`, `sandpine/svc-lessons`,
`sandpine/svc-forecast`, `sandpine/infrastructure`), thirteen tasks, one per repo release, each
sized. the prerequisites first filed as their own issues are tasks of the tasktree. the ui kit is
vendored in `app-surf-web`, so it is no wait.

```
├─ M2 preparation: the swell forecast widget works end to end on prep
│  ├─ M2.1 prep site serves the prerendered forecast widget
│  │  ├─ M2.1.1F prerendered forecast widget (app-surf-web) ⟵ M1.1.1B
│  │  └─ M2.1.2F the bucket origin; prep site on the bucket (infrastructure) ⟵ M2.1.1F
```

## .see also

- `define.entaskment` — the term, the boundary of each level, the two errors
- `define.decomposer-shepherd-intersection` — where the tasktree ends and the roadmap begins
- `howto.draw-screen-options-and-census-their-endpoints` — the screens drawn before approval
