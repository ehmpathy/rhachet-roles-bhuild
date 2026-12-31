# rule.require.chase-a-stalled-upstream-task-each-pulse

> **a stalled task that other tasks wait on reaches the coordinator the pulse it stalls, and again each day it stands, until it moves.** a dependent ready before it is never left to look mergeable.

## .what counts

| the read | it means |
|---|---|
| a task that some open task `waits` on is blocked, mid-rebase, in conflict, red, or has no push for 2 days (with no buffer left, by noon of the day after its last push) | an **upstream stall**: every dependent waits on it |
| a dependent's pull is ready for review, or approved, before a task it builds on has merged | **premature**: it cannot merge first, so the review queue must read the upstream task first |

both are read from the task's route and pull, never from a hand-written status line.

## .the act, per pulse

1. `rhx roadmap.pulse` raises `upstream-stalled` and `merge-premature`, each with its act
2. text the coordinator that pulse: the stalled task, why, every task it blocks, and the exact unblock asked of the sponsor
3. for a premature dependent, say it cannot merge first, and that the queue reads its upstream task first
4. post the stall on the task's line in the execution yield
5. the next day the stall stands, the alarm fires again: text again, with what changed or "naught moved"

## .buffer is no reason to go quiet

a stall with 4 days of buffer is a jam seen 4 days ahead: the cheapest moment to clear it. so each stall is texted each day it stands, whatever its buffer, and the text names the buffer left. buffer sets which stall is chased first (`rule.require.rank-a-slip-by-the-buffer-left`), never whether one is.

## .a sponsor gate is no reason to go quiet

a stall that waits on the sponsor (a rebase call, a review, a grant) is still a stall. the shepherd never opens the gate; it pesters the sponsor, through the coordinator, each day the gate blocks its roadmap. "the call is theirs" names who unblocks it, never a reason to stop.

## .the test

> **for each task another task waits on: does it move? if not, did the coordinator hear it this pulse, with what it blocks?**

## .enforcement

- an upstream stall seen and not texted that pulse = **blocker**
- a stall texted once, then left silent while it stands = **blocker**
- a dependent left ready for review, unmarked, before its upstream task merged = **blocker**
- a stall read from a hand-written status line rather than the route and pull = **nitpick**

## .a case, in sandpine

the lesson-reservation pull froze mid-rebase with red checks, its crew paused. seven tasks waited on it. a pull that builds on it sat ready at the top of the sponsor's review queue. the pulse alarmed the stall once, then went silent, since its alarms fired once per unchanged cause; the shepherd had filed the stall as the sponsor's rebase call and chased it once. the sponsor found the stall themself.

peer: `rule.forbid.silence-on-a-stalled-task` · `rule.require.rank-a-slip-by-the-buffer-left` · `rule.forbid.silent-slips` · `rule.require.chase-what-runs-behind` · `rule.forbid.order-a-wait-unread`
