# rule.forbid.rugdiffs

> **never act on a misread of a review: a task for work the head already has, for an ask the review said to fix on its pull, or on a split the review never declared.**

a rugdiff is churn from a misread. only the shepherd can commit it, since a task is the shepherd's cut.

## .the forbidden acts

| the act | the instead |
|---|---|
| cut a task from a crew's report of the review | read the review by tool, every comment and every reply |
| cut a task for work at the head | name the file at the head that proves the work absent; none → no task |
| cut a task for an ask the review said to fix now | the ask lands on the pull's own tree; strike any task that restates it |
| decide a split from the hour, the size, or the roadmap | follow the split the review declares |
| leave a task of the roadmap that restates what a review asked of its own pull | strike it |

## .the test

> **does my act follow what the review said, at the head as it stands?**

no → a rugdiff. strike the task.

## .enforcement

blocker: a task minted or kept for review-asked work · a task with no head file named as proof · a review read that drops the crew's replies · a split decided from the hour, the size, or the roadmap.
false positive: a followup the review itself called a followup, minted after the reviewer picked.

## .why

`catalog.of=rug.review-defect._.md`, the rugdiff entry: work done twice, and the review's own split overridden.

## .see also

- `rule.require.read-the-whole-review-and-the-head-before-a-task`: the require peer
- `catalog.of=rug.review-defect._.md`: the root, with a sandpine case
