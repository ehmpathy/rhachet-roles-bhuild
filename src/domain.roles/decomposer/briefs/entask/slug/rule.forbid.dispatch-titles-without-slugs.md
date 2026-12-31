# rule.forbid.dispatch-titles-without-slugs

> **no dispatched task whose title fails to open with its slug in brackets.**

| 👎 forbidden | 👍 instead |
|---|---|
| `the prerendered forecast widget` | `[M2.1.1F] the prerendered forecast widget` |
| a slug at the end, or in the body alone | the slug at the head of the title |
| an old slug left in a title after a re-cut | the title re-cut with the tasktree |

## .the test

> **"does one search for `[M` find every dispatch of this tasktree, each under its current slug?"**

## .enforcement

- a dispatch title with no slug at its head, or a stale slug = **blocker**

peer: `rule.require.task-title-carries-its-slug`
