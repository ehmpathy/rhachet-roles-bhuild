# rule.forbid.build-wait-where-a-prove-wait-serves

> **no task's code may idle on a wait that only its merge, release, or send needs.**

| 👎 forbidden | 👍 instead |
|---|---|
| a build wait on an upgrade in the same repo | a prove wait; the code rebases on the upgrade |
| a build wait on a prod-born uuid or value | a placeholder in the code, swapped from the readback before merge |
| a build wait to make the releases go in order | a prove wait; the order is the release's, not the code's |
| a task with zero code days, so its whole brick waits | the code laid from day 0, the release after its waits |
| "start at once" in the prose, a build wait in the content | one truth: the content carries the prove wait |

## .the test

> **"what does this wait stop: the code, or only what ships?"**

only what ships → prove wait

## .enforcement

- any entry above = **blocker**

peer: `rule.require.max-concurrency`
