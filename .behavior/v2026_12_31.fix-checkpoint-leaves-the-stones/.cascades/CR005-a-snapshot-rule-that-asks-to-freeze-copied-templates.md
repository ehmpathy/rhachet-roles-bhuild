---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: ehmpathy/rhachet-roles-bhuild#896
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. never a private fact.

## what happened

a change cut one section from two stone templates. the `ergo-contract-snapshots` lane of the verification stone raised a blocker: the stone text is the contract output this change edits, so snap it (`.reviews/peer/5.3.verification._.review.i002…r002`, blocker.2). the driver conceded and added a snapshot of the whole text of both stones, 266 lines. the commander then had it taken out before the shipgate (seed S003): every later edit of a stone would have to renew the snap, and another pull was about to edit one of those stones. a test over the template text already proved the cut, since init copies the templates as they are.

## why, three times

1. why did 266 lines of snap land? a reviewer blocked on "no snap of the stone text", and the driver conceded
2. why did the reviewer ask? its rule asks a snap of each contract output
3. why did that fit badly? the rule does not tell a composed output from a template copied verbatim, whose proof sits at its source

## the layer that should have caught it

the rule the lane grades by, `rule.require.contract-snapshot-exhaustiveness` of the behaver role in this repo. it asks a snap for each contract output, and it does not tell a generated output from a file copied verbatim out of the package. a verbatim copy is proven by a read of its source; a snap of it adds a renewal cost to every later edit and proves naught the source read does not.

## a small idea, to be skepticized

name, in the rule, that output copied verbatim from a template in the package is proven at the template, and owes no snapshot of its text at the caller; the snap is owed for what the contract composes (stdout, a tree of paths).
