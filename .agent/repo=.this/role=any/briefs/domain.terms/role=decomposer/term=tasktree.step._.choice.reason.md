# domain.term.choice.reason: step

## .etymology

one footfall of a walk: small, in order, and worth naught alone. a task is the walk.

rejected:
- **action** — says no order, and a task is an action too
- **todo** — names a duty, never who takes it or when

## .disputes

### dispute: task — raised 2026-12-31 — status: RESOLVED (two concepts)
- claim      = a step is a synonym of a task, so one of the two words goes
- counter    = a task ships one benefit and can be handed to a crew; a step is one act in it, such as
  the human's approval at the shipgate. "no human tasks" is true while a human takes one step of
  every task, and that cannot be said with one word
- resolution = both kept. two briefs about tasks were misnamed as briefs about steps; they are now
  `define.every-task-has-a-builder` and `rule.forbid.human-tasks`

## .evidence

- **dimensional decomposition**, what each grain has:

| | slug | repo + pull | builder | a benefit at release | an order |
|---|---|---|---|---|---|
| task | ✓ | ✓ | ✓ | ✓ | by dependency |
| step | — | — | — | — | inside its task |

- **invariant**: no task is a human's; the one step a human takes in each is its shipgate
