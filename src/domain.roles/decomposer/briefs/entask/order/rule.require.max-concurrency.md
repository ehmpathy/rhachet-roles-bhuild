# rule.require.max-concurrency

> **a tasktree runs as much at once as its facts allow. every task's code starts on day 0 unless it
> cannot be written without a fact another task produces; releases go in series only where a prod
> fact demands it.**

a crew is cheap; wall-clock is not. a wait that stops code where only the release needed it turns a
parallel tasktree into a chain, and every day of that chain is a day the user waits.

## .the two kinds of wait

| wait | stops | earned only when |
|---|---|---|
| **build** | the code: the crew cannot begin | the code cannot be written, even against a placeholder, without the other task's output |
| **prove** | the merge, the release, or a send | the other task's fact must be live first: a uuid read back, a runtime deployed, a page live |

default to **prove**. a build wait must name why a placeholder or a rebase cannot serve.

## .what never earns a build wait

- an upgrade in the same repo: the code rebases on it
- a uuid, exid, or value born in prod: the code carries a placeholder, swapped from the readback
  before merge (`handoff key=value`)
- a peer pull that edits nearby files: rebase at merge
- a release order: that is a prove wait by definition

## .the test

> **"could this crew start now, against a placeholder or a rebase?"**

yes → prove wait, and the code starts on day 0 · no → a build wait, with the reason in its proof

## .the worked case

a lesson reminder tasktree for sandpine, a surf school. the roadmap's prose said "start at once", but the
content put build waits on the reminder kind (behind a repo upgrade) and on the reminder's page (behind
the upgrade and the kind's uuid), with no code days. the chart drew one serial line. each wait was a
prove wait: the kind's code rebases on the upgrade; the page entry takes a placeholder uuid, as the
kind's own file does.

## .enforcement

- a build wait where a placeholder or a rebase serves = **blocker**
- a task whose code starts after day 0 with no build wait that names its reason = **blocker**
- a roadmap whose prose and content disagree on what starts at once = **blocker**

peer: `rule.forbid.build-wait-where-a-prove-wait-serves` · `rule.require.dependency-order-at-every-level` · `define.decomposition-via` (shepherd: many crews in parallel)
