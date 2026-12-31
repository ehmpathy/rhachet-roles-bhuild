# S41 — a wait is declared, and a dep is a fact

## .said

> undeclared wait -> undeclared dependency?

> dependencies -> deps is fine. well hold on. did waits and dependencies mean different things? cause 'each wait is true' is more symmetric with the rest

## .settled

- a `dep` is a fact in the code: one task's code needs what another releases
- a `wait` is the edge the tasktree declares for it, to build or to prove, so a wait can be false
- the trait reads "each wait is true"; the miss reads "an undeclared dep"
- the content key stays `waits`

## .landed

| where | what |
|---|---|
| `src/domain.roles/decomposer/briefs/define.decomposer-shepherd-intersection.md` | uses each word for its own sense |
| fulcrum F40 | says `undeclared dep` |
