# rule.require.a-promotion-ends-at-a-shipgate-pr

> **a promotion is done only at a shipgate pr: open on the owner repo, suites added, ci green, title in the release shape, body linked to its task, ready for final review. the seat that owns the promotion drives it there; a seat that cannot hands that seat the ask. a filed task is a step, never the end.**

## .the shipgate

a pr is at its shipgate when all hold:

- open on the owner repo, not a draft
- its suites added: the behavior the field proved, clamped red then green
- ci green: each check complete and passed
- title in the release shape of that repo (`feat(scope): ...`, `fix(scope): ...`)
- body linked to the task it closes
- ready for final review: no more work owed by any seat

then one act is left: the release, which is the human's.

## .what is no promotion

| state | why not |
|---|---|
| a task filed upstream | a step; no code moved |
| a branch, no pr | no review possible |
| a draft pr | its author says work is left |
| a pr with red or unfinished ci | not proven in the owner repo |
| a pr that awaits more work | not ready for final review |
| a closed pr | no path to release |
| a gate named as the blocker, with no read that it holds | a claim, not a state |

## .by seat

| seat | done when | not done when |
|---|---|---|
| the seat that owns the promotion | each promotion it counts has a shipgate pr; the one act left is the human's release | a task filed, a branch, a draft, a pr red or unfinished, a pr that awaits work |
| a seat that cannot drive the pr (no crew, no reach into the owner repo) | the owner seat holds the ask to make the shipgate pr, with the source (path, proof) and the task, through the paved channel | its own task filed upstream, with no ask to the owner seat |

## .the test

before a promotion is counted done, or named as blocked:

- **the owner seat:** can I name the pr, its ci state, and the one act left, which is the human's release?
- **any other seat:** can I name the send that hands the owner seat the ask, and the source and task it carries?

no to either = not done. a gate named as the blocker owes a read, the same turn, that it holds (its refusal output, its state file); with no read, it is a guess.

## .why

a filed task moves no code. a human reviews a pr, not a task, so a count of tasks reads as progress while naught is reviewable. the seat that pioneered the path knows it best, so it drives the pr; a seat with no reach hands the ask over and does not stop at its own task.

## .enforcement

- a promotion counted done short of a shipgate pr = **blocker**
- a promotion counted done at its own filed task, with no ask to the owner seat = **blocker**
- a gate named as a blocker with no read that it holds = **blocker**

peers: `howto.promote-a-pioneered-path` (the steps) · `rule.always.count-done-at-the-harm-read-by-another-reader` · `rule.always.trial-a-built-commit-before-review`

---

written by human + beaver 🦫
