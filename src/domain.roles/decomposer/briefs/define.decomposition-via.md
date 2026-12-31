# define.decomposition-via

> **a decomposition's `via` names how its tasks ship: many crews in parallel (`shepherd`), or one crew
> through each route in series (`marathon`).**

## .the two vias

| via | who ships the tasks | in what order | the decomposer's actor becomes |
|---|---|---|---|
| **shepherd** | many crews, one per task, sprouted by the coordinator | in parallel, as far as the waits allow | the shepherd: it owns the roadmap and guides the crews; it builds no part (`define.shepherd-behavior`, role shepherd) |
| **marathon** | this one crew | in series: it stacks a route per task and drives each to done before the next | the driver of every route, one after the next |

both start the same: one route whose objective is its blueprint and its roadmap, both read
by two reviewers before any task ships: the director first, then the sponsor, who approves. they
differ only after the approval.

## .the test

> **"is the wall-clock worth a crew per task?"**

- tasks that can run at once, a deadline, a fleet free → `shepherd`
- tasks that wait on each other in a chain, or one crew's context is the asset → `marathon`

## .the cost of each

| via | gains | pays |
|---|---|---|
| shepherd | the wall-clock: tasks land at once | a coordinator and a crew per task; every seam crosses two crews, so each seam needs a contract and a review |
| marathon | one context end to end: no handoff, no seam between crews | the wall-clock: each task waits on the one before it |

## .why two seats under the shepherd via

the seat that wrote the blueprint (the shepherd) keeps its intent; the seat that watches the crews (the
coordinator) keeps them at work. each answers what only it can know. the shepherd never seats a crew,
and the coordinator never recuts the tasktree or re-orders the roadmap on its own.

| one seat that does both | the cost |
|---|---|
| the builder decomposes as it builds | the split bends to whatever part was built first |
| the coordinator answers intent questions | the answer drifts from the blueprint it never wrote |

## .the skills

- `rhx decomposition.init --via shepherd|marathon --name <name>` (role decomposer): findsert the
  route, then upgrade it for its via
- `behavior.upgrade.for.shepherd` (role shepherd): adds a shepherd block to three stones, the
  `approved?` judge to the roadmap guard, and an opus brain to each guard; every other stone stays as the
  route wrote it
  - vision: the big picture across every repo, prepared to decompose into concurrent shippables
  - blueprint: how every contract connects, and how each solves the problem within and between
  - roadmap: cut the tasktree, then roadmap it (`rhx roadmap.render.set`, role shepherd)
- `behavior.upgrade.for.marathon`: not yet paved; `--via marathon` is refused until it is

## .see also

- `define.decomposer-shepherd-intersection`: who owns the tasktree, and who the roadmap
- `define.roles-in-behavior-delivery` (role shepherd): every seat of a shepherd delivery
- `define.entaskment` · `howto.decompose-into-a-tasktree`: how the tasks are cut, for either via
- `rule.require.max-concurrency`: a tasktree runs as much at once as its facts allow
