# rule.forbid.ask-a-rebase-before-review

> **never ask a crew to rebase a pull before the sponsor's review, unless main conflicts with it
> dangerously.** a pull behind main with no conflict waits as it is; github's update-branch covers it
> at merge.

why: each rebase is a push, a ci run, and a crew turn spent on a branch the sponsor may still send
back; after the review, one rebase carries the sponsor's asks too.

| when… | then… |
|---|---|
| github reads a pull `BEHIND` main, no conflict | no ask; note it in the yield |
| main conflicts with the pull in a file a release reads | ask the rebase through the coordinator, and name the file |
| the sponsor asks for a rebase at review | the crew rebases at once |

case: the shepherd of a lesson-reminders roadmap asked its crew to rebase onto main after a peer pull merged;
the coordinator declined it under this rule.

## .enforcement

- a rebase asked before review for a pull behind main with no conflict = **nitpick**
