# rule.require.freeze-a-task-slug-once-dispatched

> **once a task is dispatched, its slug is a public contract: it names that task forever, and no other.
> a recut may retire it, never reassign it.**

a dispatched slug leaves the roadmap. it lands in an issue title, a radio record, a branch name, a pull
title, a commit, an eco entry, a coordinator's notes, and the sponsor's memory. none of those
follow a recut. a reader who meets `M1.0.2B` in a pull from last week must still reach the task that pull
was for. (the coordinator is the director that owns the crews: a seat, not a role.)

## .how

1. **dispatched = frozen.** a slug is dispatched the moment it leaves the roadmap: a seed, an issue, a
   branch, a pull, or a text to the coordinator
2. **new work takes a fresh slug**, never a retired one: the next unused patch number in its minor, or a
   new minor. read the route for the slug before you mint it (a search proves it unused in the files
   you read; the roadmap's retired list proves it never named a task)
3. **a dispatched task that must move** (a wait the recut found makes its number out of order) gets a
   fresh slug at its new place. its old slug is **retired**, never handed on
4. **list each retired slug** in the roadmap's retired-slugs table: the old slug, what it named, the new slug
   (or `cut`), the seed that retired it
5. the records that name a retired slug are swept to the new one in the same change
   (`rule.require.sweep-old-slugs-on-a-recut`, role shepherd)

🟡 an undispatched slug is still draft: a recut may renumber it freely, as
`rule.require.dependency-order-at-every-level` asks.

## .the test

> **"has this slug ever left the roadmap? if so, does it still name the same task?"**

## .the worked case

a lesson-reminders tasktree of sandpine, a surf school. the declapract upgrade of `sandpine/svc-lessons`
had to enter M1.0, ahead of the front door (M1.1.1B). M1.0.1B and M1.0.2B were dispatched, so the
upgrade took the next unused number, M1.0.3B, rather than a renumber that would shift M1.0.2B's
issues, wish, and coordinator texts onto a different task. the case that cost was the old
`T##` slugs of an earlier cut: records that still cited them were read as live tasks after the recut.

## .enforcement

- a dispatched slug reassigned to a different task = **blocker**
- a dispatched task renumbered with no retired-slugs entry = **blocker**
- a fresh slug minted with no check that it never named a task = **nitpick**

peer: `rule.forbid.reuse-a-dispatched-task-slug` · `rule.require.task-title-carries-its-slug` ·
`rule.require.dependency-order-at-every-level`
