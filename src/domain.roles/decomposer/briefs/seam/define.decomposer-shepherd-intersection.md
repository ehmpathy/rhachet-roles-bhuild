# define.decomposer-shepherd-intersection

> 🍄 the **decomposer** owns the **tasktree**. 🏮 the **shepherd** roadmaps it.

## .the two artifacts

| artifact | whose | what it says | it changes when |
|---|---|---|---|
| **tasktree** | 🍄 decomposer | which tasks: each one's slug, benefit, repo, size, and waits, in order | the cut changes: a recut |
| **roadmap** | 🏮 shepherd | when, and how it goes: day 0, each task's dates, the critical path, the buffer, the progress, the page | the cut changes, or a day of delivery passes |

⇒ a roadmap adds time to a tasktree. take the dates and the progress away, and what is left is the
tasktree.

🟡 say `tasktree`, never `tree` alone: a `tree` is a worktree.

## .the boundary

| the question | whose |
|---|---|
| is this one task, or two? | 🍄 decomposer |
| what does this task wait on, and how big is it? | 🍄 decomposer |
| what day does it start, and what is on the critical path? | 🏮 shepherd: derived from the sizes and the waits, never typed |
| which task is late, and does it move the live day? | 🏮 shepherd |
| is a repo too stale to build in? | 🏮 shepherd: a repo goes stale with time, so its upgrade is found and added as the roadmap runs |
| what does the page show, and in whose colors? | 🏮 shepherd: every `roadmap.*` skill is its own |
| delivery broke the roadmap: what now? | 🏮 finds it · 🍄 recuts the tasktree · 🏮 roadmaps it again |

one actor often wears both roles (`define.shepherd-behavior`, role shepherd). the boundary is by craft,
never by who sits in the seat.

## .what the decomposer owes: a tasktree that roadmaps well

a roadmap is only as good as the tasktree under it. three traits decide it:

- **each wait is true**: a dep in the code proves it. a false one makes a chain, and the live day moves out (`rule.require.max-concurrency`)
- **each size is honest**: clone days to build, then release days (`rule.require.decompose-by-release-and-benefit`)
- **each task releases alone**: so its progress can be read, and its lateness is its own

## .how each is measured: one delivery, two causes

a tasktree is proven by its delivery, read off the roadmap. but a delivery mixes two causes, the cut
and the crew's days, so a late live day alone grades neither. ask of each miss:

> **"would a better cut have avoided it?"**

yes → it counts against the tasktree, so the decomposer. no → against the delivery, so the shepherd.

| what the roadmap shows | counts against |
|---|---|
| a task added in delivery (`addedAt`): the cut missed it, unless the wish itself grew | 🍄 the tasktree |
| a task re-laid (`relaidAt`), or a slug retired by a recut: a wait or a boundary was wrong | 🍄 the tasktree |
| two crews blocked on one file, or an undeclared dep: the code needs it, and no wait says so | 🍄 the tasktree |
| code days far past the size, with the crew at work each day | 🍄 the tasktree: the size was wrong |
| days with no push, a gate no one answered, a review no one chased | 🏮 the delivery |
| a late task found a day after it showed | 🏮 the delivery |

the shepherd names the cause of each miss, since it sees the delivery; the decomposer takes the ones
that are its own into the next cut. a sound tasktree can be delivered badly, and a poor one can be
rescued by a good shepherd: only the cause tells which.

## .the test

> **"does this need a calendar?"**

yes → the roadmap, so the shepherd. no → the tasktree, so the decomposer.

## .see also

- `howto.decompose-into-a-tasktree`: the tasktree, made
- `howto.render-a-roadmap` (role shepherd): the roadmap, made from it
- `define.decomposer-prioritizer-intersection`: the seam on the other side
