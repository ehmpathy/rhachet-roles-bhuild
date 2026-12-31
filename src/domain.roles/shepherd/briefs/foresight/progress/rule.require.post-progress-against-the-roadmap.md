# rule.require.post-progress-against-the-roadmap

> **each task's status change is posted against the roadmap, in the execution yield, the pulse it is
> known.**

- one line per task: done, inflight, or blocked, with its evidence (a pull, a merge, a release read,
  a verdict)
- read at the source: the issue, the pull, the release, or the coordinator's report
- each verdict the shepherd sends is posted beside the task it decides

## .the test

> **"does the execution yield say what I know about each task right now?"**

## .enforcement

- a status change known and not posted = **nitpick**

peer: `rule.forbid.unposted-progress`
