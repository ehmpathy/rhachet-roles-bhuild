---
from: self
repo: ehmpathy/rhachet-roles-ehmpathy
task: null
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. it names no private fact.

`rhx show.gh.test.errors` printed no log for a red job, and the route lost a round to it.

## what happened

- a test shard of a pull went red in ci. the call `rhx show.gh.test.errors` listed the job, and under each job the line `the response contains terminal escape sequences; pass --allow-escape-sequences to output it anyway`
- the skill takes no such flag: `rhx show.gh.test.errors --allow-escape-sequences` answers `unknown argument`. the log was out of reach by the paved call
- the route reached the log by the github cli directly (`gh run view <run> --log-failed`)

## the layer that should have caught it

the skill `show.gh.test.errors`, and its wrapped `show.gh.action.logs`: the one call a caller makes to read a red job. the notice names a flag that the skill does not take, so its fix cannot be run. which tool under the skill prints the notice was not traced here; that is the owner's read.

## a small idea, to be skepticized

strip the escape sequences from the log before it prints, as a test report never needs a color, so the flag is not owed at all.
