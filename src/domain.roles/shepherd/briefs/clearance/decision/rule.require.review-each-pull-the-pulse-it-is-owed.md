# rule.require.review-each-pull-the-pulse-it-is-owed

> **a pull that waits on the shepherd's first pass is reviewed the pulse it is owed, then passed to the sponsor with the verdict.** an unreviewed pull is a jam the shepherd made.

the `review-owed` alarm names it: a pull is open, its checks are green, and the shepherd has not read it. the criteria of the first pass are `rule.require.review-a-pull-against-the-architecture-not-only-the-blueprint` and `rule.require.review-the-seams-between-tasks`. this rule bounds the act: it happens, once, the pulse it is owed.

| 👎 forbidden | 👍 instead |
|---|---|
| a pull open and green with no verdict past one pulse | a verdict the same pulse: pass it to the sponsor, or the exact defects and their fix, through the coordinator |
| a first pass that skips the head | read the pull at its head, by tool |
| a pull on the sponsor's list with no shepherd verdict | the shepherd's pass comes first; then it is the sponsor's |
| a pass that names no ground | say what was read: the task, the seams, the architect rules |

## .the test

> **"which pull is open and green with no verdict from me, and for how many pulses has it waited?"**

none past one → clear · any → review it now

## .enforcement

- a pull open and green with no shepherd verdict past one pulse = **blocker**
- a pass that names not what was read = **nitpick**

peer: `rule.forbid.pulls-left-with-no-verdict` · `rule.forbid.pass-a-pull-that-fits-a-wrong-blueprint` · `rule.forbid.crew-reds-on-the-sponsor-list` · `rule.forbid.subbehavior-gates-parked-on-the-sponsor`
