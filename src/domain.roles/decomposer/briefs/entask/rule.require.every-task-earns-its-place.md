# rule.require.every-task-earns-its-place

> **a task stays in the tasktree only where its benefit answers a need the wish has. a task that guards
> against a harm that cannot happen here, or that gives a part more rigor than its job asks (an
> observability log made exact), is cut.**

`rule.forbid.over-entaskment` cuts a part that is not a benefit. this rule cuts a benefit nobody
needs.

## .the test

> **"name who is harmed, on this wish's path, if this task is cut."**

- a person and a harm you can point to in the code → the task stays
- the harm needs a path this wish never takes → cut it
- the harm is one the part's job tolerates → cut it: a count in an observability log may be off by a
  little, since the log is no ledger

## .the shapes that fail it

| the task | why it fails | cut, and |
|---|---|---|
| a fix for a branch the wish's flow never reaches | the hazard is real in the code and absent on this path; read who calls the branch | note the read in the claim it seemed to break |
| dedupe or exactness added to an observability log | the log is read for trends, not as a record of truth | keep the signal live; drop the rigor |
| a check that joins an outside report into a service with no use for it | the join belongs where its result is read | a fast follow in the service that reads it, or naught |

## .the worked case

a `spot-forecast-widget` tasktree of sandpine, a surf school, carried three such tasks, each cut on the
sponsor's read:

- a dedupe in the metrics service, so a repeat lesson-reminder send counts once: the metrics
  service is observability
- a fix in `sandpine/svc-lessons` for a fallback branch that fires only on an instructor-assigned
  reservation, which the widget's walk-up flow never mints
- a join of an outside weather-site click report into the metrics service: it moved to a fast
  follow where the result is read

each read as prudent when drafted. each would have cost a pull, a review, and a release.

## .enforcement

- a task whose harm the decomposer cannot name on the wish's path = **blocker**
- a task that adds rigor the part's job does not ask for = **blocker**

## .see also

- `rule.forbid.over-entaskment` — a part cut as a task
- `rule.forbid.unearned-tasks` — the forbid peer
- `rule.forbid.endpoints-found-at-frontend-build` — an endpoint for one outlier option fails this rule too
- `howto.decompose-into-a-tasktree` — where the test is run, before the tasktree is drawn
