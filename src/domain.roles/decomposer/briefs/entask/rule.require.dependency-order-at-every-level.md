# rule.require.dependency-order-at-every-level

> **the tasktree's numbers are a dependency order, at every level. a dependent peer takes the higher
> number; concurrent peers take any order.**

| level | peers | if one depends on the other | if neither depends on the other |
|---|---|---|---|
| major | the majors of the tasktree | the dependent major takes the higher number | any order |
| minor | the minors of one major | the dependent minor takes the higher number | any order |
| patch | the patches of one minor | the dependent patch takes the higher number | any order |

a parent depends on a peer when any task under it waits on any task under that peer. so M2 depends
on M1 when one M2 task waits on one M1 task.

## .what follows from it

- **a wait always points at a lower number.** no task waits on a higher number, at any level
- **the tasktree is the time order.** read it top to bottom and no release comes before one it waits on
- **concurrent peers stay concurrent.** two minors of one major, or two patches of one minor, may
  ship at once; their numbers say naught about time
- **order comes only from a dependency.** priority, size, or "feels first" never sets a number
  between dependent peers, and never adds a wait between concurrent ones
- **a view draws it.** a tasktree or gantt that puts a higher number before a lower one it waits on is a
  defect of the view or of the tasktree; find which

## .the test

per pair of peers at each level:

> **"does the higher one depend on the lower one, or neither on the other?"**

- yes → compliant
- the lower one depends on the higher one → renumber, and rename every reference. a dispatched
  slug never shifts onto a peer: the task that moves takes a fresh slug, and its old slug is retired
  (`rule.require.freeze-a-task-slug-once-dispatched`)

## .the worked case

| pair | relation | compliant |
|---|---|---|
| M1 · M2 | M2.1.1F ⟵ M1.1.1B, so M2 depends on M1 | ✅ |
| M1.1 · M1.2 | neither waits on the other | ✅ any order |
| M2.1 · M2.2 | M2.2.1F ⟵ M2.1.1F | ✅ |
| M2.2 · M2.3 | neither waits on the other | ✅ any order |
| M2.1.1F · M2.1.2F | M2.1.2F ⟵ M2.1.1F | ✅ |

## .enforcement

- a peer that depends on a higher-numbered peer, at any level = **blocker**
- a wait added between concurrent peers to make the numbers read as time = **blocker**
- a view that draws a dependent before what it waits on = **blocker**

## .see also

- `rule.forbid.out-of-dependency-order` — the forbid peer: the shapes that break this order
- `rule.require.task-slugs-by-milestone` — the slug this order numbers
- `rule.forbid.incompliant-tasks` — the shapes that break it
- `howto.decompose-into-a-tasktree` · `howto.render-a-roadmap` (role shepherd)
