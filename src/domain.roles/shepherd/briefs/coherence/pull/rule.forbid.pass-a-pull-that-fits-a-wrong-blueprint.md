# rule.forbid.pass-a-pull-that-fits-a-wrong-blueprint

> **never pass a pull because it matches the blueprint, where the blueprint breaks an architect rule.**

| 👎 forbidden | 👍 instead |
|---|---|
| "aligned with its task" over a gateway that mints event exids, because the blueprint said so | flag the line, amend the blueprint, post the change on the pull |
| design a new field to fix what a deletion would fix | delete the line that breaks the rule |

## .a case, in sandpine

a lesson-reservation gateway pull minted its own event exids and timestamps, as the blueprint told it to. the first passes graded it aligned, and the sponsor had to raise it. the cure was to delete the minted fields and let the caller send them.

blocker: a pull passed aligned over a line that breaks an architect rule.

⇒ peer: `rule.require.review-a-pull-against-the-architecture-not-only-the-blueprint`
