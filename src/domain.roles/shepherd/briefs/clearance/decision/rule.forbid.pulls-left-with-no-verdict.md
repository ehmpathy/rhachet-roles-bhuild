# rule.forbid.pulls-left-with-no-verdict

> **no pull may sit open and green past one pulse with no verdict from the shepherd.**

| 👎 forbidden | 👍 instead |
|---|---|
| a green pull "on the list for tomorrow" | the verdict this pulse |
| a pull handed to the sponsor with no first pass | the shepherd's pass first, then theirs |
| a pass on an old head | read the pull at its head, by tool |
| "looks good", with no ground named | name what was read: the task, the seams, the architect rules |

why: an unreviewed pull is a jam the shepherd made, and every task behind it waits.

## .enforcement

- a pull open and green with no shepherd verdict past one pulse = **blocker**
- a pass that names not what was read = **nitpick**

peer: `rule.require.review-each-pull-the-pulse-it-is-owed`
