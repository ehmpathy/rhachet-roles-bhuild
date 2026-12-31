# rule.require.review-the-seams-between-tasks

> **a first pass reads each pull against its task and against every task it shares a name with.**

a seam = one name two tasks both use: a url, a route, a key, a table, an event, a contract. each
task's own reviewers see only their half, so a mismatch at the seam passes both.

## .how

1. list what this pull names that another task also names
2. read how the other task names it: its pull, its vision, or the blueprint
3. they differ → a drift: send the fix to the coordinator, and say which side moves

## .the test

> **"does the other half of each seam name it the same way?"**

## .enforcement

- a first pass that reads no seam, where the pull shares one = **nitpick**

peer: `rule.forbid.review-a-task-in-isolation`
