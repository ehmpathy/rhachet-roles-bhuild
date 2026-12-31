# rule.require.decompose-by-release-and-benefit

> **cut tasks at a release boundary. each task delivers a benefit.**
>
> a tasktree partitions the wish into **releasable benefits**, no part in two, each sized, each
> waits on exactly the tasks it builds on, so the rest build **in parallel** to compress wall time.

## .what

- **release boundary** = one repo's release: its pull merges and ships through its own pipeline. each repo releases on its own, so **a release boundary never spans two repos**
- **delivered benefit** = what someone gains at that release, in their words: "a surfer lands on a forecast page that paints with no js", "a lesson reminder click is tied to its reservation"
- a task = one benefit, delivered at one release boundary — so **one task, one repo, one pull**
- the task owns every part its benefit needs inside that repo: config, infra, utils, test harness, checks, reads
  - a benefit that needs several repos is **several tasks**, each with its own benefit at its own release, joined by waits
  - an apply, a publish, a dns move are steps inside the task they release, run by a clone (prep)
    or cicd (prod), never by the human. the human's step is the shipgate (`👇`)
- **size** = the task's code days, and its release days after the code lands. the tasktree
  carries it; the roadmap computes the critical path from it
- **a dependency is a fact read from the consumer, never inherited.** before a task waits on another repo's release, read the consumer: is the dependency in its `package.json`, its terraform, its imports? a vendored copy, or no reference at all, means no wait — the cure lands in the consumer's own task, and the upstream lift is a fast follow

## .the partition — no shared part, and every real edge

- **no shared part**: no part belongs to two tasks. a part two benefits share rides the first
  task that needs it, and the second names that task as its dependency
- **every real edge**: an edge between two tasks exists where one benefit cannot be proven without
  the other's release, **or where one task's code builds on the other's files** (a layout it mounts
  in, a value it reads, a config it changes). tasks with neither build at once; an edge for order
  or convenience is cut
- 🔴 two tasks in one repo are rarely apart. read both diffs' files before you claim they build in
  parallel; a shared file is an edge
- the tasktree's wall time is its **critical path**: the longest chain of sized tasks joined by edges,
  never the sum of its tasks. a cut that adds an edge must buy a benefit that would not release
  without it

## .the test — per task, before it enters the tasktree

> **"at this task's release, who gains what, that they lacked before?"**
>
> **"how many repos does this task release in?"** — more than one → split it, one task per repo
>
> **"which file in the consumer proves each wait?"** — none → the wait is false; cut it

- a benefit, in a user's or operator's words, in one repo → a task
- naught, or "the next task can start" → a **part**. ride it into the task whose benefit needs it
- the benefit belongs to a different wish → **not a task of this tasktree**

## .what is not a task of this tasktree

| the work | where it goes |
|---|---|
| a part of a benefit: a pull in another repo, a bucket, a harness, a check, a read | inside the task it serves |
| work the tasktree waits on, already filed as its own issue | **a task of this tasktree**, which links the issue. every dependency is pulled in |
| a fix the wish does not ask for | its own issue, or a caught dream |
| a follow-up after the cutover | a list of follow-ups, apart, not numbered |

## .why

| over-entaskment costs | because |
|---|---|
| no proof at any release | a part alone delivers no benefit, so its release proves naught |
| a review, a rebase, a crew, a ci run per part | each part is its own pull |
| a serial chain that waits on review N times | parts of one benefit can only land in order |
| churn | the parts re-touch the same files, and each review re-reads the context |

the cut goes wrong the same ways each time:
- the tasks mirror the blueprint's code structure (its deliverables, its file lists), not its benefits
- a template that asks for "a checklist of steps" gets steps
- each new concern (an audit entry, a lesson, a later ask) lands as a new entry, never merged into its task
- no human reads the tasktree before it dispatches

under-entaskment costs the reverse: a task that spans repos or releases ships as several pulls under
one name, its order shown by no wait, and its benefit proven only at the last release.

## .enforcement

- a task that delivers no benefit at its release = **blocker**
- one repo's benefit split into tasks by layer or step = **blocker**
- a check, an infra layer, or a read as a task of its own = **blocker**
- work the tasktree waits on, left out of the tasktree as "owned elsewhere" = **blocker**
- a fast follow (work the cutover does not need) numbered among the prerequisites = **blocker**
- a task with no size, or a view that predicts sizes the tasktree omits = **blocker**
- two tasks claimed to build in parallel where one's code builds on the other's files = **blocker**
- an apply or publish marked as a human step = **blocker**
- a task that releases in more than one repo, or carries more than one pull = **blocker**
- a wait on another repo's release with no read of the consumer that proves it = **blocker**
- a recut that relabels a prior tasktree's entries rather than re-derives each task from its repo = **blocker**
- a part claimed by two tasks = **blocker**
- an edge between tasks where neither benefit needs the other to be proven = **blocker**
- a roadmap stone that a human never reviewed = **blocker** (its guard owes the `approved?` judge)

## .see also

- `define.entaskment` — the term, and the boundary of each tasktree level
- `rule.forbid.over-entaskment` · `rule.forbid.under-entaskment` — the two peer forbids
- `rule.require.task-slugs-by-milestone` · `rule.forbid.incompliant-tasks` — how tasks are named
- `howto.decompose-into-a-tasktree` — the shape of the tasktree these tasks fill
- a measured case: a 57-task decomposition for a wish with three benefits, recut to 13
