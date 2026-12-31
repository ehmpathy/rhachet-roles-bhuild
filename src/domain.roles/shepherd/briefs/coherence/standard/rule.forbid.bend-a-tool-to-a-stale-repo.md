# rule.forbid.bend-a-tool-to-a-stale-repo

> **when infra work goes wrong in a repo (a deploy, an apply, a build, a runtime), check the repo's
> declapract upgrade first. a repo behind the standard is cured by its own standardization, never by
> a tool bent to fit it.**

## .the cue

| when… | then… |
|---|---|
| a deploy, apply, build, or runtime fails in a task's repo | 🔴 the first read: is the repo on the latest practices? is its declapract upgrade open, and what does it change? |
| a gap is filed against a shared tool (a deploy cli, a verb, a ci action) | ask whether the repo, not the tool, is the stale side |
| a choice goes to the sponsor on an infra defect | name the repo's open upgrade in it, or say none is open |

## .the order of cures

1. **is the repo behind the standard?** an old runtime, an old command name, an old pin. → its
   declapract upgrade cures it at the source; often one is already open
2. **is the tool wrong for a repo on the standard?** → patch the tool in the task's own tree, and
   promote the patch upstream as one pull. **patch and promote; never wait on the upstream merge**
3. only a gap that survives both is a decision for the sponsor

## .the test

> **"if this repo were on the latest standard, would the gap still be there?"**

no → the cure is the repo's upgrade · yes → patch and promote the tool

## .the worked case

`sandpine/svc-lessons` declared `nodejs14.x`, so every deploy failed, and four gaps were filed against
the shared deploy tool. the shepherd framed the failure as a choice for the sponsor, and the
coordinator queued a tool tree. the repo's own declapract upgrade, open for two weeks, already moved
the runtime to `nodejs22.x`: the cure sat in an open pull, unread.

## .enforcement

- an infra defect diagnosed with no read of the repo's standardization and open upgrade = **blocker**
- a tool change dispatched for a gap the repo's own upgrade cures = **blocker**
- a task that waits on an upstream merge where an in-tree patch serves = **blocker**

peer: `rule.forbid.order-a-wait-unread`
