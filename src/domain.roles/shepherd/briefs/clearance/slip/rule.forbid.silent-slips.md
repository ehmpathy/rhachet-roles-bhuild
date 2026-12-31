# rule.forbid.silent-slips

> **never let a task run behind the roadmap with no one told.**

| 👎 forbidden | 👍 instead |
|---|---|
| a task past its laid end, seen on the view, raised with no one | ask the coordinator what blocks it, the same pulse |
| a check skipped because the view looks fine | run `rhx roadmap.progress.get`; the eye misses a stale post |
| a progress post older than a day, trusted as current | post progress first, then check |
| a slip asked of a crew directly | ask the coordinator; the shepherd moves no crew |
| the same ask sent each pulse with no new fact | one ask; the next names what changed, or waits a day |
| a live day kept on the view after the critical path slipped | re-cut, and post the new live day |

why: a roadmap that runs behind in silence reads as on time to every seat that trusts it.

## .enforcement

- a flag left unraised for a pulse = **blocker**
- a stale post read as current = **blocker**

peer: `rule.require.chase-what-runs-behind`
