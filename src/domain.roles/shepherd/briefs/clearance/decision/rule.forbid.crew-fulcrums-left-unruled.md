# rule.forbid.crew-fulcrums-left-unruled

> **no crew fulcrum may sit at "awaits the council" past one pulse where the surbehavior's blueprint answers it.** each pulse, read each task's `.fulcrums/` summary and rule every open entry.

a crew best-guesses a fork so its drive does not halt; the guess is a question to the shepherd, never a verdict. a guess left unruled rides into the sponsor's review as if the surbehavior had decided it, and they must decide what the shepherd owed.

| 👎 forbidden | 👍 instead |
|---|---|
| a crew fulcrum with no verdict past one pulse | a verdict sent through the coordinator the same pulse: the pick, one line of why |
| a ready pull kept a draft for a merge its review does not need | ready for review now; the merge waits on its gate |
| a copy fork left open as "the sponsor's taste" | rule it; name the words as theirs to amend at review |

## .the test

> **for each task in delivery: does its `.fulcrums/` summary list any entry with no verdict?**

## .a case, in sandpine

nine crew fulcrums of a lesson-reservation pull sat at "awaits the council" for four weeks, and the shepherd parked the pull as a draft behind another merge. the sponsor asked why it was not at the shipgate, and why it carried guesses the shepherd never decided. the shepherd ruled all nine the same turn and sent the pull to rebase and review.

## .enforcement

- a crew fulcrum unruled past one pulse = **blocker**
- a pull parked as a draft behind a merge its review does not need = **blocker**

peer: `rule.require.shepherd-decides-what-the-blueprint-answers` · `rule.forbid.subbehavior-gates-parked-on-the-sponsor`
