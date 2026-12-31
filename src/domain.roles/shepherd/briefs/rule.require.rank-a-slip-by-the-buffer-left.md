# rule.require.rank-a-slip-by-the-buffer-left

> **rank each slip by the buffer it has left, never by how long it has been quiet. none left is a jam: clear it now. some left is a jam seen ahead: chase it while there is still buffer to clear it in.**

- **buffer** = the days a task can slip before the live day moves. read from the tasktree's waits, never padded onto an estimate
- **buffer left** = its laid buffer, less the days it already runs late
- **the critical path** = the chain of tasks with no buffer

## .why

two tasks go quiet for the same two days. one has no buffer, so the live day moves two days. the other has six, so it still has four. a fixed limit raises both the same, and the reader chases them in the order they happen to print.

laid buffer misleads too: a task given four days that runs four days late is now as critical as one given none.

## .how

| buffer left | it is | the move |
|---|---|---|
| none | a jam | first in the pulse. chase it now; a quiet tree alarms by noon of the next day, not after two |
| some | a jam seen ahead | chase it too, and say how many days are left to clear it |
| off the live day's path | no threat to the live day | chase it last |

`rhx roadmap.pulse` and `rhx roadmap.progress.get` compute it, print it, and sort by it.

## .the bound

buffer ranks a slip; it never excuses silence on one. a jam seen six days ahead and held back until its buffer is gone was seen for naught. so each stall and each slip alarms again each day it stands, whatever its buffer, and whether or not another task waits on it.

## .the test

> **"which slip moves the live day soonest, and is it the one i chase first?"**

## .enforcement

- a slip with buffer chased ahead of one with none = **blocker**
- a slip left unraised because it still has buffer = **blocker**
- a slip raised with no word on its buffer left = **nitpick**

peer: `rule.forbid.unranked-slips` · `rule.require.chase-what-runs-behind` · `rule.require.chase-a-stalled-upstream-task-each-pulse` · `rule.forbid.silent-slips`
