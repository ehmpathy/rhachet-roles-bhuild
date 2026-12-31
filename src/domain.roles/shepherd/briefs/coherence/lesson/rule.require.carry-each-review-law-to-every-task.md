# rule.require.carry-each-review-law-to-every-task

> **a review item that sets a law binds the whole tasktree, not only the pull it was left on.** the shepherd itemizes it in `$route/.laws/` the pulse it lands, and reads every open task against it that pulse.

a **law** = a review item that forbids or requires a shape ("forbid X", "why not Y instead", "one door per concept"), as opposed to a fix of one line. a reviewer sets it on one pull; its subject recurs across tasks.

## .law vs rule

| | law | rule |
|---|---|---|
| set by | a reviewer, on one pull | a role, as a brief |
| binds | each task of this one roadmap | each behavior that role works on |
| lives in | `$route/.laws/`, for as long as the route | the role's `briefs/`, booted |
| kept by | the shepherd, who reads each task against it | each seat enrolled in the role |

a law that is true past this roadmap is enbriefed as a rule (`rule.require.enbrief-each-lesson`), and its entry then names that rule.

## .how

1. on each `feedback-unread` or `merge-unread` alarm (`rhx roadmap.pulse`), sort each item: a fix of that pull, or a law
2. a law: one entry in `$route/.laws/inventory.of=laws._.md`, with its pull, thread exid, date, and the rule it was enbriefed as, if any
3. read each open task's how, vision, and pull against it; a task that breaks it is re-cut or sent to its crew the same pulse, the law cited

## .before a fulcrum calls a law absent

a claim that a pull never settled a shape is a negative claim: it stands only on a read of that pull whole. read its vision contract, its fulcrums, every review thread with its replies, and its reflections, by class: a shape the pull retired one layer down is the same shape one layer up. the fulcrum names each read it made.

## .a law's cure is chased until it lands

a law's entry names each cure its crew dispatched upstream (a rule, a lint, a self-review), with its issue and its status. each pulse, an open cure is chased the way an upstream task is (`rule.require.chase-a-stalled-upstream-task-each-pulse`): text the coordinator the cure, what it leaves uncaught, and the unblock asked. a law whose cure never lands binds only the crews that read this route; every other crew builds against it blind.

## .the test

> **"for each law on record, which open task did I read against it, and when? which of its cures has landed?"**

## .a case, in sandpine

a lesson-reservation pull set laws on probes, doors, and outputs over nine days. the roadmap then added probe tasks and a combined gateway door after them, and the sponsor caught both. the laws sat in one pull's threads, and no task was read against them.

## .enforcement

- a law set on one task's pull, absent from `$route/.laws/` = **blocker**
- a task cut or dispatched after a law it breaks was on record = **blocker**
- a fulcrum that calls a law absent from a pull with no whole read of that pull named = **blocker**
- a law's dispatched cure open past one pulse, unchased = **blocker**

peer: `rule.forbid.laws-left-on-one-pull` · `rule.require.absorb-each-review-lesson-into-the-blueprint` (that pull's own blueprint) · `rule.require.review-the-seams-between-tasks` (names two tasks share; this rule carries decisions) · `rule.require.test-each-seed-against-the-laws`
