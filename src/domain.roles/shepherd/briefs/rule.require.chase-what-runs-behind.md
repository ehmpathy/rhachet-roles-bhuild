# rule.require.chase-what-runs-behind

> **each task the progress check flags is raised with the coordinator the pulse it is flagged: one
> ask per task, with the roadmap's day, the day it is at, and what it puts at risk.**

- run `rhx roadmap.progress.get` each pulse the shepherd is awake, after it posts progress
- per flag, ask the coordinator for the one fact the roadmap needs: what blocks it, and when it lands
- the flag with the least buffer left goes first (`rule.require.rank-a-slip-by-the-buffer-left`): with
  none left, each day it slips moves the live day
- a flag whose cure is a human gate (a review, a release call) goes up through the coordinator to
  the sponsor, as that gate's ask, again each day it stands
- a slip the roadmap cannot absorb is a re-cut: the shepherd re-cuts, and posts the new live day

## .the test

> **"for each task the check flags, has the coordinator heard it from me this pulse?"**

## .enforcement

- a flagged task not raised the pulse it was flagged = **blocker**
- a slip on the critical path with no new live day posted = **blocker**

peer: `rule.forbid.silent-slips`
