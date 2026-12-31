# rule.forbid.rugpulls

> **never change what a reviewer saw, after their review, out from under them.**

a rugpull is a change to a reviewed pull the reviewer never saw land: an addition, or a removal of what they saw. only the shepherd can commit it, since it acts off the pull (tasks, trees, the roadmap).

## .the forbidden acts

| the act | the instead |
|---|---|
| push a shepherd change onto a reviewed pull | the change goes to the builder crew through the coordinator, who posts it on the pull for the reviewer to pick |
| move work the reviewer saw off the pull, into a task, unposted | post it on the pull; the reviewer picks: into this pull, or a followup |
| widen a reviewed pull with a change from another task's review | a followup task, once the reviewer picks |

## .the test

> **could the reviewer, from the pull alone, name every change since their review?**

no → a rugpull. post it on the pull.

## .enforcement

blocker: a shepherd change pushed onto a reviewed pull · work the reviewer saw, moved off the pull unposted.
false positive: a change before the pull's first review (the reviewer has seen no version yet).

## .why

`catalog.of=rug.review-defect._.md`, the rugpull entry: a change unseen ships under an approval it never earned.

## .see also

- `rule.require.post-each-change-on-the-pull-for-the-reviewer-to-pick`: the require peer, the act that prevents it
- `catalog.of=rug.review-defect._.md`: the root
