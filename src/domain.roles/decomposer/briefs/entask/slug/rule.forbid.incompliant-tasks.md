# rule.forbid.incompliant-tasks

> **no tasktree that breaks its notation.** every task is a patch, named `M$N.$M.$O[FB]`, and its
> waits point down.

the forbid peer of `rule.require.task-slugs-by-milestone` and `howto.decompose-into-a-tasktree`. it grades
the tasktree's **shape**; the cut itself is graded by `rule.forbid.over-entaskment` and
`rule.forbid.under-entaskment`.

| 👎 forbidden | 👍 instead |
|---|---|
| a task slug outside `M$N.$M.$O[FB]` (`F001`, `B002`, `T23`, `M2.1.1`, `M2.1F`) | the patch number plus `F` or `B` |
| a second slug beside the patch slug | one label per task |
| a task at a major (`M$N`) or a minor (`M$N.$M`) | a task is a patch; majors and minors are milestones |
| a numbered apply, publish, or shipgate step | a step inside its task's release, listed in the task |
| a wait on an equal or higher number | a wait points only at a lower number; reorder the tasktree |
| a task in `M0` | `M0` carries the human's calls, never tasks |
| a major that names no behavioral accomplishment, or a minor that names none inside its major | name the condition a human checks and says "that works now" |
| an order stated apart from the tasktree that disagrees with it | the milestone sets the order; a dependency table carries only each wait's proof |
| a recut that moves a task and leaves an old slug in a reference | rename every reference in the same change |
| the word `ticket` | `task` (`rule.forbid.term=ticket`) |

## .the test

> **"does every task slug match `^M[0-9]+\.[0-9]+\.[0-9]+[FB]$`, sit at a patch, and wait only on
> lower numbers?"**

any no → the tasktree is incompliant.

## .enforcement

- any shape above = **blocker**, save the major or minor name = **nitpick**

## .see also

- `rule.require.task-slugs-by-milestone` · `howto.decompose-into-a-tasktree` · `define.entaskment`
