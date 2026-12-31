# rule.forbid.under-entaskment

> **no task that contains more than one repo, pull, release, or independent benefit.** split it, one
> task per release, joined by waits.

under-entaskment = two tasks fused into one (`define.entaskment`). the peer of
`rule.forbid.over-entaskment`; together they bound the patch from both sides.

| 👎 forbidden | 👍 instead |
|---|---|
| one task that releases in two repos | one task per repo, each with its own benefit, joined by a wait |
| one task with two pulls in one repo (a prep pull, then a prod pull; a flag, a var, or a record flipped later) | one task per pull: each is its own release |
| one task that delivers two benefits which release apart | one task per benefit |
| a task that spans two milestones (built in one minor, released in another) | one task per milestone it releases in |
| a task at a major or minor level, with its releases as children | the milestone carries tasks; each release is a patch |
| a cross-repo benefit called one task because it is "one feature" | a benefit across repos is several tasks; the minor names the feature |

## .the test

> **"how many repos, pulls, and releases does this task contain?"**

more than one of any → split it.

## .why

a fused task cannot release at once: one half waits on the other's repo or env, so it ships as two
pulls under one name, and no wait in the tasktree shows the order. its benefit is proven only at the last
release, so the first release ships unproven. (e.g. a prerender task that spanned three repos, then
a web task that carried a prep pull and a prod pull.)

## .enforcement

- a task that releases in more than one repo = **blocker**
- a task that carries more than one pull or release = **blocker**
- a task that carries two benefits which release apart = **blocker**

## .see also

- `define.entaskment` · `rule.forbid.over-entaskment` · `rule.require.decompose-by-release-and-benefit`
