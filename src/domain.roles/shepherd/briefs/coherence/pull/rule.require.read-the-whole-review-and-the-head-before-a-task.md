# rule.require.read-the-whole-review-and-the-head-before-a-task

> **before you mint or keep a task of the roadmap for work a pull's review touches, read every comment, every reply on its thread, and the code at the pull's head, by tool, and follow the split the review declares.**

## .the duty

1. read every review comment **and every reply on its thread**, from the crew as well as the reviewer, with `gh api --method GET` on the pull's comments, reviews, and issue comments: a reply says what the pull already did
2. read the pull's head: its changed files (`gh api --method GET repos/<org>/<repo>/pulls/<n>/files`) and the files a task would touch, raw at the head ref
3. follow the split the review declares: an ask it calls a followup gets a followup task (after the reviewer picks); every other ask lands on that pull's own tree
4. for each candidate task, name the file at the head that proves the work is absent. no such file → the work is present or lands on that pull; mint no task
5. a task of the roadmap that only restates what a review asked of its own pull is struck

## .the test

> **for this task: which file at the pull's head proves the work is not there, and which reply on the thread shows no one did it?**

## .the cues

| when | then |
|---|---|
| a review filter keeps only the reviewer's comments | the crew's answers were dropped; read the whole thread |
| a task is cut from a blueprint diff | the diff shows my design, not the pull; read the head |
| a crew reports a review | the report is a summary; read the comments yourself |
| a coordinator text says changes go to a followup | it means my own changes, never what a review asked |

## .enforcement

blocker: a task minted or kept for review-asked work with no head file named as proof · a review read that drops the crew's replies.
nitpick: a task whose proof file was named only after the coordinator asked.

## .why

`catalog.of=rug.review-defect._.md`, the rugdiff entry: a task cut from a partial read moves work out of a pull unseen, and does it twice.

## .see also

- `rule.forbid.rugdiffs`: the forbid peer
- `catalog.of=rug.review-defect._.md`: the root, with a sandpine case
