# rule.forbid.order-a-wait-unread

> **never add, accept, or flip a wait between two pulls before you read what each one carries.**

a wait set to keep one pull's runs calm can put the cure behind the pull it cures. the order is a
fact of the tasktree: it is the shepherd's to check, whoever proposed it.

## .how

1. list what each pull changes that the other touches: a runtime, a pin, a workflow, a deploy
2. ask which one the other needs to succeed
3. the needed one goes first; the other rebases on it

## .the test

> **"does the pull asked to wait carry what the other one needs?"**

yes → flip the wait · no → the wait may stand

## .the worked case

the coordinator asked the `sandpine/svc-lessons` declapract upgrade pull to wait for a front-door pull,
so no main merge would land between its prep runs. the shepherd let it stand. those runs could not pass:
aws refused `nodejs14.x`, and the upgrade carried `nodejs22.x`. the wait kept the cure behind its
patient for two days.

## .enforcement

- a wait added or accepted between two pulls with no read of both = **blocker**

peer: `rule.forbid.bend-a-tool-to-a-stale-repo` · `rule.require.review-the-seams-between-tasks`
