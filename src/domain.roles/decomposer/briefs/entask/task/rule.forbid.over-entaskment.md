# rule.forbid.over-entaskment

> **no task whose release delivers no benefit.** a part is cut into the task that needs it, never
> into a task of its own.

over-entaskment = a part cut as a task (`define.entaskment`). the peer of
`rule.forbid.under-entaskment`; together they bound the patch from both sides.

| 👎 forbidden | 👍 instead |
|---|---|
| one repo's benefit split into tasks by layer or step | one task, one pull |
| a "foundations", "infra", "scaffold", or "test infra" task with no benefit of its own | it rides the first task whose benefit stands on it |
| a check, a read, or a probe as a task | it ships in the task it proves or informs |
| an apply, a publish, or a swap as a task | a step inside the task it releases, run by a clone or cicd |
| a fast follow (work the cutover does not need) numbered among the prerequisites | the last major, apart |
| a part claimed by two tasks | the first task that needs it owns it; the other names it as a wait |
| a wait no dependency proves, added for priority or convenience | cut it; tasks build in parallel unless a benefit cannot be proven without another's release, or one's code builds on the other's files. the numbers still follow every real dependency (`rule.require.dependency-order-at-every-level`) |

🟡 **a dependency is never over-entaskment.** work the tasktree waits on is a task of the tasktree, even
where its own issue exists (`rule.require.decompose-by-release-and-benefit`).

## .the test

> **"at this task's release, who gains what, that they lacked before?"**

naught, or "the next task can start" → it is a part. ride it into the task that needs it.

🟡 **a fine decomposition is not over-entaskment.** a task may carry dozens of parts; the defect is a
part cut out as a task of its own, never the grain of the breakdown (`define.entaskment`).

## .why

a part alone proves naught at its release, costs a review, a rebase, a crew, and a ci run of its
own, and chains its benefit's parts into a serial wait on review. (a measured case: a 57-task decomposition
for a wish with three benefits.)

## .enforcement

- a task whose release delivers no benefit = **blocker**
- a benefit split into tasks by layer or step = **blocker**
- a part claimed by two tasks = **blocker**
- a wait where neither benefit needs the other to be proven = **blocker**

## .see also

- `define.entaskment` · `rule.forbid.under-entaskment` · `rule.require.decompose-by-release-and-benefit`
