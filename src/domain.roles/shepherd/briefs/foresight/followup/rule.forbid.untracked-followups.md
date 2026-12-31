# rule.forbid.untracked-followups

> **no followup of a landed pull may live only in its body, a thread, or a dream.**

| 👎 forbidden | 👍 instead |
|---|---|
| "until every subscriber moves" in a merged pull, with no task for the drop | one task per move, and one for the drop, each with its gate |
| a followup task with no owner repo | name the one repo whose pull closes it |
| a merge the shepherd saw and never read for followups | read its body, threads, and dreams the turn it merges |

why: the roadmap is the one list the shepherd chases. a followup off it is lost.

## .enforcement

- a landed pull's followup absent from the roadmap = **blocker**
- a followup task with no gate or no owner repo = **blocker**

peer: `rule.always.track-the-followups-of-each-landed-pull`
