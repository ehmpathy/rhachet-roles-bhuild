# define.entaskment

## .what

**entaskment** = the act that groups parts into **tasks**: the units that ship, one crew each. to
**entask** is to group decomposed parts into tasks. what comes out is the **tasktree**.

## .entaskment is not decomposition

| act | cuts | into | its errors |
|---|---|---|---|
| **decomposition** | whatever has parts: a concept, a wish, a problem, a benefit | parts (a bucket, an edge table, a cookie seam) | a part that hides two concepts, or a concept left unbroken |
| **entaskment** | the parts | tasks, each one release | over-entaskment, under-entaskment |

the two run in sequence: decompose first, then entask. they are independent: a fine decomposition
may entask into one task (`M2.1.1F` carries dozens of parts and one release). so a fine
decomposition is never an over-entaskment, and the boundary of a task is set by its release,
never by the grain of its parts.

**task** is the one word for the unit, from the cut to the dispatch (`radio.task.push`,
`radio.task.pull`). `ticket` is forbidden (`rule.forbid.term=ticket`).

## .the boundary of each level of the tasktree

the tasktree is numbered `M$N.$M.$O` (`howto.decompose-into-a-tasktree`). each level has one boundary,
and only the patch is a task.

| level | shape | bounded by | a task? |
|---|---|---|---|
| major | `M$N` | a big behavioral accomplishment: a condition a human checks and says "that works now" | no, a milestone |
| minor | `M$N.$M` | a smaller behavioral milestone inside its major, reached when its patches release | no, a milestone |
| patch | `M$N.$M.$O` + `F` or `B` | **one benefit, one repo, one pull, one release** | **yes: one patch is one task** |

- an apply, a publish, or a dns move is bounded by its task's release: a step inside it, never a
  number. a clone or cicd runs it; the human's step is the shipgate (`👇`)
- `M0` carries decision releases (the human's calls), never tasks
- a part (config, infra, a util, a harness, a check, a read) is bounded by the first task whose
  benefit needs it: never a task of its own

## .the two errors

the patch boundary is cut wrong in exactly two directions:

| error | the cut | the tell | the rule |
|---|---|---|---|
| **over-entaskment** | a part cut as a task | at its release, no one gains aught | `rule.forbid.over-entaskment` |
| **under-entaskment** | two tasks fused into one | it spans two repos, two pulls, two releases, or two benefits that release apart | `rule.forbid.under-entaskment` |

one test catches both: **"how many benefits, repos, pulls, and releases does this task contain?"**
exactly one of each → it fits. zero benefits → over. more than one of any → under.

## .see also

- `rule.require.decompose-by-release-and-benefit` — the cut, argued
- `rule.require.task-slugs-by-milestone` — how a task is named
- `rule.forbid.incompliant-tasks` — the shapes a tasktree may not take
- `rule.forbid.tests-released-apart-from-their-mechanism` — a mechanism and its tests are one task
- `howto.decompose-into-a-tasktree` — the tasktree these tasks fill
- `define.behavior` (role behaver) — where the work is a behavior: the surbehavior, and the subbehavior a
  task may spawn
- the terms: `domain.terms/role=decomposer/term=tasktree.entask._.choice._.md` and
  `domain.terms/role=decomposer/term=tasktree.entaskment._.choice._.md`
