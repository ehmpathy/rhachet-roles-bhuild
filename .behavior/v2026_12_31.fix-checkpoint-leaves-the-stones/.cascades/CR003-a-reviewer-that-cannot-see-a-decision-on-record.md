---
from: self
repo: ehmpathy/rhachet-roles-bhrain
task: ehmpathy/rhachet-roles-bhrain#974
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. never a private fact.

## what happened

a route retired seven test cases because its sponsor decided the feature they proved is cut. the decision sat in the route's seed, and the verification yield named it. a peer reviewer of the verification stone (an l3 test-intent lane) raised "seven thens deleted, criteria changed" as two blockers in its first round. the driver answered with a citation of the decision; the second round approved; the third round raised the same two blockers again, in the same words, and the lane went terminal on budget with them still on its count (`.reviews/peer/5.3.verification._.review.i003…r012` and `i005…r012`, each `2 blockers`). each round cost a full re-arrival of every lane, about ten minutes.

## why, three times

1. why did the lane re-raise an answered concern? it judged the retirement as a loosened test
2. why as a loosened test? naught it reads tells an approved change of criteria from an unapproved one
3. why naught? the sponsor's decision lives in the route's seeds, and the lane is fed the diff and the prior `.taken`, never the seeds

## the layer that should have caught it

the review lane's input. the reviewer reads the diff and the driver's prior `.taken`, but it never reads the route's seeds, where a sponsor's decision lives. so a change of criteria that a sponsor approved looks, to the reviewer, the same as one a driver slipped in. the gate that decides what a lane sees is bhrain's guard and review runner, so that is the owner.

## a small idea, to be skepticized

feed `$route/.seeds/inventory.of=seeds._.md` to each review lane as a ref, so a reviewer can tell an approved retirement from a loosened assertion. or let a `.taken` cite a seed by case, and have the reviewer grade whether the seed covers the concern rather than re-raise it.
