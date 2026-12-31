# domain.term.choice.reason: shippable

## .etymology

`ship` plus `-able`: it could be released today, if the sponsor says so. the word names what the task
could do next, so it reads as the peer of the gate it now waits at.

rejected:
- **code done** — a task with code written and no proof reads as done, and it is not
- **code complete** — the same gap, in the trade's older word
- **ready to ship** — the same sense in three words; it makes no field name or alarm name

## .disputes

### dispute: code-late — raised 2026-12-29 — status: RESOLVED (`shippable-late` stays)
- claim      = the alarm fires while the code is still in work, so name it for the code
- counter    = the alarm clears only when the route is complete, not when the code is written
- resolution = an alarm is named for the status that is owed: `shippable-late`

## .evidence

- **dimensional decomposition**: a task's dates cut its life into three phases, and each has one
  alarm: `start-late`, `shippable-late`, `release-late`
- **precedent**: early scrum texts ask each sprint for a "potentially shippable" increment: complete,
  and released only on the owner's word
- **invariant**: a task is shippable on or after the day it started, and is released on or after the
  day it became shippable
